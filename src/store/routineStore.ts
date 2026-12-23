import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { userScopedJsonStorage } from '../lib/userScopedStorage';
import { useReviewQueueStore } from './reviewQueueStore';
import type { ModelTierId } from '../config/aiModels';

export interface AutonomousRoutine {
  id: string;
  title: string;
  fileName: string;
  category: 'legal' | 'business' | 'custom';
  schedule: string;
  description: string;
  isActive: boolean;
  localOnly?: boolean;
  modelTier?: ModelTierId;
  lastRunTimestamp?: string;
  lastRunStatus?: 'success' | 'error';
  lastRunModel?: string;
  lastRunMissionId?: string;
  lastReceipt?: string;
  instructionsMarkdown: string;
}

const DEFAULT_ROUTINES: AutonomousRoutine[] = [
  {
    id: 'new-project-intake',
    title: 'New Project Intake (Email → Drive → HQ)',
    fileName: 'new_project_intake.md',
    category: 'business',
    schedule: 'On-Demand',
    description: 'Calendars the work/deadline, saves attachments & brief to a SutraDrive project folder, creates tasks, drafts a follow-up, and completes the work in HQ for your review.',
    isActive: true,
    modelTier: 'auto',
    instructionsMarkdown: `# ROUTINE: NEW_PROJECT_INTAKE.md
Trigger: On-Demand (Right Sidebar Quick Routine)
Actions: folder, attachments, calendar, tasks, followup, workbench
Directives:
1. Read the selected email(s), subject, sender, and any forwarded instructions.
2. Create a dedicated project folder in SutraDrive and save all email attachments (plus a clean Markdown project brief).
3. Extract key dates or deadlines and place a verified work/deadline block on the Calendar.
4. Create actionable Priority Tasks with due dates for follow-through.
5. Draft a concise follow-up reply email in the user's voice (held for approval — never auto-sent).
6. Execute the requested analysis/deliverable using SutraFlow AI and post the complete Review Card to Dashboard Deliverables & HQ Review Queue.`
  },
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

import { sovereignFs } from '../services/fs/sovereignFsBridge';

let workflowDirPromise: Promise<string> | null = null;

/** Resolved by the dev server relative to the running project, so no drive letter is hardcoded. */
function getWorkflowDir(): Promise<string> {
  if (!workflowDirPromise) {
    workflowDirPromise = fetch('/api/routines/dir')
      .then((r) => r.json())
      .then((j) => {
        if (!j?.success || !j.dir) throw new Error('workflow dir unavailable');
        return j.dir as string;
      })
      .catch((err) => {
        workflowDirPromise = null;
        throw err;
      });
  }
  return workflowDirPromise;
}

async function persistRoutineMarkdownToDisk(fileName: string, content: string) {
  try {
    const dir = await getWorkflowDir();
    const safeName = fileName.endsWith('.md') ? fileName : `${fileName}.md`;
    await sovereignFs.writeFile({ path: `${dir}\\${safeName}`, content });
  } catch (err) {
    console.warn('[routineStore] Could not write routine .md to disk:', err);
  }
}

async function deleteRoutineMarkdownFromDisk(fileName: string) {
  try {
    await fetch('/api/routines/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName }),
    });
  } catch (err) {
    console.warn('[routineStore] Could not delete routine .md from disk:', err);
  }
}

interface RoutineState {
  routines: AutonomousRoutine[];
  activeRoutineId: string | null;
  toggleRoutine: (id: string) => void;
  addRoutine: (routine: Omit<AutonomousRoutine, 'id'>) => void;
  updateRoutine: (id: string, updates: Partial<AutonomousRoutine>) => void;
  recordRoutineRun: (
    id: string,
    run: { status: 'success' | 'error'; modelUsed: string; receipt: string; missionId?: string }
  ) => void;
  deleteRoutine: (id: string) => void;
  setActiveRoutineId: (id: string | null) => void;
  resetDefaults: () => void;
  syncFromDisk: () => Promise<void>;
}

export const useRoutineStore = create<RoutineState>()(
  persist(
    (set, get) => ({
      routines: DEFAULT_ROUTINES,
      activeRoutineId: null,

      toggleRoutine: (id) =>
        set((state) => ({
          routines: state.routines.map((r) =>
            r.id === id ? { ...r, isActive: !r.isActive } : r
          ),
        })),

      recordRoutineRun: (id, run) =>
        set((state) => ({
          routines: state.routines.map((r) =>
            r.id === id
              ? {
                  ...r,
                  lastRunTimestamp: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
                  lastRunStatus: run.status,
                  lastRunModel: run.modelUsed,
                  lastRunMissionId: run.missionId,
                  lastReceipt: run.receipt,
                }
              : r
          ),
        })),

      addRoutine: (routine) => {
        if (routine.fileName && routine.instructionsMarkdown) {
          void persistRoutineMarkdownToDisk(routine.fileName, routine.instructionsMarkdown);
        }
        set((state) => ({
          routines: [
            ...state.routines,
            { ...routine, id: `routine_${Date.now()}` },
          ],
        }));
      },

      updateRoutine: (id, updates) => {
        const existing = get().routines.find((r) => r.id === id);
        const merged = existing ? { ...existing, ...updates } : null;
        if (merged?.fileName && merged?.instructionsMarkdown) {
          void persistRoutineMarkdownToDisk(merged.fileName, merged.instructionsMarkdown);
        }
        if (existing && updates.lastReceipt && updates.lastReceipt !== existing.lastReceipt) {
          const rq = useReviewQueueStore.getState();
          const runId = rq.startRun({
            title: existing.title,
            workspace: `Scheduled · ${existing.schedule}`,
            source: 'routine',
            sessionId: existing.id,
            route: '/hq',
            summary: updates.lastReceipt
          });
          rq.completeRun(runId, {
            summary: updates.lastReceipt,
            content: `# ${existing.title}\n\n**Schedule:** ${existing.schedule}\n**Completed:** ${updates.lastRunTimestamp || new Date().toLocaleTimeString()}\n\n## Receipt\n${updates.lastReceipt}`,
            status: 'ready_for_review'
          });
        }
        set((state) => ({
          routines: state.routines.map((r) =>
            r.id === id ? { ...r, ...updates } : r
          ),
        }));
      },

      deleteRoutine: (id) => {
        const existing = get().routines.find((r) => r.id === id);
        if (existing?.fileName) void deleteRoutineMarkdownFromDisk(existing.fileName);
        set((state) => ({
          routines: state.routines.filter((r) => r.id !== id),
        }));
      },

      setActiveRoutineId: (id) => set({ activeRoutineId: id }),

      resetDefaults: () => set({ routines: DEFAULT_ROUTINES }),

      syncFromDisk: async () => {
        try {
          const dir = await getWorkflowDir();
          const listRes = await sovereignFs.listFiles({ path: dir });
          const entries = Array.isArray(listRes?.files) ? listRes.files : [];
          const current = get().routines;
          const diskMap = new Map(entries.map((e) => [e.name.toLowerCase(), e]));

          // 1. Ensure every existing routine has its .md file on disk, or pull newer disk edits
          let updatedExisting = false;
          const syncedCurrent = await Promise.all(
            current.map(async (r) => {
              const entry = diskMap.get(r.fileName.toLowerCase());
              if (!entry) {
                if (r.instructionsMarkdown) {
                  await persistRoutineMarkdownToDisk(r.fileName, r.instructionsMarkdown);
                }
                return r;
              }
              const readRes = await sovereignFs.readFile({ path: entry.path });
              const diskContent = readRes?.content;
              if (diskContent && diskContent !== r.instructionsMarkdown) {
                updatedExisting = true;
                const triggerMatch = diskContent.match(/^Trigger:\s*(.+)$/im);
                return {
                  ...r,
                  schedule: triggerMatch ? triggerMatch[1].trim() : r.schedule,
                  instructionsMarkdown: diskContent,
                };
              }
              return r;
            })
          );

          // 2. Discover new routine .md files (files containing # ROUTINE: or Trigger:)
          const existingFiles = new Set(current.map((r) => r.fileName.toLowerCase()));
          const discovered: AutonomousRoutine[] = [];

          for (const entry of entries) {
            if (entry.isDirectory || !entry.name.toLowerCase().endsWith('.md')) continue;
            if (existingFiles.has(entry.name.toLowerCase())) continue;

            const readRes = await sovereignFs.readFile({ path: entry.path });
            const content = readRes?.content;
            if (!content) continue;
            if (!/^#\s*ROUTINE:/im.test(content) && !/^Trigger:/im.test(content)) continue;

            const titleMatch = content.match(/^#\s*(?:ROUTINE:\s*)?(.+)$/m);
            const triggerMatch = content.match(/^Trigger:\s*(.+)$/im);
            const cleanTitle = titleMatch
              ? titleMatch[1].replace(/\.md$/i, '').replace(/_/g, ' ').trim()
              : entry.name.replace(/\.md$/i, '').replace(/[-_]/g, ' ');

            discovered.push({
              id: `routine_disk_${entry.name.toLowerCase()}`,
              title: cleanTitle,
              fileName: entry.name,
              category: 'custom',
              schedule: triggerMatch ? triggerMatch[1].trim() : 'On-Demand / Heartbeat',
              isActive: false,
              description: `Synced from .agents/workflows/${entry.name}`,
              instructionsMarkdown: content,
            });
          }

          if (updatedExisting || discovered.length > 0) {
            set({
              routines: [...syncedCurrent, ...discovered],
            });
          }
        } catch {
          // Ignore if workflow folder not yet created
        }
      },
    }),
    {
      name: 'sutraflow_autonomous_routines',
      storage: userScopedJsonStorage,
      merge: (persistedState: any, currentState: RoutineState) => {
        const merged = { ...currentState, ...(persistedState || {}) };
        const existing: AutonomousRoutine[] = Array.isArray(merged.routines) ? merged.routines : [];
        const hasProjectIntake = existing.some((r) => r.id === 'new-project-intake');
        if (!hasProjectIntake) {
          const starter = DEFAULT_ROUTINES.find((r) => r.id === 'new-project-intake');
          if (starter) {
            merged.routines = [starter, ...existing];
          }
        }
        return merged;
      },
    }
  )
);

