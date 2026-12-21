# Right Sidebar Quick Routines & Context-Aware Execution Design

**Date:** 2026-12-20  
**Status:** Draft — Pending User Approval  
**Scope:** Medium feature (4 integration points across Right Sidebar, Active Context, Routine Runner, and Dashboard/HQ Review Queue)

---

## 1. Intent & Why
Users want to create and run reusable **Quick Routines** from *anywhere* in SutraFlow (especially while triaging Email) without leaving the current page. For example, when a forwarded project email arrives, a single click on a **"New Project Intake"** routine should:
1. Extract the required action and date from the email and add it to the **Calendar** (and Tasks if applicable).
2. Download the email's file attachments and save them into **SutraDrive**.
3. Load **Agent HQ / Workbench** with the email brief + saved SutraDrive files to complete the requested work.
4. Post a completed **Review Card** to the existing **Dashboard Deliverables** tab and **HQ Review Queue** so the user can review and approve the outcome.

Users also want to create new routines in plain English on the spot using the existing **AI Routine Architect** (`RoutineEditorModal.tsx`) without navigating to `/hq`.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Keep the existing **Dashboard** (`DashboardPage.tsx` + `LifeInActionSchedule.tsx`) intact — hook directly into its existing `Routines` and `Deliverables` tabs via `useRoutineStore` and `useReviewQueueStore`.
- Add a **`Routines`** tab (and collapsed-rail ⚡ icon) inside the global right sidebar (`RightToolbar.tsx`) available on every authenticated route.
- Share live selection context (starting with `EmailPage` selected/opened email + attachments) so routines triggered from the right sidebar automatically act on what the user is looking at.
- Support 1-click **`+ New Routine`** from the right sidebar by opening the existing `RoutineEditorModal.tsx` in-place.
- Execute multi-step routines hands-off in the background with live progress status and a final Review Card on Dashboard Deliverables & HQ Review Queue.
- Include a ready-to-use **"New Project Intake (Email → Calendar → SutraDrive → HQ)"** routine in `useRoutineStore` so the workflow works immediately out of the box.

### Non-Goals
- Redesigning the Dashboard layout or replacing `LifeInActionSchedule.tsx`.
- Building a separate routine database/store (must reuse `useRoutineStore` as the single source of truth).
- Replacing `RoutineEditorModal.tsx` or `Smart Actions` inside Email.

### Anti-Goals
- Forcing the user to navigate away from Email just to create or trigger a routine.
- Blocking execution with modal confirmation popups when the user wants hands-off background execution (outcomes are reviewed after completion on the Dashboard/HQ Review Card).
- Silently failing attachment downloads or calendar creation — every step must log its status (succeeded / skipped / failed) on the Review Card.

---

## 3. Approaches Considered

1. **Option 1 — `Routines` Tab in the Global Right Sidebar + Active Context Bridge *(Selected)***
   - Adds a 3rd tab (`Workspace | Practice | Routines`) to `RightToolbar.tsx`, shows a live Context Pill for the current selection, opens `RoutineEditorModal.tsx` in-place, and runs hands-off via a shared `quickRoutineRunner` that writes to `useRoutineStore` and `useReviewQueueStore`.
   - *Why chosen:* Always visible next to Email/Drive/Calendar/Tasks, reuses every existing store and modal, and feeds the existing Dashboard cleanly.
2. **Option 2 — Global `Ctrl+K` Command Bar Launcher**
   - Trigger routines by typing in `CommandPalette.tsx`.
   - *Trade-off:* Less visual/discoverable while triaging emails than 1-click routine cards sitting beside the inbox.
3. **Option 3 — Email-Only Button inside `Smart Actions`**
   - Add a single button in Email's `Workflow Processing` panel.
   - *Trade-off:* Doesn't solve creating or running quick routines from anywhere else in SutraFlow.

---

## 4. Architecture & UX Sketch

### Right Sidebar (`RightToolbar.tsx`)
```text
┌──────────────────────────────┐
│ ✨ TOOLS & MCP DOCK       >  │
├──────────────────────────────┤
│ [Workspace|Practice|Routines]│
├──────────────────────────────┤
│ 📧 CONTEXT: 1 Email Selected │
│ Fwd: ASHKAN KAKAVAND (2 PDFs)│
├──────────────────────────────┤
│ [+ New Routine (AI Write)]   │
│                              │
│ ┌──────────────────────────┐ │
│ │ ⚡ New Project Intake     │ │
│ │ Calendar + SutraDrive +  │ │
│ │ HQ Workbench deliverable │ │
│ │ [▶ Run on Selection]     │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ ⚖️ EAMS Court Notice...  │ │
│ │ [▶ Run]           [Edit] │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

### Data Flow (Single Source of Truth)
1. **Selection Context (`src/store/activeContextStore.ts`):**
   - Stores `{ source: 'email' | 'drive' | 'task' | 'calendar' | 'none', summary: string, emails?: ActiveEmailContext[], updatedAt: number }`.
   - `EmailPage.tsx` syncs the currently opened or checked email(s) (id, accountId, subject, from, date, body/snippet, attachments metadata) whenever selection changes.
2. **Routine Creation & Listing (`RightToolbar.tsx`):**
   - Reads `routines` directly from `useRoutineStore` (same list shown in Dashboard `Routines` and HQ `Routines`).
   - Clicking `+ New Routine` opens `RoutineEditorModal` directly over the current page. Saving adds to `useRoutineStore`, instantly syncing Dashboard + HQ + Right Sidebar.
3. **Hands-Off Execution (`src/services/routines/quickRoutineRunner.ts`):**
   - Accepts `(routine: AutonomousRoutine, context: ActiveContextState)`.
   - Runs a structured pipeline based on the routine's directives + active email context:
     1. **Calendar & Task Step:** Parses deadlines/action items from the email and creates a verified Calendar event (`CalendarEventService`) + Priority Task.
     2. **SutraDrive Step:** Fetches each email attachment (`emailServiceAdapter.getAttachmentBlob` / IMAP attachment fetch) and saves it into SutraDrive under a project folder (e.g., `Projects/<Project Name>/`).
     3. **HQ / Workbench Step:** Creates a mission/deliverable using the email instructions + saved SutraDrive file paths, executes via the Sovereign AI engine (NVIDIA Nemotron / active model), and captures the generated output.
     4. **Review & Sync Step:** Calls `useRoutineStore.getState().recordRoutineRun(...)` and `useReviewQueueStore.getState().addItem(...)` so the finished **Review Card** (listing Calendar event link, saved SutraDrive files, and HQ/Workbench deliverable) appears immediately on the **Dashboard Deliverables** tab and **HQ Review Queue**, plus a toast with a 1-click **"Review Outcome"** button.

---

## 5. What's Left to the Builder
- Exact attachment-download fallback when an IMAP message has inline/no attachments (gracefully log "0 attachments found, saved email summary `.md` to SutraDrive" instead of failing the routine).
- Exact Tailwind styling to match the existing `RightToolbar` light/dark glassmorphism aesthetic.
- Verification across both `localhost` and deployed `sutraflow.us` (`npm run build` + `npx wrangler deploy`).
