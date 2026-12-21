import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  ChevronLeft,
  Plus,
  Settings,
  X,
  Pin,
  PinOff,
  FileText,
  Search,
  Scale,
  Calculator,
  BookOpen,
  ShieldCheck,
  Check,
  Sparkles,
  Cpu,
  Stethoscope,
  DollarSign,
  Briefcase,
  Code2,
  Layers,
  Zap,
  Play,
  Loader2,
  Mail,
  Pencil,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';
import { getAllWorkflows } from '../workbench/workflowData';
import { renderWorkflowIcon } from '../workbench/DynamicWorkflowCarousel';
import { useReviewQueueStore } from '../../store/reviewQueueStore';
import { useRoutineStore, type AutonomousRoutine } from '../../store/routineStore';
import { useActiveContextStore } from '../../store/activeContextStore';
import { RoutineEditorModal } from '../hq/RoutineEditorModal';
import { runQuickRoutine } from '../../services/routines/quickRoutineRunner';
import rocketIcon from '../../assets/icons/3d/rocket.png';
import booksIcon from '../../assets/icons/3d/books.png';
import brainIcon from '../../assets/icons/3d/brain.png';
import bullseyeIcon from '../../assets/icons/3d/bullseye.png';
import memoIcon from '../../assets/icons/3d/memo.png';
import magnifierIcon from '../../assets/icons/3d/magnifier.png';

interface RightToolbarProps {
  className?: string;
}

type DockDomain = 'workspace' | 'legal' | 'medical' | 'lien' | 'business' | 'coding';

const PRACTICE_PACKS: Array<{ id: Exclude<DockDomain, 'workspace'>; label: string; header: string }> = [
  { id: 'legal', label: 'Legal / WCAB', header: 'Legal & WCAB Engines' },
  { id: 'medical', label: 'Medical / QME', header: 'Clinical & QME Engines' },
  { id: 'lien', label: 'Lien Recovery', header: 'Lien & Billing Engines' },
  { id: 'business', label: 'Business Ops', header: 'Operations & Growth' },
  { id: 'coding', label: 'Engineering', header: 'Engineering & DevOps' },
];

interface DockTool {
  id: string;
  title: string;
  subtitle: string;
  domain: DockDomain;
  icon3d?: string;
  icon?: React.ReactNode;
  accentBg: string;
  accentBorder: string;
  action: (e?: React.MouseEvent) => void;
  isCustomWorkflow?: boolean;
}

const PINNED_STORAGE_KEY = 'sutra_pinned_dock_workflows';
const DOMAIN_STORAGE_KEY = 'sutra_dock_domain';

export function RightToolbar({ className }: RightToolbarProps) {
  const navigate = useNavigate();

  const [isCollapsed, setIsCollapsed] = useState(true);
  const reviewItems = useReviewQueueStore((s) => s.items);
  const runningReviewCount = reviewItems.filter((i) => i.status === 'running').length;
  const readyReviewCount = reviewItems.filter((i) => i.status === 'ready_for_review').length;

  const [domain, setDomain] = useState<DockDomain>(() => {
    try {
      const saved = localStorage.getItem(DOMAIN_STORAGE_KEY) as DockDomain | null;
      if (saved && ['workspace', 'legal', 'medical', 'lien', 'business', 'coding'].includes(saved)) {
        return saved;
      }
      return 'workspace';
    } catch {
      return 'workspace';
    }
  });
  const [lastPracticePack, setLastPracticePack] = useState<Exclude<DockDomain, 'workspace'>>(() => {
    try {
      const saved = localStorage.getItem(DOMAIN_STORAGE_KEY) as DockDomain | null;
      if (saved && saved !== 'workspace' && ['legal', 'medical', 'lien', 'business', 'coding'].includes(saved)) {
        return saved as Exclude<DockDomain, 'workspace'>;
      }
    } catch {}
    return 'legal';
  });
  const [showWorkflowPicker, setShowWorkflowPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [activeDockView, setActiveDockView] = useState<'tools' | 'routines'>('tools');
  const [showRoutineModal, setShowRoutineModal] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<AutonomousRoutine | null>(null);
  const [runningRoutineIds, setRunningRoutineIds] = useState<Record<string, string>>({});

  const routines = useRoutineStore((s) => s.routines);
  const activeContext = useActiveContextStore();

  const handleRunRoutine = useCallback(
    async (routine: AutonomousRoutine) => {
      if (runningRoutineIds[routine.id]) return;
      setRunningRoutineIds((prev) => ({ ...prev, [routine.id]: 'Starting routine…' }));
      try {
        const result = await runQuickRoutine(routine, useActiveContextStore.getState(), (stepLabel) => {
          setRunningRoutineIds((prev) => ({ ...prev, [routine.id]: stepLabel }));
        });
        toast.success(`"${routine.title}" ready for review`, {
          description: result.summary,
          action: {
            label: 'Review on Dashboard',
            onClick: () => navigate('/dashboard'),
          },
          duration: 7000,
        });
      } catch (err: any) {
        toast.error(`Routine failed: ${err?.message || 'Unknown error'}`);
      } finally {
        setRunningRoutineIds((prev) => {
          const next = { ...prev };
          delete next[routine.id];
          return next;
        });
      }
    },
    [navigate, runningRoutineIds]
  );

  const [pinnedWorkflowIds, setPinnedWorkflowIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(PINNED_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  const switchDomain = (next: DockDomain) => {
    setDomain(next);
    if (next !== 'workspace') {
      setLastPracticePack(next);
    }
    try {
      localStorage.setItem(DOMAIN_STORAGE_KEY, next);
    } catch {}
  };

  // Keep right-rail dock synced when Domain Pack switches in Gearbox / AIProviderSwitcher
  useEffect(() => {
    const syncWithPack = (e: Event) => {
      const packId = (e as CustomEvent<{ packId?: string }>)?.detail?.packId;
      if (packId === 'legal-sovereign') switchDomain('legal');
      else if (packId === 'business-agentification' || packId === 'universal-core') switchDomain('workspace');
    };
    window.addEventListener('sutraflow:domain-pack-changed', syncWithPack);
    return () => window.removeEventListener('sutraflow:domain-pack-changed', syncWithPack);
  }, []);

  const togglePinWorkflow = useCallback((id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setPinnedWorkflowIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const triggerWorkbenchWorkflow = useCallback(
    (promptText: string, e?: React.MouseEvent) => {
      navigate('/workbench');
      const autoSubmit = Boolean(e?.shiftKey);
      setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent('sutraflow:set-prompt', {
            detail: { prompt: promptText, autoSubmit },
          })
        );
      }, 150);
    },
    [navigate]
  );

  const allWorkflows = useMemo(() => getAllWorkflows(), []);

  const builtInTools: DockTool[] = useMemo(
    () => [
      // Workspace / General Builder Tools
      {
        id: 'dock-parallel',
        title: 'Parallel Agents',
        subtitle: 'Agent HQ · Multi-project',
        domain: 'workspace',
        icon3d: rocketIcon,
        accentBg: 'from-blue-50 to-indigo-50/70 dark:from-blue-500/20 dark:to-indigo-500/10',
        accentBorder: 'border-blue-200/70 dark:border-blue-400/25',
        action: () => navigate('/hq'),
      },
      {
        id: 'dock-skill-forge',
        title: 'Skill & Playbook Forge',
        subtitle: 'Guided SKILL.md builder',
        domain: 'workspace',
        icon3d: booksIcon,
        accentBg: 'from-violet-50 to-purple-50/70 dark:from-violet-500/20 dark:to-purple-500/10',
        accentBorder: 'border-violet-200/70 dark:border-violet-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Walk me step-by-step through creating a new reusable Skill or Playbook. Ask 3 short questions, then save it into .agents/skills/ or 03_PLAYBOOKS/.',
            e
          ),
      },
      {
        id: 'dock-vault',
        title: 'Brain Vault & Drives',
        subtitle: 'Files, manifests & memory',
        domain: 'workspace',
        icon3d: brainIcon,
        accentBg: 'from-emerald-50 to-teal-50/70 dark:from-emerald-500/20 dark:to-teal-500/10',
        accentBorder: 'border-emerald-200/70 dark:border-emerald-400/25',
        action: () => navigate('/geniedrive'),
      },
      {
        id: 'dock-plan',
        title: 'Plan & Milestones',
        subtitle: 'Structured PLAN.md tracker',
        domain: 'workspace',
        icon3d: bullseyeIcon,
        accentBg: 'from-amber-50 to-orange-50/70 dark:from-amber-500/20 dark:to-orange-500/10',
        accentBorder: 'border-amber-200/70 dark:border-amber-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Draft or update AI_GENERATED_DOCS/PLAN.md with numbered phases, - [ ] checkboxes, and bottleneck checks.',
            e
          ),
      },
      {
        id: 'dock-web-mcp',
        title: 'Web & MCP Search',
        subtitle: 'DuckDuckGo · Perplexity · Fetch',
        domain: 'workspace',
        icon3d: magnifierIcon,
        accentBg: 'from-sky-50 to-blue-50/70 dark:from-sky-500/20 dark:to-blue-500/10',
        accentBorder: 'border-sky-200/70 dark:border-sky-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Use web search and workspace inspection tools to research my question with verified citations and concrete options.',
            e
          ),
      },
      {
        id: 'dock-mcp-hub',
        title: 'MCP Server Hub',
        subtitle: '29 Unified Local Tools',
        domain: 'workspace',
        icon3d: memoIcon,
        accentBg: 'from-slate-100 to-blue-50/60 dark:from-slate-700/40 dark:to-blue-500/10',
        accentBorder: 'border-slate-200/80 dark:border-white/15',
        action: () => navigate('/mcp'),
      },

      // Legal / WCAB Specialty Tools
      {
        id: 'lc-4622',
        title: 'LC § 4622 Penalty Calc',
        subtitle: '10% Penalty + 7% Interest',
        domain: 'legal',
        icon: <Scale className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
        accentBg: 'from-amber-50 to-orange-50/60 dark:from-amber-500/20 dark:to-orange-500/10',
        accentBorder: 'border-amber-200/70 dark:border-amber-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Execute California Labor Code § 4622 audit: verify 60-day deadline, calculate 10% statutory penalty, and calculate 7% annual interest on delayed medical-legal reimbursement under 8 CCR § 10786.',
            e
          ),
      },
      {
        id: 'pdrs-cvc',
        title: 'PDRS CVC Rating Calc',
        subtitle: 'Combined Values Arithmetic',
        domain: 'legal',
        icon: <Calculator className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
        accentBg: 'from-sky-50 to-blue-50/60 dark:from-sky-500/20 dark:to-blue-500/10',
        accentBorder: 'border-sky-200/70 dark:border-sky-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Calculate California permanent disability rating using the 2005 PDRS Combined Values Chart (CVC) formula.',
            e
          ),
      },
      {
        id: 'pleading-28',
        title: '28-Line Pleading Engine',
        subtitle: 'California Court Standard',
        domain: 'legal',
        icon: <FileText className="w-4 h-4 text-violet-600 dark:text-violet-400" />,
        accentBg: 'from-violet-50 to-purple-50/60 dark:from-violet-500/20 dark:to-purple-500/10',
        accentBorder: 'border-violet-200/70 dark:border-violet-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Format the active case analysis and draft into strict California 28-line numbered pleading legal paper format.',
            e
          ),
      },
      {
        id: 'ccr-crosswalk',
        title: '8 CCR Rule Crosswalk',
        subtitle: 'Regulatory Practice Hammers',
        domain: 'legal',
        icon: <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
        accentBg: 'from-emerald-50 to-teal-50/60 dark:from-emerald-500/20 dark:to-teal-500/10',
        accentBorder: 'border-emerald-200/70 dark:border-emerald-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Crosswalk 8 CCR legacy regulations to active 2026 rules (e.g. 8 CCR § 10451.1 -> § 10786) and verify procedural default waivers.',
            e
          ),
      },
      {
        id: 'zero-phi',
        title: 'Zero-PHI Egress Shield',
        subtitle: '100% Local De-identification',
        domain: 'legal',
        icon: <ShieldCheck className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
        accentBg: 'from-rose-50 to-pink-50/60 dark:from-rose-500/20 dark:to-pink-500/10',
        accentBorder: 'border-rose-200/70 dark:border-rose-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Run Zero-PHI audit to ensure all claimant direct identifiers are scrubbed and de-identified under Cal Bar CMIA rules.',
            e
          ),
      },

      // Medical / QME / Clinic Pack
      {
        id: 'med-omfs',
        title: 'OMFS ML201–204 Calc',
        subtitle: '8 CCR § 9795 Fee Schedule',
        domain: 'medical',
        icon: <Calculator className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
        accentBg: 'from-emerald-50 to-teal-50/60 dark:from-emerald-500/20 dark:to-teal-500/10',
        accentBorder: 'border-emerald-200/70 dark:border-emerald-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Audit medical-legal billing under 8 CCR § 9795 (OMFS ML201–ML204): verify page count thresholds, modifiers, and compliant reimbursement totals.',
            e
          ),
      },
      {
        id: 'med-qme-matrix',
        title: 'QME Record Review Matrix',
        subtitle: 'Chronology, WPI & Apportionment',
        domain: 'medical',
        icon: <Stethoscope className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
        accentBg: 'from-sky-50 to-blue-50/60 dark:from-sky-500/20 dark:to-blue-500/10',
        accentBorder: 'border-sky-200/70 dark:border-sky-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Synthesize attached medical records into a structured QME/PQME Record Review with chronological index, AMA Guides 5th Ed WPI anchors, and Escobedo apportionment factors.',
            e
          ),
      },
      {
        id: 'med-ur-rebuttal',
        title: 'UR / IMR MTUS Rebuttal',
        subtitle: 'Medical Necessity Appeal',
        domain: 'medical',
        icon: <ShieldCheck className="w-4 h-4 text-violet-600 dark:text-violet-400" />,
        accentBg: 'from-violet-50 to-purple-50/60 dark:from-violet-500/20 dark:to-purple-500/10',
        accentBorder: 'border-violet-200/70 dark:border-violet-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Draft a formal MTUS/ACOEM clinical rebuttal to the Utilization Review denial citing objective exam findings and failed conservative care.',
            e
          ),
      },
      {
        id: 'med-hipaa-shield',
        title: 'HIPAA Zero-PHI Shield',
        subtitle: 'Local De-identification Audit',
        domain: 'medical',
        icon: <ShieldCheck className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
        accentBg: 'from-rose-50 to-pink-50/60 dark:from-rose-500/20 dark:to-pink-500/10',
        accentBorder: 'border-rose-200/70 dark:border-rose-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Audit this document for HIPAA Safe Harbor 18 identifiers and scrub all patient PHI prior to external export.',
            e
          ),
      },

      // Lien Recovery Pack
      {
        id: 'lien-eor-audit',
        title: 'EOR Underpayment Auditor',
        subtitle: 'Detect Unlawful Reductions',
        domain: 'lien',
        icon: <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
        accentBg: 'from-emerald-50 to-teal-50/60 dark:from-emerald-500/20 dark:to-teal-500/10',
        accentBorder: 'border-emerald-200/70 dark:border-emerald-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Audit the attached EORs and billing ledger for unlawful carrier reductions, calculate 10% penalties and 7% interest under LC § 4622 / § 4603.2, and draft a settlement demand.',
            e
          ),
      },
      {
        id: 'lien-conference',
        title: 'Lien Conference Packet',
        subtitle: 'Exhibit Index & Settlement Memo',
        domain: 'lien',
        icon: <Scale className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
        accentBg: 'from-amber-50 to-orange-50/60 dark:from-amber-500/20 dark:to-orange-500/10',
        accentBorder: 'border-amber-200/70 dark:border-amber-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Compile a WCAB Lien Conference Statement, Exhibit Index, and carrier objection waiver analysis from the attached records.',
            e
          ),
      },
      {
        id: 'lien-omfs-check',
        title: 'OMFS Fee Reconciliation',
        subtitle: 'CPT / ML Code Compliance',
        domain: 'lien',
        icon: <Calculator className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
        accentBg: 'from-sky-50 to-blue-50/60 dark:from-sky-500/20 dark:to-blue-500/10',
        accentBorder: 'border-sky-200/70 dark:border-sky-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Reconcile billed CPT and ML201–204 codes against California OMFS fee schedules and highlight recoverable balances.',
            e
          ),
      },

      // Business Operations Pack
      {
        id: 'biz-workflow-audit',
        title: 'Workflow Bottleneck Audit',
        subtitle: 'Identify High-ROI Automations',
        domain: 'business',
        icon: <Briefcase className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />,
        accentBg: 'from-indigo-50 to-blue-50/60 dark:from-indigo-500/20 dark:to-blue-500/10',
        accentBorder: 'border-indigo-200/70 dark:border-indigo-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Analyze our operational bottlenecks and propose the top 3 high-ROI reusable workflows to automate first, with inputs, review gates, and outputs.',
            e
          ),
      },
      {
        id: 'biz-tax-opt',
        title: 'Entity Tax & Margin Model',
        subtitle: 'S-Corp / LLC & Unit Economics',
        domain: 'business',
        icon: <Calculator className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
        accentBg: 'from-emerald-50 to-teal-50/60 dark:from-emerald-500/20 dark:to-teal-500/10',
        accentBorder: 'border-emerald-200/70 dark:border-emerald-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Build an Entity Tax & Unit Economics breakdown analyzing margins, CAC/LTV, and pass-through tax optimization.',
            e
          ),
      },
      {
        id: 'biz-html-dash',
        title: 'Interactive KPI Dashboard',
        subtitle: 'Single-File HTML Tracker',
        domain: 'business',
        icon: <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
        accentBg: 'from-amber-50 to-orange-50/60 dark:from-amber-500/20 dark:to-orange-500/10',
        accentBorder: 'border-amber-200/70 dark:border-amber-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Generate an interactive, zero-dependency, single-file HTML KPI dashboard for this workspace with filters, cards, and localStorage persistence.',
            e
          ),
      },

      // Engineering Pack
      {
        id: 'eng-rfc',
        title: 'System Architecture RFC',
        subtitle: 'Diagrams, Contracts & Tradeoffs',
        domain: 'coding',
        icon: <Code2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
        accentBg: 'from-sky-50 to-blue-50/60 dark:from-sky-500/20 dark:to-blue-500/10',
        accentBorder: 'border-sky-200/70 dark:border-sky-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Draft a production System Architecture RFC covering component boundaries, typed API contracts, failure modes, and rollout steps.',
            e
          ),
      },
      {
        id: 'eng-owasp',
        title: 'OWASP Security Audit',
        subtitle: 'Auth, Injection & Secret Check',
        domain: 'coding',
        icon: <ShieldCheck className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
        accentBg: 'from-rose-50 to-pink-50/60 dark:from-rose-500/20 dark:to-pink-500/10',
        accentBorder: 'border-rose-200/70 dark:border-rose-400/25',
        action: (e) =>
          triggerWorkbenchWorkflow(
            'Run a strict OWASP Top 10 security audit on the attached code and return concrete remediated patches.',
            e
          ),
      },
    ],
    [navigate, triggerWorkbenchWorkflow]
  );

  const pinnedCustomTools: DockTool[] = useMemo(() => {
    return allWorkflows
      .filter((w) => pinnedWorkflowIds.includes(w.id))
      .map((w) => ({
        id: w.id,
        title: w.title,
        subtitle: w.category ? `${w.category} workflow` : 'Pinned workflow',
        domain,
        icon: renderWorkflowIcon(w.icon, 'w-4 h-4 text-blue-600 dark:text-blue-400'),
        accentBg: 'from-blue-50 to-slate-50 dark:from-blue-500/15 dark:to-slate-800/40',
        accentBorder: 'border-blue-200/70 dark:border-blue-400/25',
        action: (e) => triggerWorkbenchWorkflow(w.prompt, e),
        isCustomWorkflow: true,
      }));
  }, [allWorkflows, pinnedWorkflowIds, domain, triggerWorkbenchWorkflow]);

  const activeTools = useMemo(
    () => [...builtInTools.filter((t) => t.domain === domain), ...pinnedCustomTools],
    [builtInTools, domain, pinnedCustomTools]
  );

  const filteredPickerWorkflows = useMemo(() => {
    if (!pickerSearch.trim()) return allWorkflows;
    const s = pickerSearch.toLowerCase();
    return allWorkflows.filter(
      (w) =>
        w.title.toLowerCase().includes(s) ||
        w.description.toLowerCase().includes(s) ||
        (w.category && w.category.toLowerCase().includes(s))
    );
  }, [allWorkflows, pickerSearch]);

  return (
    <aside
      className={cn(
        'h-full flex flex-col bg-white/85 dark:bg-[#0d1018]/90 backdrop-blur-xl border-l border-slate-200/70 dark:border-white/[0.06]',
        'transition-all duration-200 ease-out shrink-0 overflow-hidden',
        isCollapsed ? 'w-14' : 'w-72',
        className
      )}
    >
      {/* Top Bar */}
      <div className="h-12 px-2.5 flex items-center justify-between border-b border-slate-200/60 dark:border-white/[0.06] shrink-0">
        {!isCollapsed && (
          <div className="flex items-center gap-1.5 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="text-[11px] font-extrabold tracking-wider text-slate-700 dark:text-slate-200 uppercase truncate">
              Tools & MCP Dock
            </span>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={cn(
            'h-8 w-8 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]',
            isCollapsed && 'mx-auto'
          )}
          title={isCollapsed ? 'Expand Tools & MCP Dock' : 'Collapse Dock'}
        >
          {isCollapsed ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </Button>
      </div>

      {/* Domain Switcher (Expanded) */}
      {!isCollapsed && (
        <div className="px-3 pt-3 pb-1 shrink-0 space-y-2">
          <div className="grid grid-cols-3 p-0.5 rounded-xl bg-slate-100/90 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.06] text-[11px] font-bold">
            <button
              type="button"
              onClick={() => {
                setActiveDockView('tools');
                switchDomain('workspace');
              }}
              className={cn(
                'py-1.5 rounded-lg transition-all cursor-pointer',
                activeDockView === 'tools' && domain === 'workspace'
                  ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              Workspace
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveDockView('tools');
                switchDomain(lastPracticePack);
              }}
              className={cn(
                'py-1.5 rounded-lg transition-all cursor-pointer',
                activeDockView === 'tools' && domain !== 'workspace'
                  ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              Practice
            </button>
            <button
              type="button"
              onClick={() => setActiveDockView('routines')}
              className={cn(
                'py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center justify-center gap-1',
                activeDockView === 'routines'
                  ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <Zap className="w-3 h-3" />
              Routines
            </button>
          </div>

          {activeDockView === 'tools' && domain !== 'workspace' && (
            <select
              value={domain}
              onChange={(e) => switchDomain(e.target.value as DockDomain)}
              className="w-full px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 outline-none focus:border-blue-500 cursor-pointer"
              title="Switch Practice Pack"
            >
              {PRACTICE_PACKS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          )}

          {/* Compact Live Review Queue Pill (Peripheral Awareness Across Every Page) */}
          {(runningReviewCount > 0 || readyReviewCount > 0) && (
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/25 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 transition cursor-pointer"
              title="Jump to Dashboard Deliverables Review Deck"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {runningReviewCount > 0 ? `${runningReviewCount} Running` : ''}
                  {runningReviewCount > 0 && readyReviewCount > 0 ? ' · ' : ''}
                  {readyReviewCount > 0 ? `${readyReviewCount} Ready` : ''}
                </span>
              </span>
              <span className="text-[10px] font-bold underline shrink-0">Review</span>
            </button>
          )}
        </div>
      )}

      {/* Dock Tools List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-2.5 space-y-2">
        {isCollapsed && (
          <button
            type="button"
            onClick={() => {
              setIsCollapsed(false);
              setActiveDockView('routines');
            }}
            title={
              activeContext.source === 'email'
                ? `Quick Routines (${activeContext.summary})`
                : 'Quick Routines — Create & Run from anywhere'
            }
            className={cn(
              'relative w-9 h-9 mx-auto rounded-xl border flex items-center justify-center hover:scale-105 transition cursor-pointer',
              activeContext.source === 'email'
                ? 'bg-indigo-600/15 border-indigo-500/40 text-indigo-600 dark:text-indigo-300'
                : 'bg-slate-100/80 dark:bg-white/[0.05] border-slate-200/70 dark:border-white/10 text-indigo-600 dark:text-indigo-400'
            )}
          >
            <Zap className="w-4 h-4" />
            {activeContext.source === 'email' && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-indigo-600 ring-2 ring-white dark:ring-[#0d1018]" />
            )}
          </button>
        )}

        {isCollapsed && (runningReviewCount > 0 || readyReviewCount > 0) && (
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            title={`Review Queue: ${runningReviewCount} running · ${readyReviewCount} ready`}
            className="relative w-9 h-9 mx-auto rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-600 dark:text-emerald-400 flex items-center justify-center hover:scale-105 transition cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-emerald-600 text-white text-[9px] font-bold flex items-center justify-center">
              {runningReviewCount + readyReviewCount}
            </span>
          </button>
        )}

        {!isCollapsed && activeDockView === 'routines' ? (
          <div className="space-y-2.5">
            {/* Active Page Context Pill */}
            <div
              className={cn(
                'p-2.5 rounded-xl border text-[11px]',
                activeContext.source === 'email'
                  ? 'bg-indigo-50/90 dark:bg-indigo-950/35 border-indigo-200/80 dark:border-indigo-500/30 text-indigo-900 dark:text-indigo-200'
                  : 'bg-slate-50/90 dark:bg-white/[0.03] border-slate-200/70 dark:border-white/[0.08] text-slate-600 dark:text-slate-400'
              )}
            >
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] mb-0.5">
                {activeContext.source === 'email' ? (
                  <>
                    <Mail className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                    <span>Email Context Active</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3 text-slate-400" />
                    <span>Global Context</span>
                  </>
                )}
              </div>
              <div className="truncate font-medium">
                {activeContext.source === 'email'
                  ? activeContext.summary
                  : 'Select an email to attach it, or run any routine.'}
              </div>
            </div>

            {/* + New Routine (AI Routine Architect) */}
            <button
              type="button"
              onClick={() => {
                setEditingRoutine(null);
                setShowRoutineModal(true);
              }}
              className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-bold shadow-sm flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Quick Routine (AI Write)
            </button>

            {/* Saved Routines List (synced with Dashboard & HQ) */}
            <div className="space-y-2 pt-0.5">
              {routines.map((routine) => {
                const stepStatus = runningRoutineIds[routine.id];
                const isRunning = Boolean(stepStatus);
                return (
                  <div
                    key={routine.id}
                    className="p-2.5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/[0.08] hover:border-indigo-400/50 transition space-y-1.5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                          {routine.title}
                        </div>
                        <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                          {routine.schedule}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRoutine(routine);
                          setShowRoutineModal(true);
                        }}
                        title="Edit Routine"
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] shrink-0 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    </div>

                    {routine.description && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {routine.description}
                      </p>
                    )}

                    {isRunning ? (
                      <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        <span className="truncate">{stepStatus}</span>
                      </div>
                    ) : (
                      <>
                        {routine.lastReceipt && (
                          <div className="text-[10px] text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 rounded-lg px-2 py-1 truncate">
                            {routine.lastReceipt}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleRunRoutine(routine)}
                          className="w-full py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-indigo-600 dark:bg-white/10 dark:hover:bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          {activeContext.source === 'email' ? 'Run on Selected Email' : 'Run Routine'}
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
        <>
        {!isCollapsed && (
          <div className="flex items-center justify-between px-1 pt-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {domain === 'workspace'
                ? 'Builder & MCP Tools'
                : (PRACTICE_PACKS.find((p) => p.id === domain)?.header || 'Practice Engines')}
            </span>
            <button
              type="button"
              onClick={() => setShowWorkflowPicker((v) => !v)}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Pin
            </button>
          </div>
        )}

        {activeTools.map((tool) =>
          isCollapsed ? (
            <button
              key={tool.id}
              type="button"
              onClick={tool.action}
              title={`${tool.title} — ${tool.subtitle}`}
              className={cn(
                'w-9 h-9 mx-auto rounded-xl bg-gradient-to-br border shadow-sm flex items-center justify-center transition-all duration-200 hover:scale-105 hover:shadow-md',
                tool.accentBg,
                tool.accentBorder
              )}
            >
              {tool.icon3d ? (
                <img
                  src={tool.icon3d}
                  alt={tool.title}
                  className="w-5 h-5 object-contain select-none"
                />
              ) : (
                tool.icon
              )}
            </button>
          ) : (
            <div key={tool.id} className="relative group">
              <button
                type="button"
                onClick={tool.action}
                className="w-full text-left p-2.5 rounded-2xl bg-white/90 dark:bg-white/[0.025] hover:bg-slate-50 dark:hover:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.07] hover:border-blue-300/80 dark:hover:border-blue-500/35 shadow-sm hover:shadow-md transition-all duration-200 flex items-center gap-3"
              >
                <div
                  className={cn(
                    'h-9 w-9 rounded-xl bg-gradient-to-br border shadow-sm flex items-center justify-center shrink-0',
                    tool.accentBg,
                    tool.accentBorder
                  )}
                >
                  {tool.icon3d ? (
                    <img
                      src={tool.icon3d}
                      alt={tool.title}
                      className="w-6 h-6 object-contain drop-shadow-sm group-hover:scale-105 transition-transform select-none"
                    />
                  ) : (
                    tool.icon
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-300 truncate">
                    {tool.title}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {tool.subtitle}
                  </div>
                </div>
              </button>

              {tool.isCustomWorkflow && (
                <button
                  type="button"
                  onClick={(e) => togglePinWorkflow(tool.id, e)}
                  title="Unpin workflow"
                  className="opacity-0 group-hover:opacity-100 absolute top-2 right-2 p-1 rounded-lg bg-white/90 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-400 hover:text-rose-500 transition-opacity"
                >
                  <PinOff className="w-3 h-3" />
                </button>
              )}
            </div>
          )
        )}

        {/* Workflow Pin Picker */}
        {!isCollapsed && showWorkflowPicker && (
          <div className="mt-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Pin Workflow
              </span>
              <button
                type="button"
                onClick={() => setShowWorkflowPicker(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="relative">
              <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Filter workflows..."
                className="w-full pl-7 pr-2.5 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 outline-none focus:border-blue-400"
              />
            </div>
            <div className="max-h-44 overflow-y-auto custom-scrollbar space-y-1">
              {filteredPickerWorkflows.map((wf) => {
                const pinned = pinnedWorkflowIds.includes(wf.id);
                return (
                  <button
                    key={wf.id}
                    type="button"
                    onClick={(e) => togglePinWorkflow(wf.id, e)}
                    className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left text-xs hover:bg-white dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-300"
                  >
                    <span className="truncate">{wf.title}</span>
                    {pinned ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <Pin className="w-3 h-3 text-slate-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        </>
        )}
      </div>

      {/* In-Place AI Routine Architect Modal (Create/Edit from anywhere) */}
      <RoutineEditorModal
        isOpen={showRoutineModal}
        routine={editingRoutine}
        onClose={() => {
          setShowRoutineModal(false);
          setEditingRoutine(null);
        }}
        onRunNow={(savedRoutine) => {
          setShowRoutineModal(false);
          setEditingRoutine(null);
          void handleRunRoutine(savedRoutine);
        }}
      />

      {/* Bottom Footer Status & Settings */}
      <div className="p-2 border-t border-slate-200/60 dark:border-white/[0.06] shrink-0">
        {isCollapsed ? (
          <button
            type="button"
            onClick={() => navigate('/settings')}
            title="Settings & Engine Config"
            className="w-9 h-9 mx-auto rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <Cpu className="w-3.5 h-3.5 text-emerald-500" />
              <span>RTX 4090 Local</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            >
              <Settings className="w-3.5 h-3.5" />
              Settings
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
