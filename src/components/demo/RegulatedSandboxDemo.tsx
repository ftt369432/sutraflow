import React, { useState } from 'react';
import {
  ShieldCheck,
  Mail,
  FolderPlus,
  Calendar,
  Scale,
  Stethoscope,
  Building2,
  FileSearch,
  Receipt,
  Play,
  RotateCcw,
  Lock,
  CheckCircle2,
  ArrowRight,
  Video,
  Layers,
  Cpu,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

type EntityId = 'law_firm' | 'lien_collections' | 'doctor' | 'medical_clinic' | 'qme_office';

interface StageData {
  step: number;
  module: string;
  title: string;
  summary: string;
  redactedPayload: string[];
  complianceBadge: string;
}

interface EntityScenario {
  id: EntityId;
  label: string;
  shortLabel: string;
  tenantVaultId: string;
  icon: React.ComponentType<{ className?: string }>;
  regulations: string[];
  brainFile: string;
  tagline: string;
  stages: StageData[];
}

const SCENARIOS: EntityScenario[] = [
  {
    id: 'law_firm',
    label: 'Law Firm / Practice Mgmt',
    shortLabel: 'Law Firm',
    tenantVaultId: 'ISOLATED-VAULT :: TENANT-LAW-01 (Zero-Retention)',
    icon: Scale,
    regulations: ['CA SB 574 (Eff. Jan 1, 2027)', 'State Bar 2026 Agentic AI', 'CPPA ADMT'],
    brainFile: '00_IDENTITY_AND_COMPLIANCE.md → Attorney-Only Sign-Off Gate',
    tagline: 'Redacted intake, EAMS/court notice sorting, matter folder creation, and verified citation checks.',
    stages: [
      {
        step: 1,
        module: 'Email Pull & Auto-Sort',
        title: 'Incoming Court / Adjuster Notice Masked & Tagged',
        summary: 'Proprietary pass-through harness reads inbound mail, strips identifiers in display logs, and classifies as P0 Statutory Deadline.',
        redactedPayload: [
          'Matter: [REDACTED CLAIMANT] v. [REDACTED EMPLOYER]',
          'DOB: [REDACTED] | ADJ: ADJ-[REDACTED]',
          'Attachment: Notice_of_MSC_Hearing.pdf → Routed to Litigation Queue',
        ],
        complianceBadge: 'Rule 1.6 Local Isolation',
      },
      {
        step: 2,
        module: 'Vault & Auto-Folder',
        title: 'New Matter Tree Created & Auto-Vectored Locally',
        summary: 'Creates standardized matter folders inside the firm’s own Vault and indexes exhibits locally on Zero-PHI hardware.',
        redactedPayload: [
          'Created: /CLIENT_VAULT/MATTERS/ADJ-[REDACTED]/01_PLEADINGS/',
          'Created: /CLIENT_VAULT/MATTERS/ADJ-[REDACTED]/02_MEDICAL_CHRONOLOGY/',
          'Vector Index: 142 pages indexed locally (0 bytes sent to public cloud)',
        ],
        complianceBadge: '100% Client-Owned Data',
      },
      {
        step: 3,
        module: 'Auto-Scheduler & Tasks',
        title: 'Statutory Deadlines & Pre-Trial Prep Scheduled',
        summary: 'Extracts hearing date, checks partner calendar availability, and schedules 15-day and 5-day prep reminders.',
        redactedPayload: [
          'Calendar Hold: MSC Hearing — [REDACTED DATE] @ 08:30 AM PT',
          'Auto-Task: Pre-Trial Conference Statement Draft (Due T-10 days)',
          'Status: Staged for Attorney Confirmation',
        ],
        complianceBadge: 'Zero Missed Clocks',
      },
      {
        step: 4,
        module: 'CA Compliance Gate',
        title: 'SB 574 Citation & Human-Approval Gate Passed',
        summary: 'Flags all statutory/case citations for attorney verification and locks outbound send until licensed attorney clicks Approve.',
        redactedPayload: [
          'Watermarked: DRAFT FOR LICENSED ATTORNEY REVIEW ONLY',
          'Citations Flagged: Lab. Code § 4600, 8 CCR § 10670 (Verified against local corpus)',
          'Zero-Retention Flush: Ephemeral buffer wiped post-write',
        ],
        complianceBadge: 'CA SB 574 Ready',
      },
    ],
  },
  {
    id: 'lien_collections',
    label: 'Lien Collections & Recovery',
    shortLabel: 'Lien Collections',
    tenantVaultId: 'ISOLATED-VAULT :: TENANT-LIEN-02 (Zero-Retention)',
    icon: Receipt,
    regulations: ['LC § 4903 / 8 CCR', 'CA SB 574', 'Zero-Retention Harness'],
    brainFile: '01_SOP_EMAIL_AND_SORTING.md → EOR & Objection Triage',
    tagline: 'Automated EOR parsing, WCAB lien file creation, balance ledger math, and lien conference scheduling.',
    stages: [
      {
        step: 1,
        module: 'Email Pull & Auto-Sort',
        title: 'Carrier EOR & Objection Sorted by ADJ Number',
        summary: 'Pulls carrier EORs and defense objections, redacts patient PII in summaries, and flags underpaid CPT lines.',
        redactedPayload: [
          'Patient: [REDACTED PATIENT] | DOB: [REDACTED]',
          'Claim: [REDACTED CLAIM #] | ADJ: ADJ-[REDACTED]',
          'Carrier Offer: $1,140.00 vs. Billed OMFS Balance: $4,820.00',
        ],
        complianceBadge: 'Zero Cloud Retention',
      },
      {
        step: 2,
        module: 'Vault & Auto-Folder',
        title: 'Lien Recovery File & Itemized Ledger Created',
        summary: 'Auto-creates lien directory inside client’s Vault with itemized billing ledger and penalty/interest worksheet.',
        redactedPayload: [
          'Created: /CLIENT_VAULT/LIENS/ADJ-[REDACTED]_RECOVERY/',
          'Generated: Itemized_OMFS_Variance_Ledger_REDACTED.md',
          'Attached: Proof of Service & Statutory Notice Draft',
        ],
        complianceBadge: 'Deterministic Math',
      },
      {
        step: 3,
        module: 'Auto-Scheduler & Tasks',
        title: 'Lien Conference & Follow-Up Cadence Booked',
        summary: 'Calendars WCAB Lien Conference and schedules 14-day adjuster follow-up reminders automatically.',
        redactedPayload: [
          'Calendar Hold: WCAB Lien Conference — [REDACTED DATE]',
          'Auto-Reminder: Send Settlement Demand Follow-Up (T-7 days)',
          'Website Portal Sync: Provider referral status updated',
        ],
        complianceBadge: 'Auto-Scheduled',
      },
      {
        step: 4,
        module: 'CA Compliance Gate',
        title: 'Human Representative Sign-Off & Buffer Flush',
        summary: 'Holds demand letter for licensed attorney / authorized hearing representative approval before transmission.',
        redactedPayload: [
          'Approval Gate: Pending Authorized Representative Sign-Off',
          'IP Shield: Proprietary MCP logic executed black-box (not exposed)',
          'Zero-Retention Flush: Complete',
        ],
        complianceBadge: 'SB 574 / 8 CCR Aligned',
      },
    ],
  },
  {
    id: 'doctor',
    label: 'Doctor / Solo Physician',
    shortLabel: 'Doctor / PTP',
    tenantVaultId: 'ISOLATED-VAULT :: TENANT-MD-03 (Zero-PHI Local)',
    icon: Stethoscope,
    regulations: ['CA AB 3030 (Active)', 'CA SB 1120 (Active)', 'HIPAA / CMIA Zero-PHI'],
    brainFile: '04_TEMPLATES_AND_TONE.md → AB 3030 Human-Review Gate',
    tagline: 'Zero-PHI local chart prep, referral packet sorting, PR-2 drafting, and physician-approved patient letters.',
    stages: [
      {
        step: 1,
        module: 'Email Pull & Auto-Sort',
        title: 'Referral & Lab Packet Pulled Locally (Zero-PHI)',
        summary: 'Sorts incoming imaging/referral packets into the treating physician’s local queue without uploading PHI to public AI.',
        redactedPayload: [
          'Patient: [REDACTED PATIENT] | DOB: [REDACTED] | MRN: [REDACTED]',
          'Packet: MRI_Lumbar_Report_REDACTED.pdf + Prior PR-2',
          'Route: Dr. [REDACTED] Pre-Visit Prep Queue',
        ],
        complianceBadge: 'Zero-PHI Local GPU',
      },
      {
        step: 2,
        module: 'Vault & Auto-Folder',
        title: 'Patient Chart Folder & Pre-Visit Brief Built',
        summary: 'Creates patient folder on office hardware and drafts a structured clinical summary for 1-click physician review.',
        redactedPayload: [
          'Created: /OFFICE_VAULT/PATIENTS/MRN-[REDACTED]/',
          'Drafted: PreVisit_Clinical_Brief_REDACTED.md (Page-cited)',
          'Drafted: PR-2 Progress Report Shell (Awaiting MD exam findings)',
        ],
        complianceBadge: '100% Practice-Owned',
      },
      {
        step: 3,
        module: 'Auto-Scheduler & Tasks',
        title: 'Follow-Up Visit & PR-2 Clock Scheduled',
        summary: 'Books 45-day follow-up window and alerts front desk on pending RFA authorization status.',
        redactedPayload: [
          'Calendar Hold: 45-Day Follow-Up — [REDACTED PATIENT]',
          'Task: Verify RFA Response Window (5 business days)',
          'Portal Sync: Patient intake form pre-populated',
        ],
        complianceBadge: 'Auto-Scheduled',
      },
      {
        step: 4,
        module: 'CA Compliance Gate',
        title: 'AB 3030 Human-Reviewed Exemption Verified',
        summary: 'Queues patient letter for 1-click physician read/review/approval (or prepends AB 3030 GenAI notice if unreviewed).',
        redactedPayload: [
          'AB 3030 Gate: Queued for MD Read & Approve before send',
          'SB 1120 Gate: Clinical judgment strictly physician-authored',
          'Zero-Retention Flush: Verified',
        ],
        complianceBadge: 'AB 3030 & SB 1120',
      },
    ],
  },
  {
    id: 'medical_clinic',
    label: 'Medical Clinic / Practice',
    shortLabel: 'Medical Clinic',
    tenantVaultId: 'ISOLATED-VAULT :: TENANT-CLINIC-04 (Zero-PHI)',
    icon: Building2,
    regulations: ['CA AB 3030', 'CA SB 1120', 'CPPA ADMT (Jan 1, 2027)'],
    brainFile: '03_CALENDAR_AND_SCHEDULING.md → Multi-Provider Routing',
    tagline: 'Front-desk intake triage, website self-scheduling, RFA/UR tracking, and multi-provider folder automation.',
    stages: [
      {
        step: 1,
        module: 'Website & Email Intake',
        title: 'Attached Website Form & Inbox Auto-Triaged',
        summary: 'Captures patient request from the clinic’s attached website portal + inbox and routes to the right provider specialty.',
        redactedPayload: [
          'Patient: [REDACTED PATIENT] | DOB: [REDACTED] | Phone: [REDACTED]',
          'Visit Type: Orthopedic Consult (New Referral)',
          'ADMT Notice: Pre-use administrative automation notice logged',
        ],
        complianceBadge: 'CPPA ADMT Ready',
      },
      {
        step: 2,
        module: 'Vault & Auto-Folder',
        title: 'New Patient Intake Packet Created Automatically',
        summary: 'Creates isolated patient directory inside clinic storage and attaches insurance/referral verification checklist.',
        redactedPayload: [
          'Created: /CLINIC_VAULT/INTAKE/PT-[REDACTED]_2026/',
          'Checklist: Insurance Eligibility + Consent + Referral Verified',
          'Cross-Tenant Isolation: Strictly bound to TENANT-CLINIC-04',
        ],
        complianceBadge: 'Zero-Retention Harness',
      },
      {
        step: 3,
        module: 'Auto-Scheduler & Tasks',
        title: 'Multi-Provider Slot Booked & Reminders Armed',
        summary: 'Matches provider availability, books appointment slot, and stages SMS/email confirmation + waitlist backfill.',
        redactedPayload: [
          'Booked: Dr. [REDACTED] — [REDACTED DATE] @ 10:15 AM',
          'Reminder Cadence: 48h & 2h pre-visit reminders staged',
          'UR Follow-Up: RFA tracking timer set (SB 1120 compliant)',
        ],
        complianceBadge: '24/7 Auto-Booking',
      },
      {
        step: 4,
        module: 'CA Compliance Gate',
        title: 'SB 1120 & AB 3030 Clinical Guardrails Enforced',
        summary: 'Blocks any automated clinical denial or unreviewed medical advice; routes clinical messages to licensed staff.',
        redactedPayload: [
          'SB 1120 Guardrail: Zero automated medical-necessity denials',
          'AB 3030 Guardrail: Admin scheduling exempt; clinical drafts gated',
          'Audit Log: Metadata-only compliance stamp recorded locally',
        ],
        complianceBadge: 'Constant Compliance',
      },
    ],
  },
  {
    id: 'qme_office',
    label: 'QME / Med-Legal Office',
    shortLabel: 'QME Office',
    tenantVaultId: 'ISOLATED-VAULT :: TENANT-QME-05 (Zero-PHI 4090)',
    icon: FileSearch,
    regulations: ['8 CCR / DWC 30-Day Clock', 'AB 3030 & SB 1120', 'CA SB 574'],
    brainFile: '02_FILE_NAMING_AND_FOLDERS.md → Subpoenaed Record Taxonomy',
    tagline: '1,000+ page subpoenaed record indexing on local GPU with page-level citations and strict QME timeline clocks.',
    stages: [
      {
        step: 1,
        module: 'Email Pull & Auto-Sort',
        title: 'DWC Panel & Advocacy Letters Auto-Sorted',
        summary: 'Pulls attorney advocacy letters and subpoenaed record links, masking examinee PII in summaries.',
        redactedPayload: [
          'Examinee: [REDACTED EXAMINEE] | DOB: [REDACTED]',
          'ADJ: ADJ-[REDACTED] | Panel #: [REDACTED]',
          'Records Received: 1,140 pages (4 subpoenaed PDF packets)',
        ],
        complianceBadge: 'Zero-PHI Local GPU',
      },
      {
        step: 2,
        module: 'Vault & Auto-Folder',
        title: 'Examinee Vault Indexed with Page-Level Citations',
        summary: 'Locally vectors all 1,140 pages and extracts a chronological record index tying every clinical fact to exact exhibit + page.',
        redactedPayload: [
          'Created: /QME_VAULT/EXAMINEES/PANEL-[REDACTED]/',
          'Chronology Entry: [REDACTED DATE] — Lumbar MRI (Ex. B, p. 412)',
          'Duplicate Check: 184 duplicate billing pages flagged & separated',
        ],
        complianceBadge: 'Page-Cited Grounding',
      },
      {
        step: 3,
        module: 'Auto-Scheduler & Tasks',
        title: 'QME Exam & 30-Day Statutory Report Clock Set',
        summary: 'Schedules QME evaluation, 20-day record-review cutoff, and 30-day DWC report service deadline automatically.',
        redactedPayload: [
          'Exam Date: [REDACTED DATE] | Location: [REDACTED SUITE]',
          'Statutory Clock: 30-Day Report Due — [REDACTED DATE +30d]',
          'Portal Sync: Attorney record-upload receipt confirmed',
        ],
        complianceBadge: '8 CCR Timeline Lock',
      },
      {
        step: 4,
        module: 'CA Compliance Gate',
        title: 'Evaluator-Only Causation & WPI Gate Enforced',
        summary: 'Guarantees AI handles record organization only; licensed QME authors all causation, apportionment, and WPI determinations.',
        redactedPayload: [
          'Evaluator Gate: Causation / Apportionment / WPI locked to QME MD',
          'Zero-Retention Flush: No medical records ever leave office hardware',
          'Secret-Sauce IP Shield: Proprietary MCP executed locally black-box',
        ],
        complianceBadge: 'QME / AB 3030 / SB 574',
      },
    ],
  },
];

function getYoutubeEmbedUrl(rawUrl?: string): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (watchMatch) return `https://www.youtube.com/embed/${watchMatch[1]}?rel=0`;
  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  if (shortMatch) return `https://www.youtube.com/embed/${shortMatch[1]}?rel=0`;
  if (trimmed.includes('youtube.com/embed/')) return trimmed;
  return null;
}

export const RegulatedSandboxDemo: React.FC<{ onBookAudit?: () => void }> = ({ onBookAudit }) => {
  const [selectedEntity, setSelectedEntity] = useState<EntityId>('law_firm');
  const [activeStage, setActiveStage] = useState<number>(0);
  const [isSimulating, setIsSimulating] = useState(false);

  const scenario = SCENARIOS.find((s) => s.id === selectedEntity) || SCENARIOS[0];
  const embedUrl = getYoutubeEmbedUrl(import.meta.env.VITE_DEMO_YOUTUBE_URL);

  const handleSelectEntity = (id: EntityId) => {
    setSelectedEntity(id);
    setActiveStage(0);
    setIsSimulating(false);
  };

  const handleRunSimulation = () => {
    setIsSimulating(true);
    setActiveStage(0);
    scenario.stages.forEach((_, idx) => {
      if (idx === 0) return;
      setTimeout(() => {
        setActiveStage(idx);
        if (idx === scenario.stages.length - 1) {
          setIsSimulating(false);
        }
      }, idx * 950);
    });
  };

  return (
    <div className="space-y-8">
      {/* Embedded Video Pitch / Product Walkthrough Banner */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950/40 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-3">
            <Badge className="bg-teal-500/15 text-teal-300 border border-teal-500/30 text-xs">
              <Video className="h-3.5 w-3.5 mr-1.5 inline" /> 90-Second Platform Walkthrough
            </Badge>
            <h3 className="text-xl font-bold text-white leading-snug">
              Watch SutraFlow Move Redacted Work Across Your Entire Office
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              See how one Zero-Retention AI Harness pulls emails, sorts records, creates folders,
              auto-schedules appointments, and enforces California compliance—while keeping
              every client’s data 100% isolated and 100% yours.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                size="sm"
                onClick={handleRunSimulation}
                disabled={isSimulating}
                className="bg-teal-600 hover:bg-teal-500 text-white"
              >
                <Play className="h-4 w-4 mr-1.5" />
                {isSimulating ? 'Running Live Flow...' : 'Run Interactive Sandbox'}
              </Button>
              {onBookAudit && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onBookAudit}
                  className="border-slate-700 text-slate-200 hover:bg-slate-800"
                >
                  Book 15-Min Compliance Audit <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            {embedUrl ? (
              <div className="aspect-video w-full rounded-xl overflow-hidden border border-slate-700 shadow-xl bg-black">
                <iframe
                  src={embedUrl}
                  title="SutraFlow OS Product Walkthrough"
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="aspect-video w-full rounded-xl border border-slate-700/80 bg-slate-950/90 p-6 flex flex-col justify-between relative overflow-hidden">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1.5 text-teal-400 font-medium">
                    <Cpu className="h-4 w-4" /> Live Architecture Preview (Zero-PHI Local + Hybrid)
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    YouTube Embed Ready
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-4">
                  {[
                    { icon: Mail, label: '1. Pull & Sort Email' },
                    { icon: FolderPlus, label: '2. Create Vault Files' },
                    { icon: Calendar, label: '3. Auto-Schedule' },
                    { icon: ShieldCheck, label: '4. CA Compliance Gate' },
                  ].map((item) => {
                    const ItemIcon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="rounded-lg border border-slate-800 bg-slate-900/90 p-3 text-center space-y-1.5"
                      >
                        <ItemIcon className="h-5 w-5 text-teal-400 mx-auto" />
                        <div className="text-[11px] font-medium text-slate-200">{item.label}</div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/80 pt-3">
                  <span>All names, DOBs, ADJ &amp; MRN numbers in this sandbox are redacted.</span>
                  <span className="text-teal-300 font-medium">Click "Run Interactive Sandbox" →</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5-Entity Switcher */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <Layers className="h-4 w-4 text-teal-400" />
              1. Choose Your Office Type (Each Tenant Sandbox Is Completely Separate)
            </h4>
            <p className="text-xs text-slate-400">
              Every client receives an isolated Vault and unpacked .md Brain—zero shared data across accounts.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono">
            <Lock className="h-3.5 w-3.5" />
            {scenario.tenantVaultId}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {SCENARIOS.map((item) => {
            const Icon = item.icon;
            const active = item.id === selectedEntity;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectEntity(item.id)}
                className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                  active
                    ? 'bg-teal-600/20 border-teal-400/60 text-white shadow-md shadow-teal-500/10'
                    : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-teal-300' : 'text-slate-400'}`} />
                <span className="text-xs font-semibold truncate">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Scenario Overview + Compliance Badges */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-base font-bold text-white">{scenario.label}</h4>
              {scenario.regulations.map((reg) => (
                <Badge
                  key={reg}
                  variant="secondary"
                  className="bg-slate-800 text-teal-300 border border-slate-700 text-[11px]"
                >
                  {reg}
                </Badge>
              ))}
            </div>
            <p className="text-xs text-slate-400">{scenario.tagline}</p>
            <p className="text-[11px] font-mono text-slate-500">
              Client Brain Rule: {scenario.brainFile}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              onClick={handleRunSimulation}
              disabled={isSimulating}
              className="bg-blue-600 hover:bg-blue-500 text-white"
            >
              <Play className="h-3.5 w-3.5 mr-1.5" />
              {isSimulating ? 'Moving Across Platform...' : 'Simulate Full Flow'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setActiveStage(0);
                setIsSimulating(false);
              }}
              className="border-slate-700 text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* 4-Stage Platform Movement Pipeline */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {scenario.stages.map((stage, idx) => {
            const isCurrent = idx === activeStage;
            const isDone = idx < activeStage;
            return (
              <button
                key={stage.step}
                onClick={() => setActiveStage(idx)}
                className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between ${
                  isCurrent
                    ? 'bg-slate-800/90 border-teal-400/70 ring-1 ring-teal-400/30'
                    : isDone
                    ? 'bg-slate-900/90 border-emerald-500/40'
                    : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-teal-400">STEP 0{stage.step}</span>
                    {isDone || isCurrent ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <span className="text-slate-600">Queued</span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-white">{stage.module}</div>
                  <div className="text-[11px] text-slate-400 line-clamp-2">{stage.title}</div>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-800/80">
                  <span className="text-[10px] font-semibold text-teal-300">
                    {stage.complianceBadge}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Stage Redacted Output Inspector */}
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-white">
              Stage {scenario.stages[activeStage].step}: {scenario.stages[activeStage].title}
            </div>
            <Badge className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[11px]">
              <ShieldCheck className="h-3.5 w-3.5 mr-1 inline" />
              Redacted Sample • Zero-Retention Pass-Through
            </Badge>
          </div>
          <p className="text-xs text-slate-400">{scenario.stages[activeStage].summary}</p>
          <div className="rounded-lg bg-slate-900 border border-slate-800 p-3 font-mono text-xs text-teal-200 space-y-1.5">
            {scenario.stages[activeStage].redactedPayload.map((line, i) => (
              <div key={i} className="flex items-start gap-2">
                <span className="text-slate-500 select-none">›</span>
                <span>{line}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
