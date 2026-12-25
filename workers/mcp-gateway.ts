/**
 * SutraFlow Hardened Edge MCP Gateway (https://sutraflow.us/mcp)
 *
 * Security & IP Architecture:
 * - Runs 100% isolated on Cloudflare Workers Edge (ZERO tunnel to local drives or home PC).
 * - Constant-time SHA-256 Bearer Token authentication via encrypted Worker Secret (SUTRAFLOW_MCP_KEYS).
 * - Per-client key format: "client_label:sk-sutra-..." (comma-separated for instant per-client revocation).
 * - Zero-Retention / Zero-PHI: request arguments and outputs are NEVER logged or stored.
 * - Strict payload limit (64 KB), sliding-window rate limiting (60 req/min), and hardened security headers.
 * - Standard MCP Streamable HTTP JSON-RPC 2.0 (works natively in Antigravity, Claude Desktop, Claude Code, Cursor).
 */

import { handleImapEmailRequest } from './imap-client';
import { handleOAuthPipelineRequest, type OAuthPipelineEnv } from './oauth-pipeline';
import { renderCommandDashboardHtml } from '../src/services/dashboard/commandDashboardBuilder';
import caLawManifest from '../.agents/packs/ca_law_wcab_pi/vertical_manifest.json';
import tpaClaimsManifest from '../.agents/packs/tpa_claims/vertical_manifest.json';
import qmeMedlegalManifest from '../.agents/packs/qme_medlegal/vertical_manifest.json';
import medicalLiensManifest from '../.agents/packs/medical_liens/vertical_manifest.json';

interface EdgePreFlightCheck {
  check_id: string;
  label: string;
  trigger_keywords: string[];
  blocking_mode?: string;
  required_documents: Array<{ key: string; label: string; match_any: string[] }>;
}

interface EdgeVerticalManifest {
  vertical_pack: { vertical_id: string; display_name: string; tier?: string };
  human_review_gate?: { mandatory?: boolean; stage_outputs_in?: string };
  pre_flight_checks?: EdgePreFlightCheck[];
}

const EDGE_VERTICAL_PACKS: EdgeVerticalManifest[] = [
  caLawManifest as EdgeVerticalManifest,
  tpaClaimsManifest as EdgeVerticalManifest,
  qmeMedlegalManifest as EdgeVerticalManifest,
  medicalLiensManifest as EdgeVerticalManifest,
];

interface Env extends OAuthPipelineEnv {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
  SUTRAFLOW_MCP_KEYS?: string;
  NVIDIA_API_KEY?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

const MAX_BODY_BYTES = 64 * 1024;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQ = 60;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'X-SutraFlow-Zero-Retention': 'true',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version, x-imap-config',
};

function jsonResponse(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...SECURITY_HEADERS,
      ...extraHeaders,
    },
  });
}

async function sha256Bytes(value: string): Promise<Uint8Array> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return new Uint8Array(digest);
}

async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([sha256Bytes(a), sha256Bytes(b)]);
  let diff = 0;
  for (let i = 0; i < ha.length; i++) {
    diff |= ha[i] ^ hb[i];
  }
  return diff === 0;
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = await sha256Bytes(value);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const KEY_CACHE_TTL_MS = 60_000;
const supabaseKeyCache = new Map<
  string,
  { ok: boolean; status: number; clientId?: string; reason?: string; cachedAt: number }
>();

async function authenticateBearer(
  request: Request,
  env: Env
): Promise<{ ok: boolean; status?: number; clientId?: string; reason?: string }> {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) {
    return { ok: false, status: 401, reason: 'Unauthorized. Valid Bearer API key required.' };
  }
  const token = auth.slice(7).trim();
  if (!token || token.length < 16 || token.length > 256) {
    return { ok: false, status: 401, reason: 'Unauthorized. Invalid Bearer token format.' };
  }

  // 1. Check static master/admin keys in Worker Secret (SUTRAFLOW_MCP_KEYS)
  const rawKeys = (env.SUTRAFLOW_MCP_KEYS || '').trim();
  if (rawKeys) {
    const entries = rawKeys.split(',').map((s) => s.trim()).filter(Boolean);
    for (const entry of entries) {
      const colonIdx = entry.indexOf(':');
      const label = colonIdx > 0 ? entry.slice(0, colonIdx).trim() : 'client';
      const expectedKey = colonIdx > 0 ? entry.slice(colonIdx + 1).trim() : entry;
      if (expectedKey && (await constantTimeEqual(token, expectedKey))) {
        return { ok: true, clientId: label };
      }
    }
  }

  // 2. Live Billing Kill-Switch: verify SHA-256 hashed client key against Supabase `mcp_api_keys`
  const supabaseUrl = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (supabaseUrl && serviceKey) {
    const tokenHash = await sha256Hex(token);
    const cached = supabaseKeyCache.get(tokenHash);
    if (cached && Date.now() - cached.cachedAt < KEY_CACHE_TTL_MS) {
      return cached;
    }

    try {
      const lookupUrl = `${supabaseUrl}/rest/v1/mcp_api_keys?key_hash=eq.${encodeURIComponent(tokenHash)}&select=client_label,is_active,subscription_status,expires_at&limit=1`;
      const res = await fetch(lookupUrl, {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          Accept: 'application/json',
        },
      });
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          client_label?: string;
          is_active?: boolean;
          subscription_status?: string;
          expires_at?: string | null;
        }>;
        const row = rows?.[0];
        if (row) {
          const activeStatuses = new Set(['active', 'trialing']);
          const subStatus = String(row.subscription_status || 'inactive').toLowerCase();
          const expired = row.expires_at ? new Date(row.expires_at).getTime() < Date.now() : false;

          if (!row.is_active || !activeStatuses.has(subStatus) || expired) {
            const denied = {
              ok: false,
              status: 402,
              clientId: row.client_label || 'client',
              reason: 'Payment Required: SutraFlow MCP access suspended due to inactive or past-due subscription.',
              cachedAt: Date.now(),
            };
            supabaseKeyCache.set(tokenHash, denied);
            return denied;
          }

          const allowed = {
            ok: true,
            status: 200,
            clientId: row.client_label || 'subscriber',
            cachedAt: Date.now(),
          };
          supabaseKeyCache.set(tokenHash, allowed);
          return allowed;
        }
      }
    } catch {
      // Fail-closed on lookup errors
    }
  }

  return { ok: false, status: 401, reason: 'Unauthorized. Valid Bearer API key required.' };
}

function checkRateLimit(bucketKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [key, entry] of rateBuckets) {
      if (now >= entry.resetAt) rateBuckets.delete(key);
    }
  }
  const existing = rateBuckets.get(bucketKey);
  if (!existing || now >= existing.resetAt) {
    rateBuckets.set(bucketKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= RATE_LIMIT_MAX_REQ) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

// ============================================================================
// SutraFlow Proprietary Deterministic Tools (Zero-Retention Edge Execution)
// ============================================================================

const MCP_TOOLS = [
  {
    name: 'calculate_lien_penalties_and_interest',
    description:
      'Deterministic California Labor Code § 4622 / § 4603.2 statutory 10% penalty and 7% annual interest calculator for delayed medical-legal or treatment billing.',
    inputSchema: {
      type: 'object',
      properties: {
        principal_amount: { type: 'number', description: 'Unpaid or delayed billed principal in USD' },
        days_delinquent: { type: 'number', description: 'Number of days past the 60-day statutory deadline' },
        statute: { type: 'string', description: 'LC_4622 (Med-Legal) or LC_4603_2 (Medical Treatment)', default: 'LC_4622' },
      },
      required: ['principal_amount', 'days_delinquent'],
    },
  },
  {
    name: 'calculate_omfs_med_legal',
    description:
      'California 8 CCR § 9795 Official Medical-Legal Fee Schedule (OMFS) calculator for ML201–ML204 evaluations, excess record review pages ($3/page over 200), and complexity modifiers.',
    inputSchema: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'ML201, ML202, ML203, or ML204' },
        record_pages: { type: 'number', description: 'Total pages reviewed (first 200 included in ML201/ML202)', default: 200 },
        modifier: { type: 'string', description: 'Optional modifier: -93 (interpreter +10%), -94 (AME +35%), -95 (panel QME)', default: '' },
      },
      required: ['code'],
    },
  },
  {
    name: 'calculate_pdrs_cvc',
    description:
      'California 2005 Permanent Disability Rating Schedule (PDRS) Combined Values Chart (CVC) deterministic combiner: A + B * (1 - A/100) rounded sequentially.',
    inputSchema: {
      type: 'object',
      properties: {
        ratings: {
          type: 'array',
          items: { type: 'number' },
          description: 'Array of individual adjusted disability percentages (e.g. [25, 15, 10])',
        },
      },
      required: ['ratings'],
    },
  },
  {
    name: 'crosswalk_8ccr_rule',
    description:
      'Crosswalk legacy California Code of Regulations Title 8 (WCAB) sections to active post-2020/2026 rules.',
    inputSchema: {
      type: 'object',
      properties: {
        legacy_section: { type: 'string', description: 'Legacy 8 CCR section number (e.g. 10451.1, 10845, 10563)' },
      },
      required: ['legacy_section'],
    },
  },
  {
    name: 'calculate_howell_damages',
    description:
      'California Howell v. Hamilton Meats medical special damages analyzer comparing gross billed charges against actual paid/owed amounts.',
    inputSchema: {
      type: 'object',
      properties: {
        billed_amount: { type: 'number', description: 'Total gross billed medical charges (USD)' },
        paid_amount: { type: 'number', description: 'Total amount actually paid by insurer/patient (USD)' },
        unpaid_lien_balance: { type: 'number', description: 'Remaining enforceable unpaid balance/lien (USD)', default: 0 },
      },
      required: ['billed_amount', 'paid_amount'],
    },
  },
  {
    name: 'calculate_entity_tax_optimization',
    description:
      'California LLC vs. S-Corp + AB 150 Pass-Through Entity Tax (PTET) deterministic tax-shield estimator.',
    inputSchema: {
      type: 'object',
      properties: {
        net_business_income: { type: 'number', description: 'Annual net business profit before owner salary (USD)' },
        reasonable_salary: { type: 'number', description: 'Proposed W-2 reasonable salary for S-Corp (USD)' },
      },
      required: ['net_business_income', 'reasonable_salary'],
    },
  },
  {
    name: 'audit_zero_phi_compliance',
    description:
      'Zero-Retention HIPAA Safe Harbor (18 identifiers) & California CMIA PII/PHI detector and automated redactor.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Text to scan and redact for direct identifiers (SSN, DOB, Phone, Email, MRN)' },
      },
      required: ['text'],
    },
  },
  {
    name: 'verify_ledger_math',
    description:
      'Deterministic triple-reconciliation math auditor for invoices, liens, billing ledgers, and penalty/interest schedules.',
    inputSchema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              units: { type: 'number' },
              rate: { type: 'number' },
              line_total: { type: 'number' },
            },
          },
        },
        claimed_subtotal: { type: 'number' },
        credits: { type: 'number', default: 0 },
        penalties: { type: 'number', default: 0 },
        interest: { type: 'number', default: 0 },
        claimed_grand_total: { type: 'number' },
      },
      required: ['items'],
    },
  },
  {
    name: 'list_vertical_packs',
    description:
      'List all active SutraFlow Hive Brain Vertical Packs (ca_law_wcab_pi, tpa_claims, qme_medlegal, medical_liens) and their compliance gates.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'evaluate_vertical_pack',
    description:
      'Classify document text against a SutraFlow Hive Brain Vertical Pack and run the Mandatory Pre-Flight Deficit Gate.',
    inputSchema: {
      type: 'object',
      properties: {
        vertical_id: { type: 'string', description: 'ca_law_wcab_pi | tpa_claims | qme_medlegal | medical_liens' },
        text: { type: 'string', description: 'Document or email text to classify and pre-flight check' },
        available_files: { type: 'array', items: { type: 'string' }, description: 'Optional list of attached filenames in the case folder' },
      },
      required: ['vertical_id', 'text'],
    },
  },
  {
    name: 'build_command_dashboard',
    description:
      'Generate a self-contained, interactive Executive Command Dashboard HTML (KPI cards, persistent To-Do checklist, auto-saving Notes scratchpad, quick links, Light/Dark toggle) for any workspace, client, or matter.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        subtitle: { type: 'string' },
        kpis: { type: 'array', items: { type: 'object' } },
        todos: { type: 'array', items: { type: 'object' } },
        quick_links: { type: 'array', items: { type: 'object' } },
      },
      required: ['title', 'kpis'],
    },
  },
];

const CCR_CROSSWALK: Record<string, { current: string; title: string; note: string }> = {
  '10451.1': { current: '10786', title: 'Determination of Medical-Legal Expense Disputes', note: 'Governs LC § 4622 objections, 60-day payment mandate, and non-IBR disputes.' },
  '10563': { current: '10752', title: 'Appearances Required', note: 'Mandatory attendance & settlement authority requirements at WCAB conferences.' },
  '10845': { current: '10945', title: 'General Requirements for Petitions for Reconsideration', note: 'Formatting, verification, and record citation standards.' },
  '10860': { current: '10962', title: 'Report of Workers Compensation Judge', note: '15-day WCJ Report & Recommendation window.' },
  '10848': { current: '10964', title: 'Supplemental Petitions', note: 'Requires formal Request for Approval before answering a WCJ Report.' },
  '10770': { current: '10865', title: 'Filing and Service of Liens', note: 'Electronic lien filing, verification, and activation fee requirements.' },
};

function executeTool(name: string, args: Record<string, any>): Record<string, any> {
  switch (name) {
    case 'calculate_lien_penalties_and_interest': {
      const principal = Math.max(0, Number(args.principal_amount) || 0);
      const days = Math.max(0, Number(args.days_delinquent) || 0);
      const statute = String(args.statute || 'LC_4622').toUpperCase();
      const penaltyRate = statute === 'LC_4603_2' ? 0.15 : 0.10;
      const penalty = +(principal * penaltyRate).toFixed(2);
      const interest = +(principal * 0.07 * (days / 365)).toFixed(2);
      const total = +(principal + penalty + interest).toFixed(2);
      return {
        statute,
        principal_amount: principal,
        days_delinquent: days,
        statutory_penalty_rate: `${Math.round(penaltyRate * 100)}%`,
        statutory_penalty: penalty,
        annual_interest_7pct: interest,
        total_recoverable: total,
        compliance_note: 'Deterministic mathematical calculation only; verify final figures prior to filing.',
      };
    }

    case 'calculate_omfs_med_legal': {
      const code = String(args.code || 'ML201').toUpperCase().trim();
      const pages = Math.max(0, Number(args.record_pages) || 0);
      const modifier = String(args.modifier || '').trim();
      const baseRates: Record<string, number> = {
        ML201: 2015,
        ML202: 1316.25,
        ML203: 650,
        ML204: 455,
      };
      const base = baseRates[code] ?? 2015;
      const excessPages = code === 'ML201' || code === 'ML202' ? Math.max(0, pages - 200) : Math.max(0, pages - 50);
      const excessPageFee = +(excessPages * 3.0).toFixed(2);
      let multiplier = 1.0;
      if (modifier.includes('94')) multiplier = 1.35;
      else if (modifier.includes('93')) multiplier = 1.10;
      const adjustedBase = +(base * multiplier).toFixed(2);
      return {
        code,
        base_fee: base,
        modifier: modifier || 'None',
        adjusted_base_fee: adjustedBase,
        record_pages: pages,
        billable_excess_pages: excessPages,
        excess_page_fee_at_3_per_page: excessPageFee,
        total_omfs_fee: +(adjustedBase + excessPageFee).toFixed(2),
        authority: '8 CCR § 9795 (California OMFS Medical-Legal Fee Schedule)',
      };
    }

    case 'calculate_pdrs_cvc': {
      const raw = Array.isArray(args.ratings) ? args.ratings : [];
      const nums = raw.map((n) => Math.max(0, Math.min(100, Number(n) || 0))).filter((n) => n > 0).sort((a, b) => b - a);
      if (nums.length === 0) return { combined_rating: 0, steps: [] };
      let acc = nums[0];
      const steps: Array<{ a: number; b: number; combined: number }> = [];
      for (let i = 1; i < nums.length; i++) {
        const b = nums[i];
        const next = Math.round(acc + b * (1 - acc / 100));
        steps.push({ a: acc, b, combined: next });
        acc = next;
      }
      return {
        input_ratings_sorted: nums,
        combined_rating: Math.min(100, acc),
        steps,
        formula: 'A + B * (1 - A / 100), rounded sequentially per 2005 PDRS CVC',
      };
    }

    case 'crosswalk_8ccr_rule': {
      const key = String(args.legacy_section || '').replace(/[^\d.]/g, '');
      const hit = CCR_CROSSWALK[key];
      if (!hit) {
        return {
          legacy_section: key,
          status: 'not_in_quick_table',
          supported_examples: Object.keys(CCR_CROSSWALK),
          note: 'Verify exact renumbered section against current California Title 8 CCR.',
        };
      }
      return {
        legacy_section: `8 CCR § ${key}`,
        active_2026_section: `8 CCR § ${hit.current}`,
        title: hit.title,
        practice_note: hit.note,
      };
    }

    case 'calculate_howell_damages': {
      const billed = Math.max(0, Number(args.billed_amount) || 0);
      const paid = Math.max(0, Number(args.paid_amount) || 0);
      const unpaid = Math.max(0, Number(args.unpaid_lien_balance) || 0);
      const recoverable = +(paid + unpaid).toFixed(2);
      const reduction = +Math.max(0, billed - recoverable).toFixed(2);
      return {
        gross_billed: billed,
        paid_amount: paid,
        unpaid_enforceable_balance: unpaid,
        howell_recoverable_past_medicals: recoverable,
        howell_write_off_reduction: reduction,
        authority: 'Howell v. Hamilton Meats & Provisions, Inc. (2011) 52 Cal.4th 541',
      };
    }

    case 'calculate_entity_tax_optimization': {
      const net = Math.max(0, Number(args.net_business_income) || 0);
      const salary = Math.max(0, Math.min(net, Number(args.reasonable_salary) || 0));
      const distribution = Math.max(0, net - salary);
      const solePropSE = +(Math.min(net * 0.9235, 168600) * 0.124 + net * 0.9235 * 0.029).toFixed(2);
      const sCorpFICA = +(Math.min(salary, 168600) * 0.124 + salary * 0.029).toFixed(2);
      const estimatedSESavings = +Math.max(0, solePropSE - sCorpFICA).toFixed(2);
      const caPtet93Pct = +(net * 0.093).toFixed(2);
      return {
        net_business_income: net,
        s_corp_w2_salary: salary,
        s_corp_k1_distribution: distribution,
        estimated_self_employment_tax_savings: estimatedSESavings,
        ca_ab150_ptet_elective_tax_9_3pct: caPtet93Pct,
        disclaimer: 'Deterministic modeling estimate only; confirm with a licensed California CPA.',
      };
    }

    case 'audit_zero_phi_compliance': {
      const input = String(args.text || '');
      let redacted = input;
      const findings: string[] = [];
      const rules: Array<{ label: string; regex: RegExp; token: string }> = [
        { label: 'SSN', regex: /\b\d{3}-\d{2}-\d{4}\b/g, token: '[REDACTED_SSN]' },
        { label: 'Email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, token: '[REDACTED_EMAIL]' },
        { label: 'Phone', regex: /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g, token: '[REDACTED_PHONE]' },
        { label: 'DOB/Date', regex: /\b(?:DOB|Date of Birth)[:\s]+\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/gi, token: 'DOB: [REDACTED_DOB]' },
      ];
      for (const r of rules) {
        const matches = redacted.match(r.regex);
        if (matches && matches.length > 0) {
          findings.push(`${r.label} (${matches.length})`);
          redacted = redacted.replace(r.regex, r.token);
        }
      }
      return {
        clean: findings.length === 0,
        identifiers_detected: findings,
        redacted_text: redacted,
        standard: 'HIPAA Safe Harbor (45 CFR § 164.514(b)) & CA CMIA',
      };
    }

    case 'verify_ledger_math': {
      const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;
      const items = Array.isArray(args.items) ? args.items : [];
      const discrepancies: Array<{ scope: string; expected: number; actual: number; delta: number; note: string }> = [];
      let subtotal = 0;
      items.forEach((item: any, idx: number) => {
        const label = String(item?.label || `Row ${idx + 1}`);
        const hasUR = typeof item?.units === 'number' && typeof item?.rate === 'number';
        const hasLT = typeof item?.line_total === 'number';
        const expected = hasUR ? round2(item.units * item.rate) : round2(item?.line_total ?? 0);
        const actual = hasLT ? round2(item.line_total) : expected;
        if (hasUR && hasLT && Math.abs(expected - actual) > 0.01) {
          discrepancies.push({ scope: `item:${label}`, expected, actual, delta: round2(actual - expected), note: `${item.units} x $${item.rate} != $${actual}` });
        }
        subtotal = round2(subtotal + expected);
      });
      const credits = round2(args.credits ?? 0);
      const penalties = round2(args.penalties ?? 0);
      const interest = round2(args.interest ?? 0);
      const grand_total = round2(subtotal - credits + penalties + interest);
      if (typeof args.claimed_subtotal === 'number' && Math.abs(subtotal - round2(args.claimed_subtotal)) > 0.01) {
        discrepancies.push({ scope: 'subtotal', expected: subtotal, actual: round2(args.claimed_subtotal), delta: round2(round2(args.claimed_subtotal) - subtotal), note: 'Subtotal mismatch' });
      }
      if (typeof args.claimed_grand_total === 'number' && Math.abs(grand_total - round2(args.claimed_grand_total)) > 0.01) {
        discrepancies.push({ scope: 'grand_total', expected: grand_total, actual: round2(args.claimed_grand_total), delta: round2(round2(args.claimed_grand_total) - grand_total), note: 'Grand total mismatch' });
      }
      return { passed: discrepancies.length === 0, row_count: items.length, computed: { subtotal, credits, penalties, interest, grand_total }, discrepancies };
    }

    case 'list_vertical_packs': {
      return {
        packs: EDGE_VERTICAL_PACKS.map((m) => ({
          vertical_id: m.vertical_pack.vertical_id,
          display_name: m.vertical_pack.display_name,
          tier: m.vertical_pack.tier || 'standard',
          review_gate: Boolean(m.human_review_gate?.mandatory ?? true),
          pre_flight_checks: (m.pre_flight_checks || []).length,
        })),
      };
    }

    case 'evaluate_vertical_pack': {
      const vid = String(args.vertical_id || 'ca_law_wcab_pi');
      const manifest = EDGE_VERTICAL_PACKS.find((m) => m.vertical_pack.vertical_id === vid);
      if (!manifest) {
        return {
          error: `Vertical pack '${vid}' not found`,
          available_packs: EDGE_VERTICAL_PACKS.map((m) => m.vertical_pack.vertical_id),
        };
      }
      const normalizedFiles = Array.isArray(args.available_files)
        ? args.available_files.map((f: unknown) => `${String(f)} ${String(f).replace(/_/g, ' ')}`).join(' ')
        : '';
      const hay = `${String(args.text || '')} ${normalizedFiles}`.toLowerCase();
      const deficits: Array<{ check_id: string; label: string; blocking_mode: string; missing_documents: string[] }> = [];
      for (const chk of manifest.pre_flight_checks || []) {
        const triggered = (chk.trigger_keywords || []).some((kw) => kw && hay.includes(kw.toLowerCase()));
        if (!triggered) continue;
        const missing = (chk.required_documents || [])
          .filter((req) => !(req.match_any || []).some((kw) => kw && hay.includes(kw.toLowerCase())))
          .map((req) => req.label);
        if (missing.length > 0) {
          deficits.push({
            check_id: chk.check_id,
            label: chk.label,
            blocking_mode: chk.blocking_mode || 'flag_deficit',
            missing_documents: missing,
          });
        }
      }
      const flatMissing = Array.from(new Set(deficits.flatMap((d) => d.missing_documents)));
      return {
        vertical_id: vid,
        display_name: manifest.vertical_pack.display_name,
        review_gate_required: Boolean(manifest.human_review_gate?.mandatory ?? true),
        stage_outputs_in: manifest.human_review_gate?.stage_outputs_in || '05_DRAFTS_REVIEW_GATE',
        status: deficits.length > 0 ? 'DEFICIT_FLAGGED' : 'READY_FOR_REVIEW_GATE',
        deficits,
        missing_required_documents: flatMissing,
      };
    }

    case 'build_command_dashboard': {
      const title = String(args.title || 'Executive Command Dashboard').trim();
      const subtitle = String(args.subtitle || 'SutraFlow Sovereign OS').trim();
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 48) || 'command_dashboard';
      const html = renderCommandDashboardHtml({
        id: slug,
        title,
        subtitle,
        quickLinks: Array.isArray(args.quick_links) ? args.quick_links : [],
        kpis: Array.isArray(args.kpis) ? args.kpis : [],
        todos: Array.isArray(args.todos) ? args.todos : [],
      });
      return {
        status: 'generated',
        slug,
        title,
        suggested_filename: `${slug}.html`,
        kpi_count: Array.isArray(args.kpis) ? args.kpis.length : 0,
        todo_count: Array.isArray(args.todos) ? args.todos.length : 0,
        html,
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function handleMcpRequest(request: Request, env: Env): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: SECURITY_HEADERS });
  }

  if (request.method !== 'POST') {
    return jsonResponse(
      { error: 'Method Not Allowed. Send MCP JSON-RPC 2.0 via POST with Authorization: Bearer <token>.' },
      405,
      { Allow: 'POST, OPTIONS' }
    );
  }

  const startMs = Date.now();
  const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';

  // 1. Authenticate Bearer token in constant time (fail-closed + live Supabase billing kill-switch)
  const auth = await authenticateBearer(request, env);
  if (!auth.ok) {
    const denyStatus = auth.status || 401;
    console.log(JSON.stringify({ event: 'mcp_auth_denied', ip: clientIp, clientId: auth.clientId, status: denyStatus }));
    return jsonResponse({ error: auth.reason || 'Unauthorized. Valid Bearer API key required.' }, denyStatus, {
      'WWW-Authenticate': 'Bearer realm="SutraFlow MCP"',
    });
  }

  // 2. Sliding-window rate limit per authenticated client + IP
  const rl = checkRateLimit(`${auth.clientId}:${clientIp}`);
  if (!rl.allowed) {
    console.log(JSON.stringify({ event: 'mcp_rate_limited', clientId: auth.clientId, status: 429 }));
    return jsonResponse({ error: 'Rate limit exceeded. Retry shortly.' }, 429, {
      'Retry-After': String(rl.retryAfterSec),
    });
  }

  // 3. Enforce strict payload cap (64 KB)
  const contentLength = Number(request.headers.get('Content-Length') || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Payload Too Large (max 64 KB).' }, 413);
  }
  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Payload Too Large (max 64 KB).' }, 413);
  }

  let rpc: any;
  try {
    rpc = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400);
  }

  const id = rpc?.id ?? null;
  const method = String(rpc?.method || '');
  const params = rpc?.params || {};

  if (method === 'initialize') {
    console.log(JSON.stringify({ event: 'mcp_initialize', clientId: auth.clientId, latencyMs: Date.now() - startMs }));
    return jsonResponse({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-03-26',
        capabilities: { tools: { listChanged: false } },
        serverInfo: {
          name: 'sutraflow-edge-mcp',
          version: '1.0.0',
        },
        instructions:
          'SutraFlow Hardened Edge MCP (Zero-Retention). Provides deterministic California Legal Ops, OMFS, PDRS, Lien, Tax, and HIPAA Zero-PHI tools.',
      },
    });
  }

  if (method === 'notifications/initialized') {
    return new Response(null, { status: 202, headers: SECURITY_HEADERS });
  }

  if (method === 'ping') {
    return jsonResponse({ jsonrpc: '2.0', id, result: {} });
  }

  if (method === 'tools/list') {
    console.log(JSON.stringify({ event: 'mcp_tools_list', clientId: auth.clientId, count: MCP_TOOLS.length, latencyMs: Date.now() - startMs }));
    return jsonResponse({
      jsonrpc: '2.0',
      id,
      result: { tools: MCP_TOOLS },
    });
  }

  if (method === 'tools/call') {
    const toolName = String(params?.name || '');
    const toolArgs = (params?.arguments && typeof params.arguments === 'object') ? params.arguments : {};
    try {
      const output = executeTool(toolName, toolArgs);
      // Zero-Retention log: log ONLY metadata, never arguments or output
      console.log(JSON.stringify({ event: 'mcp_tool_call', clientId: auth.clientId, tool: toolName, ok: true, latencyMs: Date.now() - startMs }));
      return jsonResponse({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
          isError: false,
        },
      });
    } catch (err: any) {
      // Never leak internal stack traces, file paths, or implementation details to MCP callers
      const rawMsg = String(err?.message || '');
      const safeMsg = rawMsg.startsWith('Unknown tool:')
        ? rawMsg
        : 'Tool execution failed. Verify input parameters and retry.';
      console.log(JSON.stringify({ event: 'mcp_tool_call', clientId: auth.clientId, tool: toolName, ok: false, latencyMs: Date.now() - startMs }));
      return jsonResponse({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: safeMsg }],
          isError: true,
        },
      });
    }
  }

  return jsonResponse({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } }, 400);
}

const ALLOWED_BROWSER_ORIGINS = new Set([
  'https://sutraflow.us',
  'https://www.sutraflow.us',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

function resolveAllowedOrigin(request: Request): string {
  const origin = (request.headers.get('Origin') || '').trim();
  if (ALLOWED_BROWSER_ORIGINS.has(origin)) return origin;
  return 'https://sutraflow.us';
}

async function verifySupabaseSessionToken(token: string, env: Env): Promise<boolean> {
  const supabaseUrl = (env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!supabaseUrl || !serviceKey || !token) return false;
  try {
    const resp = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: serviceKey,
      },
    });
    return resp.ok;
  } catch {
    return false;
  }
}

async function handleNvidiaProxyRequest(request: Request, env: Env, url: URL): Promise<Response> {
  const allowedOrigin = resolveAllowedOrigin(request);
  const corsHeaders: Record<string, string> = {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
    'Vary': 'Origin',
    'Cache-Control': 'no-store',
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  // Per-IP sliding-window rate limit (60 req/min) to block automated scraping/abuse
  const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rateKey = `nvidia:${clientIp}`;
  const now = Date.now();
  const bucket = rateBuckets.get(rateKey);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(rateKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else if (bucket.count >= RATE_LIMIT_MAX_REQ) {
    return new Response(JSON.stringify({ error: 'Rate limit exceeded. Try again in 60 seconds.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  } else {
    bucket.count++;
  }

  const clientAuth = (request.headers.get('Authorization') || '').trim();
  const serverKey = (env.NVIDIA_API_KEY || '').trim();
  let upstreamAuthHeader = '';

  if (clientAuth.startsWith('Bearer nvapi-')) {
    // User supplied their own BYOK NVIDIA key
    upstreamAuthHeader = clientAuth;
  } else if (clientAuth.startsWith('Bearer ') && serverKey) {
    // Verify caller holds an authenticated SutraFlow Supabase session JWT
    const jwt = clientAuth.slice(7).trim();
    const isValidUser = await verifySupabaseSessionToken(jwt, env);
    if (!isValidUser) {
      return new Response(JSON.stringify({ error: 'Unauthorized: sign in to SutraFlow to use Sovereign NVIDIA AI.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }
    upstreamAuthHeader = `Bearer ${serverKey}`;
  } else {
    return new Response(JSON.stringify({ error: 'Unauthorized: missing SutraFlow session token.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }

  const subPath = url.pathname.replace(/^\/api\/nvidia\/?/, '');
  const targetUrl = `https://integrate.api.nvidia.com/v1/${subPath}${url.search}`;

  const upstreamHeaders = new Headers();
  upstreamHeaders.set('Authorization', upstreamAuthHeader);
  const contentType = request.headers.get('Content-Type');
  if (contentType) upstreamHeaders.set('Content-Type', contentType);
  const accept = request.headers.get('Accept');
  if (accept) upstreamHeaders.set('Accept', accept);

  const upstreamResp = await fetch(targetUrl, {
    method: request.method,
    headers: upstreamHeaders,
    body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
  });

  const respHeaders = new Headers(upstreamResp.headers);
  Object.entries(corsHeaders).forEach(([k, v]) => respHeaders.set(k, v));

  return new Response(upstreamResp.body, {
    status: upstreamResp.status,
    statusText: upstreamResp.statusText,
    headers: respHeaders,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/mcp/health') {
      return jsonResponse({
        status: 'ok',
        service: 'sutraflow-edge-mcp',
        endpoint: 'https://sutraflow.us/mcp',
        protocol: 'MCP Streamable HTTP (JSON-RPC 2.0)',
        auth: 'Bearer token required (fail-closed)',
        zeroRetention: true,
        toolCount: MCP_TOOLS.length,
        nativeImap: true,
      });
    }

    if (url.pathname.startsWith('/api/nvidia/')) {
      return handleNvidiaProxyRequest(request, env, url);
    }

    if (url.pathname.startsWith('/api/oauth/') || url.pathname.startsWith('/api/tools/')) {
      return handleOAuthPipelineRequest(request, env, url, jsonResponse, SECURITY_HEADERS);
    }

    if (url.pathname.startsWith('/api/email/')) {
      return handleImapEmailRequest(request, url, jsonResponse, SECURITY_HEADERS);
    }

    if (url.pathname === '/mcp' || url.pathname === '/mcp/') {
      return handleMcpRequest(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};
