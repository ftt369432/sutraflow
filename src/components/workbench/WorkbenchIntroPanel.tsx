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
  Zap,
  ArrowRight,
  HardDrive,
  Database,
  Lock
} from 'lucide-react';
import { DomainType, DomainProfile } from '../../services/ai/UniversalDomainOperator';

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
}

export const WorkbenchIntroPanel: React.FC<WorkbenchIntroPanelProps> = ({
  activeDomainType,
  activeProfile,
  onSelectWorkflow,
  onLoadDemoCase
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

  return (
    <div className="w-full max-w-4xl mx-auto py-2 px-1 sm:px-2 space-y-5 animate-in fade-in duration-200">
      {/* 1. Executive Persona Header Banner */}
      <div className="p-4 sm:p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900/80 dark:via-slate-900/50 dark:to-slate-950 shadow-xs">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60">
                Operating Brain
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {activeProfile.practitionerTitle}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {activeProfile.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              {activeProfile.subtitle}
            </p>
          </div>
        </div>

        {/* Governing Standards Tags */}
        {activeProfile.governingStandards && activeProfile.governingStandards.length > 0 && (
          <div className="mt-3.5 pt-3 border-t border-slate-200/60 dark:border-slate-800/60 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] uppercase font-bold text-slate-600 dark:text-slate-400 tracking-wider mr-1">
              Anchors:
            </span>
            {activeProfile.governingStandards.slice(0, 3).map((std, idx) => (
              <span
                key={idx}
                className="inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border border-slate-200/50 dark:border-slate-700/50"
              >
                {std}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 2. Sovereign Hardware & Vault Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="p-2.5 rounded-lg border border-slate-200/70 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <div className="truncate">
            <div className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">Inference Engine</div>
            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">Nebius Nemotron Super</div>
          </div>
        </div>

        <div className="p-2.5 rounded-lg border border-slate-200/70 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 flex items-center gap-2">
          <HardDrive className="w-3.5 h-3.5 text-blue-500 shrink-0" />
          <div className="truncate">
            <div className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">Hardware</div>
            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">RTX 4090 (24GB)</div>
          </div>
        </div>

        <div className="p-2.5 rounded-lg border border-slate-200/70 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 flex items-center gap-2">
          <Database className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <div className="truncate">
            <div className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">Linked Storage</div>
            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">G: Master + E: Travel</div>
          </div>
        </div>

        <div className="p-2.5 rounded-lg border border-slate-200/70 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 text-purple-500 shrink-0" />
          <div className="truncate">
            <div className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">Sovereign Privacy</div>
            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">Zero-PHI Shield Active</div>
          </div>
        </div>
      </div>

      {/* 3. 1-Click Tactical Workflow Launchers */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-500" />
            Tactical Action Starters (Click to Draft)
          </h3>
          {activeDomainType === 'legal' && onLoadDemoCase && (
            <button
              type="button"
              onClick={onLoadDemoCase}
              className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Load Demo Case (ADJ9928174) &rarr;
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectWorkflow(card.prompt, card.title)}
                className={`group text-left p-3.5 rounded-xl border bg-gradient-to-br transition-all duration-150 hover:shadow-md cursor-pointer hover:border-blue-500/50 dark:hover:border-blue-400/50 ${card.accent} bg-white dark:bg-slate-900/80`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-current">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {card.title}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0">
                    {card.tag}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                  {card.description}
                </p>
                <div className="mt-2.5 flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Launch Workflow</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

