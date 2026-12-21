# Right Sidebar Quick Routines Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a global `Routines` tab in the Right Sidebar (`RightToolbar.tsx`) that reads the user's live page selection (starting with Email), lets users create routines in-place via `RoutineEditorModal.tsx`, executes them hands-off (Calendar + SutraDrive + HQ/Workbench), and posts finished Review Cards to the existing Dashboard Deliverables & HQ Review Queue.

**Architecture:** A lightweight Zustand `activeContextStore` bridges the active screen (starting with `EmailPage.tsx`) to the global `RightToolbar.tsx`. Triggering a routine invokes `quickRoutineRunner.ts`, which creates a running item in `useReviewQueueStore`, executes Calendar, SutraDrive attachment/brief archiving, and Sovereign AI drafting steps, records the receipt in `useRoutineStore`, and marks the item `ready_for_review` so it appears automatically in Dashboard Deliverables and HQ Review Queue.

**Tech Stack:** React 19, TypeScript, Zustand, Tailwind CSS, Lucide icons, Vite, Cloudflare Workers.

**Spec:** `docs/superpowers/specs/2026-12-20-right-sidebar-quick-routines-design.md`

## Global Constraints
- Keep `DashboardPage.tsx` and `LifeInActionSchedule.tsx` layout intact; integrate exclusively through `useRoutineStore` and `useReviewQueueStore`.
- Reuse `RoutineEditorModal.tsx` directly for `+ New Routine` and `Edit` — do not duplicate the routine editor form.
- Every routine step (Calendar, SutraDrive, AI/HQ deliverable) must report explicit status (`completed`, `skipped`, or `failed`) in the final Review Card rather than failing silently.
- Preserve existing `Workspace` and `Practice Pack` tabs and collapse/expand behavior in `RightToolbar.tsx`.

## Review Focus
- Running a routine when no email is selected (e.g., from Dashboard or Workbench) should execute gracefully against the routine's general directives without throwing on empty `emails`.
- Running `"New Project Intake"` on an email with zero attachments should archive a structured Markdown brief (`<subject>.md`) to SutraDrive instead of failing the SutraDrive step.
- Clicking `Run` on a routine while another run of the same routine is in progress should guard against duplicate concurrent runs and show running state clearly.
- Attachment download failure (e.g., missing IMAP password or network error) must degrade gracefully, log the error in the Review Card summary, and still complete the Calendar and AI deliverable steps.
- Existing persisted `useRoutineStore` users (whose `localStorage` already has `DEFAULT_ROUTINES` saved) must still receive or be able to access the `"New Project Intake"` routine without wiping their custom routines.

---

### Task 1: Active Context Store & EmailPage Selection Publisher

**Files:**
- Create: `src/store/activeContextStore.ts`
- Modify: `src/pages/EmailPage.tsx`

**Interfaces:**
- Produces:
  ```ts
  export interface ActiveEmailAttachment {
    index: number;
    filename: string;
    contentType?: string;
    size?: number;
  }

  export interface ActiveEmailContext {
    id: string;
    accountId: string;
    subject: string;
    from: string;
    date: string;
    snippet?: string;
    body?: string;
    attachments: ActiveEmailAttachment[];
  }

  export interface ActiveContextState {
    source: 'email' | 'drive' | 'task' | 'calendar' | 'none';
    summary: string;
    emails: ActiveEmailContext[];
    updatedAt: number;
    setEmailContext: (emails: ActiveEmailContext[]) => void;
    clearContext: () => void;
  }

  export const useActiveContextStore: UseBoundStore<StoreApi<ActiveContextState>>;
  ```

- [ ] **Step 1: Create `src/store/activeContextStore.ts`**
  Implement `useActiveContextStore` using Zustand (`create`) with `setEmailContext(emails)` (computing `summary` from the selected email subject + attachment count, or resetting to `source: 'none'` when empty) and `clearContext()`.
- [ ] **Step 2: Wire `EmailPage.tsx` to publish selected/active email(s)**
  Add a `useEffect` in `EmailPage.tsx` that maps either checked `selectedEmails` (when non-empty) or the currently opened email (`selectedEmail` / active message) into `ActiveEmailContext[]` and calls `useActiveContextStore.getState().setEmailContext(...)`. Call `clearContext()` on unmount.
- [ ] **Step 3: Verify TypeScript compilation**
  Run: `npx tsc --noEmit`
  Expected: Exit code 0 with no new type errors in `activeContextStore.ts` or `EmailPage.tsx`.

---

### Task 2: Built-in "New Project Intake" Routine in `routineStore.ts`

**Files:**
- Modify: `src/store/routineStore.ts`

**Interfaces:**
- Consumes: `AutonomousRoutine` from `src/store/routineStore.ts`
- Produces: Built-in routine with `id: 'new-project-intake'`, `title: 'New Project Intake (Email → Drive → HQ)'`, `schedule: 'On-Demand'`, `category: 'business'`, `isActive: true`, automatically present in `DEFAULT_ROUTINES` and merged on rehydrate if missing from existing persisted storage.

- [ ] **Step 1: Add `new-project-intake` to `DEFAULT_ROUTINES` in `src/store/routineStore.ts`**
  Include clear Markdown SOP directives covering: (1) extract action & deadline and add to Calendar + Priority Tasks, (2) download email attachments (or archive email brief `.md`) to SutraDrive under `Projects/<Subject>`, (3) run Sovereign AI / HQ Workbench to draft the requested deliverable, (4) publish verified Review Card to Dashboard Deliverables & HQ Review Queue.
- [ ] **Step 2: Ensure existing persisted stores receive `new-project-intake` on rehydration**
  In the `persist` config `onRehydrateStorage` (or `merge`), append `new-project-intake` at the top if no routine with `id === 'new-project-intake'` exists yet, preserving all user-created routines.
- [ ] **Step 3: Verify TypeScript compilation**
  Run: `npx tsc --noEmit`
  Expected: Exit code 0.

---

### Task 3: Hands-Off Context-Aware Routine Runner (`quickRoutineRunner.ts`)

**Files:**
- Create: `src/services/routines/quickRoutineRunner.ts`

**Interfaces:**
- Consumes:
  - `AutonomousRoutine`, `useRoutineStore` from `src/store/routineStore.ts`
  - `useReviewQueueStore` from `src/store/reviewQueueStore.ts`
  - `ActiveContextState`, `ActiveEmailContext` from `src/store/activeContextStore.ts`
  - `emailServiceAdapter` from `src/services/email/EmailServiceAdapter.ts`
  - `calendarEventService` / `CalendarEventService` (for Calendar event creation)
  - `aiDriveService` (for saving attachments / Markdown brief into SutraDrive)
  - `nvidiaBuild` (`NvidiaBuildService`) or `SovereignAgentOrchestrator` for AI deliverable execution
- Produces:
  ```ts
  export interface QuickRoutineStepResult {
    step: 'calendar' | 'sutradrive' | 'workbench' | 'review';
    status: 'completed' | 'skipped' | 'failed';
    detail: string;
  }

  export interface QuickRoutineRunResult {
    reviewItemId: string;
    routineId: string;
    steps: QuickRoutineStepResult[];
    summary: string;
    deliverableMarkdown: string;
  }

  export async function runQuickRoutine(
    routine: AutonomousRoutine,
    context?: ActiveContextState,
    onStepUpdate?: (stepLabel: string) => void
  ): Promise<QuickRoutineRunResult>;
  ```

- [ ] **Step 1: Inspect exact signatures of `CalendarEventService`, `aiDriveService`, and `emailServiceAdapter.getAttachmentBlob`**
  Verify method names and parameters before coding so there are zero mismatches.
- [ ] **Step 2: Implement `runQuickRoutine` in `src/services/routines/quickRoutineRunner.ts`**
  1. Start a `running` item in `useReviewQueueStore.getState().startRun({ title, workspace: 'Quick Routines', source: 'routine', route: '/dashboard' })`.
  2. Guard against duplicate concurrent runs per `routine.id` using an in-memory `Set<string>`.
  3. **Calendar Step:** When the routine directives mention calendar/schedule/deadline (or `routine.id === 'new-project-intake'`) and email context is present, parse the earliest future/referenced date (defaulting to next business day 9:00 AM if unspecified) and create a calendar event; record `completed` or `failed`.
  4. **SutraDrive Step:** If email has attachments, attempt to download each blob and save to SutraDrive; if 0 attachments or download fails, gracefully archive `<project-slug>-email-brief.md` to SutraDrive and record exact status/file names.
  5. **AI / HQ Deliverable Step:** Build a prompt combining `routine.instructionsMarkdown`, email content, and saved SutraDrive file names; call `nvidiaBuild.chatCompletion(...)` (falling back gracefully if unavailable) to produce the actionable deliverable Markdown.
  6. **Review & Sync Step:** Call `useReviewQueueStore.getState().completeRun(reviewItemId, { status: 'ready_for_review', summary, content: deliverableMarkdown })` and `useRoutineStore.getState().recordRoutineRun(routine.id, { status: 'success', receipt: summary })`.
- [ ] **Step 3: Verify TypeScript compilation**
  Run: `npx tsc --noEmit`
  Expected: Exit code 0.

---

### Task 4: Global Right Sidebar `Routines` Tab & In-Place `RoutineEditorModal`

**Files:**
- Modify: `src/components/layout/RightToolbar.tsx`

**Interfaces:**
- Consumes:
  - `useRoutineStore`, `AutonomousRoutine` from `src/store/routineStore.ts`
  - `useActiveContextStore` from `src/store/activeContextStore.ts`
  - `RoutineEditorModal` from `src/components/hq/RoutineEditorModal.tsx`
  - `runQuickRoutine` from `src/services/routines/quickRoutineRunner.ts`
- Produces:
  - 3rd tab (`Routines`) in `RightToolbar.tsx` switcher (`Workspace | Practice | Routines`) plus a collapsed-rail ⚡ button that opens the dock directly to `Routines`.
  - Live Context Pill displaying `activeContext.summary` (e.g., selected email subject + attachment count).
  - `+ New Routine` button opening `RoutineEditorModal` in-place over any route.
  - Saved routine cards with 1-click `Run` (showing live step progress while running), `Edit` (opens `RoutineEditorModal` for that routine), and a toast with a 1-click **"Review on Dashboard"** action when complete.

- [ ] **Step 1: Add `'routines'` view mode to `RightToolbar.tsx`**
  Update the tab switcher grid to 3 buttons (`Workspace`, `Practice`, `Routines`) and add a collapsed-rail icon button for Quick Routines.
- [ ] **Step 2: Render the Context Pill, `+ New Routine`, and Routine Cards**
  Connect `useRoutineStore`, `useActiveContextStore`, `RoutineEditorModal`, and `runQuickRoutine`. Show live step progress per running routine and toast with `navigate('/dashboard')` action upon completion.
- [ ] **Step 3: Build & deploy verification**
  Run: `npm run build` and `npx wrangler deploy`
  Expected: Clean Vite production build (exit code 0) and successful Cloudflare deployment to `sutraflow.us`.
