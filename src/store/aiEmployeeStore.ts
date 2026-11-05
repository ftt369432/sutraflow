import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AIEmployee, ApprovalItem, HighStakesAction, WorkstreamTask, ExecutiveMissionBriefing } from '../services/agents/employeeTypes';

export const DEFAULT_AI_EMPLOYEES: AIEmployee[] = [
  {
    id: 'chief-of-staff',
    name: 'Chief of Staff',
    title: 'Executive Conductor & Operations Manager',
    role: 'orchestrator',
    department: 'executive',
    avatarIcon: 'Briefcase',
    modelTier: 'frontier_reasoning',
    modelId: 'nvidia/Nemotron-3-Ultra-550b-a55b',
    modelName: 'NVIDIA Nemotron 3 Ultra 550B',
    status: 'active',
    allowedTools: ['decompose_macro_goal', 'assign_department_task', 'compile_executive_brief', 'read_sovereign_vault'],
    requiresApprovalFor: ['contract_sign'],
    systemDirectives: 'Decompose macro objectives into atomic department workstreams. Synthesize reports and never forward raw noise to the CEO. Always require Gatekeeper verification before review.',
    markdownSpecPath: 'SOP/CHIEF_OF_STAFF_SOP.md',
    recentActivityStatus: 'All operations synchronized. Ready for strategic directives.',
    lastActiveTimestamp: 'Just now',
    metrics: { tasksCompleted: 42, passRate: 98, tokensSaved: 124800 }
  },
  {
    id: 'senior-litigator',
    name: 'Senior Litigator',
    title: "Workers' Comp Trial Counsel & Pleading Specialist",
    role: 'worker',
    department: 'legal',
    avatarIcon: 'Scale',
    modelTier: 'frontier_reasoning',
    modelId: 'nvidia/Nemotron-3-Ultra-550b-a55b',
    modelName: 'NVIDIA Nemotron 3 Ultra 550B',
    reportsTo: 'chief-of-staff',
    status: 'idle',
    allowedTools: ['lookup_labor_code', 'crosswalk_8ccr_rule', 'lookup_med_legal_case', 'compile_pleading_docx', 'view_file'],
    requiresApprovalFor: ['court_filing'],
    systemDirectives: 'Relentlessly prosecute claims and statutory compliance. Quote California Labor Code and 8 CCR verbatim. Compile 28-line legal pleadings with zero placeholders.',
    markdownSpecPath: 'SOP/LEGAL_COUNSEL_SOP.md',
    recentActivityStatus: 'Pleading papers compiled and conformed.',
    lastActiveTimestamp: '9:58 AM',
    metrics: { tasksCompleted: 87, passRate: 99, tokensSaved: 210000 }
  },
  {
    id: 'finance-auditor',
    name: 'Finance & Billing Manager',
    title: 'Medical-Legal Billing, LC § 4622 & Penalty Auditor',
    role: 'worker',
    department: 'finance',
    avatarIcon: 'DollarSign',
    modelTier: 'deterministic_math',
    modelId: 'nvidia/Nemotron-3_5-Lightning',
    modelName: 'NVIDIA Nemotron 3.5 Lightning (Deterministic Engine)',
    reportsTo: 'chief-of-staff',
    status: 'idle',
    allowedTools: ['run_command', 'audit_billing_ledger', 'calculate_statutory_interest', 'compute_penalty_exposure'],
    requiresApprovalFor: ['financial_transfer'],
    systemDirectives: 'Audit medical-legal billing under LC § 4622. Calculate mandatory 10% penalties and 7% annual statutory interest deterministically using verified math engines.',
    markdownSpecPath: 'SOP/FINANCE_SENTINEL_SOP.md',
    recentActivityStatus: 'Ledgers audited. Zero math discrepancy found.',
    lastActiveTimestamp: '9:56 AM',
    metrics: { tasksCompleted: 53, passRate: 100, tokensSaved: 95400 }
  },
  {
    id: 'inbox-intake',
    name: 'Inbox & Intake Manager',
    title: 'Communications Triage, EAMS Notice & Calendar Holds',
    role: 'worker',
    department: 'custom',
    avatarIcon: 'Mail',
    modelTier: 'fast_verifier',
    modelId: 'nvidia/Nemotron-3_5-Lightning',
    modelName: 'NVIDIA Nemotron 3.5 Lightning',
    reportsTo: 'chief-of-staff',
    status: 'active',
    allowedTools: ['view_file', 'search_web', 'audit_calendar', 'stage_communication'],
    requiresApprovalFor: ['external_email', 'calendar_booking'],
    systemDirectives: 'Triage incoming communications, summarize adjuster and court notifications, park drafts for review, and hold dates without sending unverified emails.',
    markdownSpecPath: 'SOP/INBOX_INTAKE_SOP.md',
    recentActivityStatus: 'Inbox cleared. 5 drafts parked for your review.',
    lastActiveTimestamp: '9:55 AM',
    metrics: { tasksCompleted: 58, passRate: 99, tokensSaved: 142000 }
  },
  {
    id: 'cro-growth',
    name: 'Growth & Outbound Lead',
    title: 'Client Development & Lien Recovery Specialist',
    role: 'worker',
    department: 'revenue',
    avatarIcon: 'TrendingUp',
    modelTier: 'creative_precision',
    modelId: 'nvidia/Nemotron-3_5-Lightning',
    modelName: 'NVIDIA Nemotron 3.5 Lightning',
    reportsTo: 'chief-of-staff',
    status: 'idle',
    allowedTools: ['search_web', 'prospect_contacts', 'draft_outreach_email', 'schedule_followup'],
    requiresApprovalFor: ['external_email', 'calendar_booking'],
    systemDirectives: 'Proactively generate practice revenue, discover high-value prospects, track connection follow-ups, and stage tailored outreach messaging for 1-click human approval.',
    markdownSpecPath: 'SOP/REVENUE_HUNTER_SOP.md',
    recentActivityStatus: 'Outbound pipeline staged for authorization.',
    lastActiveTimestamp: '9:50 AM',
    metrics: { tasksCompleted: 29, passRate: 96, tokensSaved: 68500 }
  },
  {
    id: 'gatekeeper-qa',
    name: 'Quality Gatekeeper',
    title: 'Compliance Auditor & Zero-Placeholder Enforcer',
    role: 'verifier',
    department: 'quality',
    avatarIcon: 'ShieldCheck',
    modelTier: 'fast_verifier',
    modelId: 'nvidia/Nemotron-3_5-Lightning',
    modelName: 'NVIDIA Nemotron 3.5 Lightning (Fast QA)',
    reportsTo: 'chief-of-staff',
    status: 'active',
    allowedTools: ['audit_deliverable', 'reject_defective', 'certify_deliverable', 'verify_pii_firewall'],
    requiresApprovalFor: [],
    systemDirectives: 'Perform strict binary pass/fail verification. Catch bracketed placeholders, unredacted PII, unauthorized commercial tools, and ungrounded assertions before deliverables reach executive review.',
    markdownSpecPath: 'SOP/QUALITY_GATEKEEPER_SOP.md',
    recentActivityStatus: '100% verified. Zero placeholders passed.',
    lastActiveTimestamp: '9:48 AM',
    metrics: { tasksCompleted: 118, passRate: 94, tokensSaved: 284000 }
  },
  {
    id: 'institutional-scribe',
    name: 'Memory & Vault Scribe',
    title: 'SOP Bookshelf & Nightly Memory Consolidator',
    role: 'scribe',
    department: 'memory',
    avatarIcon: 'Database',
    modelTier: 'fast_verifier',
    modelId: 'nvidia/Nemotron-3_5-Lightning',
    modelName: 'NVIDIA Nemotron 3.5 Lightning',
    reportsTo: 'chief-of-staff',
    status: 'idle',
    allowedTools: ['write_sovereign_vault', 'update_client_fact_manifest', 'log_sop', 'catalog_precedent'],
    requiresApprovalFor: [],
    systemDirectives: 'Guarantee institutional learning. Log verified patterns, client facts, and operational playbooks directly into the local Sovereign Fabric Vault as Markdown records.',
    markdownSpecPath: 'SOP/VAULT_SCRIBE_SOP.md',
    learnedPlaybookPath: 'SOP/LEARNED_RULES.md',
    recentActivityStatus: 'Memory updated. Precedents indexed.',
    lastActiveTimestamp: '9:45 AM',
    metrics: { tasksCompleted: 64, passRate: 100, tokensSaved: 153000 }
  }
];

export const NAMING_PRESETS = {
  corporate: {
    'chief-of-staff': 'Chief of Staff',
    'senior-litigator': 'Senior Litigator',
    'finance-auditor': 'Finance & Billing Manager',
    'inbox-intake': 'Inbox & Intake Manager',
    'cro-growth': 'Growth & Outbound Lead',
    'gatekeeper-qa': 'Quality Gatekeeper',
    'institutional-scribe': 'Memory & Vault Scribe'
  },
  law_firm: {
    'chief-of-staff': 'Managing Partner',
    'senior-litigator': 'Senior Trial Counsel',
    'finance-auditor': 'Billing & Liens Partner',
    'inbox-intake': 'Calendar & Intake Clerk',
    'cro-growth': 'Client Relations Director',
    'gatekeeper-qa': 'Ethics & Compliance Officer',
    'institutional-scribe': 'Head Law Librarian'
  },
  mythos: {
    'chief-of-staff': 'Aether (Executive Conductor)',
    'senior-litigator': 'Astra (Legal Architect)',
    'finance-auditor': 'Ledger Sentinel (Finance)',
    'inbox-intake': 'Hermes (Communications Envoy)',
    'cro-growth': 'Solon (Revenue Hunter)',
    'gatekeeper-qa': 'Kether (Rule Enforcer)',
    'institutional-scribe': 'Akasha (Vault Scribe)'
  }
};

interface AIEmployeeState {
  employees: AIEmployee[];
  activeBriefing: ExecutiveMissionBriefing | null;
  approvalQueue: ApprovalItem[];
  selectedEmployeeId: string | null;

  // Employee Management Actions
  updateEmployee: (id: string, updates: Partial<AIEmployee>) => void;
  renameEmployee: (id: string, newName: string) => void;
  updateEmployeeActivity: (id: string, status: string, timestamp?: string) => void;
  applyNamingPreset: (preset: 'corporate' | 'law_firm' | 'mythos') => void;
  addEmployee: (employee: Omit<AIEmployee, 'metrics'>) => void;
  deleteEmployee: (id: string) => void;
  resetToDefaults: () => void;
  setSelectedEmployeeId: (id: string | null) => void;

  // Mission & Workstream Actions
  setActiveBriefing: (briefing: ExecutiveMissionBriefing | null) => void;
  updateWorkstreamStatus: (taskId: string, status: WorkstreamTask['status'], draftContent?: string) => void;

  // 1-Click Human Approval Actions
  stageApprovalItem: (item: Omit<ApprovalItem, 'id' | 'stagedAt' | 'status'>) => void;
  authorizeApprovalItem: (id: string) => void;
  rejectApprovalItem: (id: string) => void;
}

export const useAIEmployeeStore = create<AIEmployeeState>()(
  persist(
    (set) => ({
      employees: DEFAULT_AI_EMPLOYEES,
      activeBriefing: null,
      approvalQueue: [
        {
          id: 'approval_init_1',
          taskId: 'task_cro_demo',
          employeeId: 'cro-growth',
          employeeName: 'Revenue Hunter',
          actionType: 'external_email',
          title: 'Direct Outreach to Third-Party Administrator Claims Director',
          recipientOrTarget: 'claims-director@gallagherbassett.example.com',
          previewContent: 'Subject: Formal Meet-and-Confer: Outstanding LC § 4622 Penalties on ADJ Claims\n\nDear Claims Director,\n\nOur audit reflects $14,850.00 in delinquent medical-legal billing past the 60-day statutory window. We request immediate tender to avoid formal penalty and attorney fee petitions under Labor Code § 4622(a)(1).',
          stagedAt: new Date().toISOString(),
          status: 'pending'
        }
      ],
      selectedEmployeeId: 'chief-of-staff',

      updateEmployee: (id, updates) =>
        set((state) => ({
          employees: state.employees.map((emp) =>
            emp.id === id ? { ...emp, ...updates } : emp
          )
        })),

      renameEmployee: (id, newName) =>
        set((state) => ({
          employees: state.employees.map((emp) =>
            emp.id === id ? { ...emp, name: newName.trim() } : emp
          )
        })),

      updateEmployeeActivity: (id, status, timestamp) =>
        set((state) => ({
          employees: state.employees.map((emp) =>
            emp.id === id
              ? {
                  ...emp,
                  recentActivityStatus: status,
                  lastActiveTimestamp: timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }
              : emp
          )
        })),

      applyNamingPreset: (preset) =>
        set((state) => {
          const map = NAMING_PRESETS[preset];
          if (!map) return state;
          return {
            employees: state.employees.map((emp) => {
              const newName = (map as Record<string, string>)[emp.id];
              return newName ? { ...emp, name: newName } : emp;
            })
          };
        }),

      addEmployee: (employee) =>
        set((state) => ({
          employees: [
            ...state.employees,
            {
              ...employee,
              metrics: { tasksCompleted: 0, passRate: 100, tokensSaved: 0 }
            }
          ]
        })),

      deleteEmployee: (id) =>
        set((state) => ({
          employees: state.employees.filter((emp) => emp.id !== id)
        })),

      resetToDefaults: () =>
        set({ employees: DEFAULT_AI_EMPLOYEES }),

      setSelectedEmployeeId: (id) =>
        set({ selectedEmployeeId: id }),

      setActiveBriefing: (briefing) =>
        set({ activeBriefing: briefing }),

      updateWorkstreamStatus: (taskId, status, draftContent) =>
        set((state) => {
          if (!state.activeBriefing) return state;
          const updatedWorkstreams = state.activeBriefing.workstreams.map((task) =>
            task.id === taskId
              ? { ...task, status, ...(draftContent ? { draftContent } : {}) }
              : task
          );
          return {
            activeBriefing: {
              ...state.activeBriefing,
              workstreams: updatedWorkstreams,
              allWorkstreamsCertified: updatedWorkstreams.every((t) => t.status === 'verified' || t.status === 'approved')
            }
          };
        }),

      stageApprovalItem: (item) =>
        set((state) => ({
          approvalQueue: [
            {
              ...item,
              id: `approval_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
              stagedAt: new Date().toISOString(),
              status: 'pending'
            },
            ...state.approvalQueue
          ]
        })),

      authorizeApprovalItem: (id) =>
        set((state) => ({
          approvalQueue: state.approvalQueue.map((item) =>
            item.id === id ? { ...item, status: 'authorized' } : item
          )
        })),

      rejectApprovalItem: (id) =>
        set((state) => ({
          approvalQueue: state.approvalQueue.map((item) =>
            item.id === id ? { ...item, status: 'rejected' } : item
          )
        }))
    }),
    {
      name: 'sutraflow_ai_employees_vault',
      partialize: (state) => ({
        employees: state.employees,
        approvalQueue: state.approvalQueue
      })
    }
  )
);
