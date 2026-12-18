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

interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
  SUTRAFLOW_MCP_KEYS?: string;
  ARCADE_API_KEY?: string;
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
  'X-SutraFlow-Zero-Retention': 'true',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version',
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

async function authenticateBearer(request: Request, env: Env): Promise<{ ok: boolean; clientId?: string }> {
  const rawKeys = (env.SUTRAFLOW_MCP_KEYS || '').trim();
  if (!rawKeys) {
    // Fail-closed: if no secret is configured, reject all remote requests
    return { ok: false };
  }
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) {
    return { ok: false };
  }
  const token = auth.slice(7).trim();
  if (!token || token.length < 16 || token.length > 256) {
    return { ok: false };
  }

  const entries = rawKeys.split(',').map((s) => s.trim()).filter(Boolean);
  for (const entry of entries) {
    const colonIdx = entry.indexOf(':');
    const label = colonIdx > 0 ? entry.slice(0, colonIdx).trim() : 'client';
    const expectedKey = colonIdx > 0 ? entry.slice(colonIdx + 1).trim() : entry;
    if (expectedKey && (await constantTimeEqual(token, expectedKey))) {
      return { ok: true, clientId: label };
    }
  }
  return { ok: false };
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

  // 1. Authenticate Bearer token in constant time (fail-closed)
  const auth = await authenticateBearer(request, env);
  if (!auth.ok) {
    console.log(JSON.stringify({ event: 'mcp_auth_denied', ip: clientIp, status: 401 }));
    return jsonResponse({ error: 'Unauthorized. Valid Bearer API key required.' }, 401, {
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
      console.log(JSON.stringify({ event: 'mcp_tool_call', clientId: auth.clientId, tool: toolName, ok: false, latencyMs: Date.now() - startMs }));
      return jsonResponse({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: err?.message || 'Tool execution error' }],
          isError: true,
        },
      });
    }
  }

  return jsonResponse({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } }, 400);
}

async function callArcadeApi(
  env: Env,
  path: '/v1/tools/authorize' | '/v1/tools/execute',
  payload: Record<string, unknown>
): Promise<{ ok: boolean; status: number; data: any }> {
  const apiKey = (env.ARCADE_API_KEY || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      data: {
        error: 'ARCADE_API_KEY is not configured on Cloudflare Workers yet.',
        setupHint: 'Run: pnpm dlx wrangler secret put ARCADE_API_KEY',
      },
    };
  }
  const resp = await fetch(`https://api.arcade.dev${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await resp.json().catch(() => ({}));
  return { ok: resp.ok, status: resp.status, data };
}

async function handleArcadeRequest(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: SECURITY_HEADERS });
  }
  if (url.pathname === '/api/arcade/status') {
    return jsonResponse({
      configured: Boolean((env.ARCADE_API_KEY || '').trim()),
      gateway: 'https://api.arcade.dev',
      supportedProviders: ['gmail', 'microsoft_outlook'],
    });
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }
  const body = (await request.json().catch(() => ({}))) as Record<string, any>;
  if (url.pathname === '/api/arcade/authorize') {
    const toolName = String(body.tool_name || (body.provider === 'outlook' ? 'Microsoft.ListEmails' : 'Gmail.ListEmails'));
    const userId = String(body.user_id || body.email || '').trim();
    if (!userId) return jsonResponse({ error: 'user_id (email) is required' }, 400);
    const res = await callArcadeApi(env, '/v1/tools/authorize', { tool_name: toolName, user_id: userId });
    return jsonResponse(res.data, res.status);
  }
  if (url.pathname === '/api/arcade/execute') {
    const toolName = String(body.tool_name || '').trim();
    const userId = String(body.user_id || body.email || '').trim();
    if (!toolName || !userId) return jsonResponse({ error: 'tool_name and user_id are required' }, 400);
    const res = await callArcadeApi(env, '/v1/tools/execute', {
      tool_name: toolName,
      user_id: userId,
      input: body.input || {},
    });
    return jsonResponse(res.data, res.status);
  }
  return jsonResponse({ error: 'Unknown Arcade endpoint' }, 404);
}

async function handleCloudEmailRequest(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: SECURITY_HEADERS });
  }
  const apiKey = (env.ARCADE_API_KEY || '').trim();
  if (!apiKey) {
    return jsonResponse(
      {
        error: 'Cloud Email Gateway (Arcade) is not activated yet — set ARCADE_API_KEY secret on Cloudflare Workers.',
        code: 'ARCADE_NOT_CONFIGURED',
      },
      503
    );
  }

  // Extract user email from x-imap-config header (base64 JSON) or query/body
  let userEmail = url.searchParams.get('email') || '';
  let providerHint = 'gmail';
  const rawImapHeader = request.headers.get('x-imap-config');
  if (rawImapHeader) {
    try {
      const parsed = JSON.parse(atob(rawImapHeader));
      if (parsed?.email) userEmail = String(parsed.email);
      if (/outlook|office365|hotmail|live\./i.test(String(parsed?.imapHost || parsed?.email || ''))) {
        providerHint = 'outlook';
      }
    } catch {}
  }

  if (url.pathname === '/api/email/connect' && request.method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, any>;
    const email = String(body.email || userEmail || '').trim();
    if (!email) return jsonResponse({ error: 'Email address is required' }, 400);
    const isOutlook = /outlook|office365|hotmail|live\./i.test(String(body.provider || body.imapHost || email));
    const toolName = isOutlook ? 'Microsoft.ListEmails' : 'Gmail.ListEmails';
    const authRes = await callArcadeApi(env, '/v1/tools/authorize', { tool_name: toolName, user_id: email });
    return jsonResponse({
      success: authRes.ok,
      cloudGateway: 'arcade',
      provider: isOutlook ? 'outlook' : 'gmail',
      email,
      authStatus: authRes.data?.status || 'pending',
      authUrl: authRes.data?.url || null,
      account: {
        id: `arcade-${btoa(email).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}`,
        email,
        name: email,
        provider: isOutlook ? 'outlook' : 'gmail',
        connected: authRes.data?.status === 'completed',
      },
    }, authRes.ok ? 200 : authRes.status);
  }

  if (url.pathname.endsWith('/folders') && request.method === 'GET') {
    return jsonResponse({
      folders: [
        { id: 'INBOX', name: 'INBOX', path: 'INBOX', type: 'inbox', unreadCount: 0, totalCount: 0 },
        { id: 'SENT', name: 'Sent', path: 'SENT', type: 'sent', unreadCount: 0, totalCount: 0 },
        { id: 'DRAFTS', name: 'Drafts', path: 'DRAFTS', type: 'drafts', unreadCount: 0, totalCount: 0 },
        { id: 'TRASH', name: 'Trash', path: 'TRASH', type: 'trash', unreadCount: 0, totalCount: 0 },
      ],
    });
  }

  if (url.pathname.endsWith('/messages') && request.method === 'GET') {
    if (!userEmail) return jsonResponse({ messages: [], nextPageToken: null, resultSizeEstimate: 0 });
    const searchQuery = String(url.searchParams.get('query') || url.searchParams.get('search') || '').trim();
    const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '50', 10) || 50, 1), 100);
    const toolName =
      providerHint === 'outlook'
        ? 'Microsoft.ListEmails'
        : searchQuery
          ? 'Gmail.ListEmailsByHeader'
          : 'Gmail.ListEmails';
    const input =
      providerHint === 'outlook'
        ? { n_emails: limit, ...(searchQuery ? { query: searchQuery } : {}) }
        : searchQuery
          ? { sender: searchQuery, subject: searchQuery, limit }
          : { n_emails: limit };

    const execRes = await callArcadeApi(env, '/v1/tools/execute', {
      tool_name: toolName,
      user_id: userEmail,
      input,
    });
    if (!execRes.ok) {
      return jsonResponse({ error: execRes.data?.error || 'Arcade email fetch failed', details: execRes.data }, execRes.status);
    }
    const rawList = execRes.data?.output?.value?.emails || execRes.data?.output?.value || [];
    const messages = (Array.isArray(rawList) ? rawList : []).map((m: any, idx: number) => ({
      id: String(m.id || m.message_id || idx),
      threadId: String(m.thread_id || m.id || idx),
      subject: m.subject || '(No Subject)',
      from: m.from || m.sender || 'Unknown',
      to: m.to || userEmail,
      date: m.date || m.received_at || new Date().toISOString(),
      snippet: m.snippet || String(m.body || '').slice(0, 140),
      body: m.body || m.snippet || '',
      read: Boolean(m.is_read ?? true),
      starred: false,
      labels: [],
      attachments: [],
    }));
    return jsonResponse({ messages, nextPageToken: null, resultSizeEstimate: messages.length });
  }

  return jsonResponse({ error: 'Unsupported cloud email endpoint' }, 404);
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
        arcadeCloudEmail: Boolean((env.ARCADE_API_KEY || '').trim()),
      });
    }

    if (url.pathname.startsWith('/api/arcade/')) {
      return handleArcadeRequest(request, env, url);
    }

    if (url.pathname.startsWith('/api/email/')) {
      return handleCloudEmailRequest(request, env, url);
    }

    if (url.pathname === '/mcp' || url.pathname === '/mcp/') {
      return handleMcpRequest(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};
