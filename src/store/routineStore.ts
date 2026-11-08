import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface AutonomousRoutine {
  id: string;
  title: string;
  fileName: string;
  category: 'legal' | 'business' | 'custom';
  schedule: string;
  description: string;
  isActive: boolean;
  lastRunTimestamp?: string;
  lastReceipt?: string;
  instructionsMarkdown: string;
}

const DEFAULT_ROUTINES: AutonomousRoutine[] = [
  {
    id: 'eams-calendar-sweep',
    title: 'EAMS Court Notice & Hearing Sweep',
    fileName: 'eams_court_sweep.md',
    category: 'legal',
    schedule: 'Every 30 mins',
    description: 'Scans incoming notices, parses hearing dates and WCJ assignments, and places verified holds.',
    isActive: true,
    lastRunTimestamp: '9:30 AM',
    lastReceipt: '✓ EAMS Sweep → 2 notices parsed · 1 hearing hold placed',
    instructionsMarkdown: `# ROUTINE: EAMS_COURT_SWEEP.md
Trigger: Autonomic Heartbeat (Every 30 minutes)
Directives:
1. Scan connected inbox and EAMS folder for Form DWC Notice of Hearing / Status Conference.
2. Extract: Case Name, ADJ Number, Hearing Date, Time, Venue, and WCJ.
3. Verify against local client directory before action.
4. Place verified calendar hold with 30-day preparation milestone.
5. Format output receipt as: "✓ EAMS Notice → [Case] set for [Date] · Calendar hold placed"`
  },
  {
    id: 'carrier-denial-monitor',
    title: 'Carrier TTD Denial & Penalty Monitor',
    fileName: 'carrier_ttd_monitor.md',
    category: 'legal',
    schedule: 'Hourly',
    description: 'Monitors incoming carrier correspondence for improper TTD cutoffs and queues 10-day demands.',
    isActive: true,
    lastRunTimestamp: '10:15 AM',
    lastReceipt: '✓ Carrier Monitor → Segoviano denial flagged · 10-day demand staged',
    instructionsMarkdown: `# ROUTINE: CARRIER_TTD_MONITOR.md
Trigger: Hourly Heartbeat
Directives:
1. Scan for carrier "Notice of Delay" or "Notice of Termination of Indemnity".
2. Cross-reference against PTP off-work orders and PQME reports in active client folders.
3. If carrier stopped TTD without medical doubt under LC § 4063 and Braewood, stage a 10-day demand using MASTER_SIMPLE_PENALTY_PETITION_TEMPLATE.
4. Never send externally without attorney approval.`
  },
  {
    id: 'inbox-triage-routine',
    title: 'Inbox Triage & Zero-Noise Sweep',
    fileName: 'inbox_triage.md',
    category: 'business',
    schedule: 'Continuous',
    description: 'Filters receipts, newsletters, and routine scheduling into quiet drafts.',
    isActive: true,
    lastRunTimestamp: '11:00 AM',
    lastReceipt: '✓ Inbox Sweep → 18 items cleared · 3 drafts held for review',
    instructionsMarkdown: `# ROUTINE: INBOX_TRIAGE.md
Trigger: Real-time on new email
Directives:
1. Archive newsletters, marketing, and automatic payment receipts.
2. Draft polite, professional replies for scheduling and meeting requests in the user's voice.
3. Flag high-priority client or contract inquiries with a summary bullet.`
  },
  {
    id: 'expense-receipt-matcher',
    title: 'Expense & Receipt Reconciliation',
    fileName: 'expense_matcher.md',
    category: 'business',
    schedule: 'Weekly (Friday)',
    description: 'Reconciles credit card statements against stored receipts and highlights duplicates.',
    isActive: false,
    lastRunTimestamp: 'Last Friday',
    lastReceipt: '✓ Reconciled → 12 receipts matched · $1,840 reconciled',
    instructionsMarkdown: `# ROUTINE: EXPENSE_MATCHER.md
Trigger: Weekly Friday Close
Directives:
1. Match bank card transactions against scanned receipts in Drive.
2. Flag double charges or missing receipts.
3. Export clean summary ledger to CSV/Markdown.`
  }
];

interface RoutineState {
  routines: AutonomousRoutine[];
  activeRoutineId: string | null;
  toggleRoutine: (id: string) => void;
  addRoutine: (routine: Omit<AutonomousRoutine, 'id'>) => void;
  updateRoutine: (id: string, updates: Partial<AutonomousRoutine>) => void;
  deleteRoutine: (id: string) => void;
  setActiveRoutineId: (id: string | null) => void;
  resetDefaults: () => void;
}

export const useRoutineStore = create<RoutineState>()(
  persist(
    (set) => ({
      routines: DEFAULT_ROUTINES,
      activeRoutineId: null,

      toggleRoutine: (id) =>
        set((state) => ({
          routines: state.routines.map((r) =>
            r.id === id ? { ...r, isActive: !r.isActive } : r
          ),
        })),

      addRoutine: (routine) =>
        set((state) => ({
          routines: [
            ...state.routines,
            { ...routine, id: `routine_${Date.now()}` },
          ],
        })),

      updateRoutine: (id, updates) =>
        set((state) => ({
          routines: state.routines.map((r) =>
            r.id === id ? { ...r, ...updates } : r
          ),
        })),

      deleteRoutine: (id) =>
        set((state) => ({
          routines: state.routines.filter((r) => r.id !== id),
        })),

      setActiveRoutineId: (id) => set({ activeRoutineId: id }),

      resetDefaults: () => set({ routines: DEFAULT_ROUTINES }),
    }),
    {
      name: 'sutraflow_autonomous_routines',
    }
  )
);

