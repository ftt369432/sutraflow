import React from 'react';
import {
  Terminal,
  Cpu,
  ShieldCheck,
  GitBranch,
  Scale,
  FileText,
  AlertOctagon,
  BookOpen,
  Stethoscope,
  Activity,
  ClipboardList,
  Calculator,
  Receipt,
  Briefcase,
  Target,
  Sparkles,
  ArrowRight,
  Database,
  Clock,
  MessageSquare,
  Plus,
  Building2,
  DollarSign
} from 'lucide-react';
import { DomainType, DomainProfile } from '../../services/ai/UniversalDomainOperator';
import type { WorkbenchSession } from './WorkbenchSessionHistoryDrawer';
import type { SavedClientWorkspace } from './BrainGenesisModal';

interface StarterCard {
  id: string;
  title: string;
  tag: string;
  description: string;
  prompt: string;
  icon: any;
  accent: string;
}

interface WorkbenchIntroPanelProps {
  activeDomainType: DomainType;
  activeProfile: DomainProfile;
  onSelectWorkflow: (prompt: string, title?: string) => void;
  onLoadDemoCase?: () => void;
  recentSessions?: WorkbenchSession[];
  activeSessionId?: string;
  onResumeSession?: (sessionId: string) => void;
  onOpenHistory?: () => void;
  onOpenCreateWorkspace?: () => void;
  savedWorkspaces?: SavedClientWorkspace[];
  onSelectSavedWorkspace?: (ws: SavedClientWorkspace) => void;
}

export const WorkbenchIntroPanel: React.FC<WorkbenchIntroPanelProps> = ({
  activeDomainType,
  activeProfile,
  onSelectWorkflow,
  onLoadDemoCase,
  recentSessions,
  activeSessionId,
  onResumeSession,
  onOpenHistory,
  onOpenCreateWorkspace,
  savedWorkspaces = [],
  onSelectSavedWorkspace
}) => {
  // Domain-specific starter cards
  const getCards = (): StarterCard[] => {
    switch (activeDomainType) {
      case 'coding':
        return [
          {
            id: 'code-rfc',
            title: 'Architecture RFC & Blueprint',
            tag: 'System Design',
            description: 'Decompose service topologies, data pipelines, failure domains, latency SLAs, and component models.',
            prompt: 'Draft a comprehensive System Architecture RFC for our service. Detail component decomposition, data flows, latency SLAs, failure modes, and threat vectors.',
            icon: Cpu,
            accent: 'from-blue-500/10 to-indigo-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400'
          },
          {
            id: 'code-api',
            title: 'Full-Stack API Contract Specification',
            tag: 'OpenAPI / TS',
            description: 'Generate strict TypeScript interfaces, REST/tRPC endpoint schemas, request/response payloads, and error status codes.',
            prompt: 'Formulate a typed full-stack OpenAPI / TypeScript API contract specification with request/response schemas, error status codes, authentication scopes, and validation middleware.',
            icon: Terminal,
            accent: 'from-emerald-500/10 to-teal-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
          },
          {
            id: 'code-security',
            title: 'OWASP Security & Hardening Audit',
            tag: 'Security & Auth',
            description: 'Strict code and infrastructure vulnerability audit targeting injection, token leakage, CORS, and secret exposure.',
            prompt: 'Perform a strict OWASP Top 10 code and infrastructure security audit. Identify injection, token exposure, and CORS risks, and generate verified remediation patches.',
            icon: ShieldCheck,
            accent: 'from-amber-500/10 to-orange-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
          },
          {
            id: 'code-cicd',
            title: 'CI/CD Pipeline & Deploy Automation',
            tag: 'DevOps / Docker',
            description: 'Formulate automated GitHub Actions workflows with type-checking, automated testing gates, container builds, and rollback triggers.',
            prompt: 'Design an enterprise CI/CD deployment blueprint with GitHub Actions, automated type checking, linting, test suites, container builds, and blue-green rollback triggers.',
            icon: GitBranch,
            accent: 'from-purple-500/10 to-pink-500/10 border-purple-500/30 text-purple-600 dark:text-purple-400'
          }
        ];

      case 'legal':
        return [
          {
            id: 'legal-pleading',
            title: '28-Line Verified Legal Pleading',
            tag: 'WCAB Pleading',
            description: 'Formal 28-line legal pleading with case caption, chronological facts, statutory points & authorities, and proof of service.',
            prompt: 'Draft a formal 28-line verified WCAB legal pleading with complete case caption, factual chronology, statutory points & authorities, and formal verification with proof of service.',
            icon: Scale,
            accent: 'from-blue-500/10 to-indigo-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400'
          },
          {
            id: 'legal-4650',
            title: 'LC § 4650(b)(1) Downcoding & Sham Audit',
            tag: 'Warren Brower',
            description: 'Forensic audit under Warren Brower (2014) 79 CCC 550 for mandatory interim PD advances, sham payments, and retroactive 100% PTD adjustments.',
            prompt: 'Execute a forensic statutory audit under Labor Code § 4650(b)(1) and Warren Brower v. David Jones Construction (2014) 79 CCC 550 (En Banc). Audit carrier interim permanent disability advance delays, sham payments, and 100% PTD retroactive adjustments.',
            icon: AlertOctagon,
            accent: 'from-rose-500/10 to-red-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
          },
          {
            id: 'legal-qme',
            title: 'QME Impairment & Apportionment Review',
            tag: 'AMA Guides 5th',
            description: 'Forensic medical record review: calculate Whole Person Impairment (WPI), audit diagnostic imaging, and challenge speculative LC § 4663 apportionment.',
            prompt: 'Analyze the medical-legal record. Extract diagnostic imaging, calculate Whole Person Impairment (WPI) under AMA Guides 5th Edition, audit causation, and challenge improper apportionment under Labor Code §§ 4663 and 4664.',
            icon: FileText,
            accent: 'from-amber-500/10 to-yellow-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
          },
          {
            id: 'legal-10964',
            title: '8 CCR § 10964 Answer to WCJ Report',
            tag: 'Reconsideration',
            description: 'Formulate Request for Approval to Answer WCJ Report on Reconsideration, exposing factual conflations with en banc citations.',
            prompt: 'Draft a formal Request for Approval to Answer WCJ Report under 8 CCR § 10964, identifying factual conflations between specific injury and cumulative trauma claims with cited en banc authorities.',
            icon: BookOpen,
            accent: 'from-emerald-500/10 to-teal-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
          }
        ];

      case 'medical':
        return [
          {
            id: 'med-chart',
            title: 'Clinical Chart Extraction & Narrative',
            tag: 'Clinical Narrative',
            description: 'Synthesize objective clinical examination milestones, diagnostic imaging, and surgical records into an actionable chronology.',
            prompt: 'Extract objective clinical milestones, surgical interventions, prescription history, and physical examination findings from the provided medical chart.',
            icon: Stethoscope,
            accent: 'from-teal-500/10 to-emerald-500/10 border-teal-500/30 text-teal-600 dark:text-teal-400'
          },
          {
            id: 'med-wpi',
            title: 'AMA Guides 5th Edition WPI Calculation',
            tag: 'Impairment Rating',
            description: 'Calculate Whole Person Impairment rating across spine, upper/lower extremities, DRE categories, and pain add-ons.',
            prompt: 'Calculate Whole Person Impairment (WPI) using the AMA Guides to the Evaluation of Permanent Impairment (5th Edition), cross-referencing range of motion, DRE categories, and pain add-ons.',
            icon: Activity,
            accent: 'from-cyan-500/10 to-blue-500/10 border-cyan-500/30 text-cyan-600 dark:text-cyan-400'
          },
          {
            id: 'med-mtus',
            title: 'MTUS / ACOEM Treatment Necessity Rebuttal',
            tag: 'Evidence Guidelines',
            description: 'Formulate substantive treatment justification addressing disputed MRI authorization, injection therapy, or surgical intervention.',
            prompt: 'Draft a medical treatment necessity rebuttal under MTUS and ACOEM clinical guidelines addressing disputed physical therapy, MRI diagnostics, or surgical requests.',
            icon: ClipboardList,
            accent: 'from-indigo-500/10 to-purple-500/10 border-indigo-500/30 text-indigo-600 dark:text-indigo-400'
          },
          {
            id: 'med-apportion',
            title: 'Escobedo Substantial Evidence Audit',
            tag: 'Apportionment',
            description: 'Audit physician apportionment conclusions under Escobedo v. Marshalls for scientific pathology and legal substantiality.',
            prompt: 'Audit physician apportionment conclusions under Escobedo v. Marshalls for legal substantiality, ensuring percentages are grounded in verifiable pathology rather than speculative history.',
            icon: Scale,
            accent: 'from-amber-500/10 to-orange-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
          }
        ];

      case 'accounting':
        return [
          {
            id: 'acct-penalty',
            title: 'LC § 4622 Late Penalties & Interest',
            tag: 'Statutory Interest',
            description: 'Calculate statutory 10% late payment penalty and 7% per annum interest on delinquent medical-legal evaluations.',
            prompt: 'Calculate statutory 10% late penalties and 7% per annum interest under California Labor Code § 4622 for medical-legal billing not paid or objected to within 60 days.',
            icon: Calculator,
            accent: 'from-emerald-500/10 to-teal-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
          },
          {
            id: 'acct-omfs',
            title: 'OMFS / RBRVS Fee Rate Audit',
            tag: 'Fee Schedule',
            description: 'Reconcile CPT procedure line items against the Official Medical Fee Schedule, verifying conversion factors and modifiers.',
            prompt: 'Audit billing line items against the California Official Medical Fee Schedule (OMFS / RBRVS), verifying conversion factors, RVU values, and appropriate billing modifiers.',
            icon: Receipt,
            accent: 'from-blue-500/10 to-cyan-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400'
          },
          {
            id: 'acct-ledger',
            title: 'Lien Claimant Payment Objection Ledger',
            tag: 'Financial Ledger',
            description: 'Assemble an itemized fee defense ledger detailing EOB underpayments, downcoded codes, and 8 CCR § 10786 service proofs.',
            prompt: 'Compile an itemized medical billing objection ledger comparing EOB allowances, downcoded CPT codes, and strict proof of service verification under 8 CCR § 10786.',
            icon: FileText,
            accent: 'from-violet-500/10 to-purple-500/10 border-violet-500/30 text-violet-600 dark:text-violet-400'
          },
          {
            id: 'acct-interest',
            title: 'Prejudgment Interest Calculator (§ 3287)',
            tag: 'Civil Code',
            description: 'Calculate daily compound and simple interest under California Civil Code § 3287 and Labor Code § 5800 awards.',
            prompt: 'Calculate prejudgment interest under California Civil Code § 3287 and Labor Code § 5800 across an itemized payment schedule with exact milestone dates.',
            icon: Sparkles,
            accent: 'from-amber-500/10 to-yellow-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
          }
        ];

      default:
        return [
          {
            id: 'ops-exec',
            title: 'Chief of Staff Strategic Decomposition',
            tag: 'Executive Memo',
            description: 'Decompose macro objectives into departmental workstreams across Legal, Finance, Revenue, and Gatekeeper QA.',
            prompt: 'Decompose this macro executive objective into atomic department workstreams (Revenue, Legal, Finance, Operations), establishing dependencies and Gatekeeper verification milestones.',
            icon: Briefcase,
            accent: 'from-blue-500/10 to-indigo-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400'
          },
          {
            id: 'ops-qa',
            title: 'Quality Gatekeeper Deliverable Audit',
            tag: 'Gatekeeper QA',
            description: 'Enforce strict binary compliance: catch bracketed placeholders, verify statutory grounding, and audit privacy sanitization.',
            prompt: 'Execute a rigorous Quality Gatekeeper pass/fail compliance audit. Verify zero-placeholders, zero PII leaks, brand voice enforcement, and factual substantiation before release.',
            icon: ShieldCheck,
            accent: 'from-rose-500/10 to-red-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
          },
          {
            id: 'ops-okr',
            title: 'Quarterly OKR & Sprint Roadmap',
            tag: 'Operational Sprint',
            description: 'Formulate high-velocity 30-day operational roadmap with measurable KPIs, accountability assignees, and risk mitigations.',
            prompt: 'Formulate a 30-day high-velocity operational sprint roadmap with measurable OKRs, accountability owners, resource allocation, and critical path risk contingencies.',
            icon: Target,
            accent: 'from-emerald-500/10 to-teal-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
          },
          {
            id: 'ops-vault',
            title: 'Institutional Memory & SOP Logger',
            tag: 'Sovereign Vault',
            description: 'Log institutional operating procedures, client facts, and verified patterns directly to the Sovereign Markdown Vault.',
            prompt: 'Document verified operational SOPs, case patterns, and strategic guidelines into structured Markdown records for permanent storage in the Sovereign Fabric Vault.',
            icon: Database,
            accent: 'from-purple-500/10 to-violet-500/10 border-purple-500/30 text-purple-600 dark:text-purple-400'
          }
        ];
    }
  };

  const cards = getCards();

  const recent = (recentSessions || [])
    .filter((s) => s.id !== activeSessionId && (s.messages || []).some((m) => m.role === 'user'))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 4);

  const relativeTime = (ts: number): string => {
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="w-full max-w-2xl mx-auto pt-5 pb-3 px-1 space-y-6">
      {/* Header + Primary Interactive Workspace Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            {activeProfile.title}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            What are we working on?
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenCreateWorkspace && (
            <button
              type="button"
              onClick={onOpenCreateWorkspace}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Workspace</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              onSelectWorkflow(
                'Walk me step-by-step through creating my custom agentic workspace. Ask me 3 quick questions: (1) my practice/business type & name, (2) my top 2 repetitive bottlenecks, and (3) my compliance/output rules—then unpack my tailored .md workspace and starter workflows.',
                'Interactive Workspace Walkthrough'
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold sutra-silver-create shimmer-button-energy shadow-xs hover:brightness-105 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Guided Setup in Chat</span>
          </button>
        </div>
      </div>

      {/* Saved Workspaces Quick-Switch Row (when user has created workspaces) */}
      {savedWorkspaces.length > 0 && onSelectSavedWorkspace && (
        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Your Saved Workspaces
          </h3>
          <div className="flex flex-wrap gap-2">
            {savedWorkspaces.map((ws) => {
              const isCurrent = activeProfile.title === ws.profile.title;
              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => onSelectSavedWorkspace(ws)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    isCurrent
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                  }`}
                >
                  <Building2 className="w-3 h-3 opacity-70" />
                  <span>{ws.profile.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Entity Starter Grid (First-Time / Fluid Workspace Entry) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Start or customize by practice type
          </h3>
          {onOpenCreateWorkspace && (
            <button
              type="button"
              onClick={onOpenCreateWorkspace}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Custom Wizard →
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {[
            { label: 'Law Firm / Legal Ops', icon: Scale, prompt: 'Set up an interactive Law Firm / Legal Ops workspace for my firm. Ask my firm name, practice area, and top 2 document bottlenecks, then scaffold our rules and starter workflows.' },
            { label: 'Lien Collections', icon: DollarSign, prompt: 'Set up an interactive Lien Collections & Recovery workspace. Ask our office name, primary billing/EOR workflow, and target recovery metrics, then build our starter audit workflows.' },
            { label: 'Doctor / Solo MD', icon: Stethoscope, prompt: 'Set up an interactive Solo Physician / PTP workspace. Ask my specialty, daily reporting load (PR-2 / UR / chart notes), and HIPAA zero-retention preferences.' },
            { label: 'Medical Clinic', icon: Building2, prompt: 'Set up an interactive Medical Clinic operations workspace. Ask our clinic size, intake/billing bottlenecks, and compliance guardrails.' },
            { label: 'QME / Med-Legal', icon: ClipboardList, prompt: 'Set up an interactive QME / Med-Legal Office workspace. Ask my specialty, average record review packet size, and OMFS ML201–204 billing workflow.' },
            { label: 'Business & Agency', icon: Briefcase, prompt: 'Set up an interactive Business Operations & Agency workspace. Ask my business model, top 3 recurring deliverables, and client onboarding flow.' }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onSelectWorkflow(item.prompt, item.label)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 text-left transition cursor-pointer group"
              >
                <Icon className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 shrink-0" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pick up where you left off */}
      {recent.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Continue where you left off
            </h3>
            {onOpenHistory && (
              <button
                type="button"
                onClick={onOpenHistory}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                View all
              </button>
            )}
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            {recent.map((s) => {
              const msgCount = (s.messages || []).filter((m) => m.role === 'user').length;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onResumeSession?.(s.id)}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MessageSquare className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="text-sm text-slate-800 dark:text-slate-200 truncate">
                      {s.title || 'Untitled session'}
                    </span>
                  </div>
                  <span className="flex items-center gap-1 text-xs text-slate-400 shrink-0">
                    <Clock className="w-3 h-3" />
                    {relativeTime(s.updatedAt)}
                    {msgCount > 0 && <span className="ml-1">· {msgCount} {msgCount === 1 ? 'message' : 'messages'}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Suggestions */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Suggested starts</h3>
          {activeDomainType === 'legal' && onLoadDemoCase && (
            <button
              type="button"
              onClick={onLoadDemoCase}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
            >
              Load sample case
            </button>
          )}
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectWorkflow(card.prompt, card.title)}
                className="group w-full flex items-start gap-3 px-3 py-2.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
              >
                <Icon className="w-4 h-4 mt-0.5 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-200">{card.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{card.description}</div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 mt-1 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
