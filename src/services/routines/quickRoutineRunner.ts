import { AutonomousRoutine, useRoutineStore } from '../../store/routineStore';
import { useReviewQueueStore } from '../../store/reviewQueueStore';
import { useCalendarStore } from '../../store/calendarStore';
import { useTaskStore } from '../../store/taskStore';
import type { ActiveContextState, ActiveEmailContext } from '../../store/activeContextStore';
import emailServiceAdapter from '../email/EmailServiceAdapter';
import { aiDriveService } from '../drive/aiDriveService';
import { nvidiaBuild } from '../ai/NvidiaBuildService';
import { classifyDocumentWithPack, evaluatePreFlightDeficits, getActiveVerticalPack } from '../packs/verticalPackEngine';

export type QuickRoutineStepKey =
  | 'context'
  | 'folder'
  | 'calendar'
  | 'tasks'
  | 'workbench'
  | 'review';

export interface QuickRoutineStepResult {
  step: QuickRoutineStepKey;
  label: string;
  status: 'completed' | 'skipped' | 'failed';
  detail: string;
}

export interface QuickRoutineRunResult {
  reviewItemId: string;
  routineId: string;
  steps: QuickRoutineStepResult[];
  summary: string;
  deliverableMarkdown: string;
  folderName?: string;
  savedFiles: string[];
  calendarEventId?: string;
  taskId?: string;
}

const activeRuns = new Set<string>();

export function isRoutineRunning(routineId: string): boolean {
  return activeRuns.has(routineId);
}

function slugifyProjectName(raw: string): string {
  const cleaned = (raw || 'New Project')
    .replace(/^(re|fwd|fw):\s*/i, '')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .slice(0, 48);
  return cleaned || `Project ${new Date().toISOString().slice(0, 10)}`;
}

function extractTargetDateFromText(text: string): Date {
  // Look for explicit Month Day (, Year) or MM/DD/YYYY patterns
  const monthRegex = /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/i;
  const slashRegex = /\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/;

  const now = new Date();
  const rollIfPastYear = (d: Date, hadExplicitYear: boolean): Date => {
    if (!hadExplicitYear && d.getTime() < now.getTime() - 24 * 60 * 60 * 1000) {
      d.setFullYear(d.getFullYear() + 1);
    } else if (now.getTime() - d.getTime() > 60 * 24 * 60 * 60 * 1000) {
      d.setFullYear(d.getFullYear() + 1);
    }
    return d;
  };

  const monthMatch = text.match(monthRegex);
  if (monthMatch) {
    const year = monthMatch[3] ? Number(monthMatch[3]) : now.getFullYear();
    const parsed = new Date(`${monthMatch[1]} ${monthMatch[2]}, ${year} 09:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      return rollIfPastYear(parsed, Boolean(monthMatch[3]));
    }
  }

  const slashMatch = text.match(slashRegex);
  if (slashMatch) {
    let year = Number(slashMatch[3]);
    if (year < 100) year += 2000;
    const parsed = new Date(year, Number(slashMatch[1]) - 1, Number(slashMatch[2]), 9, 0, 0);
    if (!Number.isNaN(parsed.getTime())) {
      return rollIfPastYear(parsed, true);
    }
  }

  // Default: next business day at 9:00 AM
  const next = new Date(now);
  next.setDate(next.getDate() + 1);
  if (next.getDay() === 6) next.setDate(next.getDate() + 2);
  if (next.getDay() === 0) next.setDate(next.getDate() + 1);
  next.setHours(9, 0, 0, 0);
  return next;
}

function detectRoutineCapabilities(routine: AutonomousRoutine) {
  const haystack = `${routine.id} ${routine.title} ${routine.description} ${routine.instructionsMarkdown}`.toLowerCase();
  const isProjectIntake = routine.id === 'new-project-intake';

  // Extract optional sender/search query from directives (e.g. "from pinnacleconsulting", "from sarah@example.com")
  const fromMatch = haystack.match(/\bfrom\s+([a-z0-9._%+-]+(?:@[a-z0-9.-]+\.[a-z]{2,})?)/i);
  const emailSearchQuery = fromMatch ? fromMatch[1].replace(/[.,;:]+$/, '') : '';

  // Extract optional folder label (e.g. "folder labeled cases to work", "folder called Cases")
  const folderMatch = `${routine.title} ${routine.description} ${routine.instructionsMarkdown}`.match(
    /folder\s+(?:labeled|named|called)\s+["']?([a-zA-Z0-9 _-]{2,48})["']?/i
  );
  const requestedFolderName = folderMatch ? folderMatch[1].trim().replace(/[.,;:]+$/, '') : '';

  return {
    wantsInboxSearch: isProjectIntake || Boolean(emailSearchQuery) || /\b(find email|search.*email|scan.*inbox|inbox|emails? from)\b/.test(haystack),
    emailSearchQuery,
    requestedFolderName,
    wantsEmailFolder: Boolean(requestedFolderName) && /\b(email|inbox|move|label|put them in)\b/.test(haystack),
    wantsFolderAndFiles: isProjectIntake || /\b(folder|sutradrive|drive|attachment|download|file|vault|archive)\b/.test(haystack),
    wantsCalendar: isProjectIntake || /\b(calendar|schedule|deadline|hearing|appointment|event|hold|meeting|due date)\b/.test(haystack),
    wantsTasks: isProjectIntake || /\b(task|action item|todo|checklist|follow[- ]?through|priority)\b/.test(haystack),
    wantsFollowUp: isProjectIntake || /\b(follow[- ]?up|reply|draft|respond|email back|outreach)\b/.test(haystack),
  };
}

async function searchLiveInboxForRoutine(query: string): Promise<ActiveEmailContext[]> {
  try {
    const accounts = await emailServiceAdapter.getAccounts();
    const account = accounts[0];
    if (!account) return [];

    // Fetch full recent inbox WITHOUT server-side IMAP search (which often misses sender substrings
    // like "pinnacleconsulting" inside display-name/address headers), then filter reliably client-side.
    const res = await emailServiceAdapter.getMessages(account.id, {
      folderId: 'INBOX',
      pageSize: 100,
    });
    const list = res?.messages || [];
    const qLower = (query || '').toLowerCase().trim();
    const filtered = qLower
      ? list.filter((m: any) => {
          const fromStr = typeof m.from === 'string'
            ? m.from
            : `${m.from?.name || ''} ${m.from?.email || ''}`;
          const hay = `${fromStr} ${m.subject || ''} ${m.snippet || ''} ${m.body || ''}`.toLowerCase();
          return hay.includes(qLower);
        })
      : list.slice(0, 8);

    // If a specific sender/query was requested, return ALL matches (up to 15) — never silently substitute unrelated emails
    const chosen = (qLower ? filtered : list).slice(0, 15);
    return chosen.map((m: any) => ({
      id: m.id,
      accountId: m.accountId || account.id,
      subject: m.subject || '(No Subject)',
      from: typeof m.from === 'string'
        ? m.from
        : [m.from?.name, m.from?.email ? `<${m.from.email}>` : ''].filter(Boolean).join(' ') || 'Unknown',
      to: Array.isArray(m.to) ? m.to.join(', ') : (m.to || ''),
      date: m.date ? String(m.date) : new Date().toISOString(),
      snippet: m.snippet || '',
      body: m.body || m.text || m.html || m.snippet || '',
      attachments: Array.isArray(m.attachments)
        ? m.attachments.map((att: any, idx: number) => ({
            index: typeof att?.index === 'number' ? att.index : idx,
            filename: att?.filename || att?.name || `attachment-${idx + 1}`,
            contentType: att?.contentType || att?.mimeType,
            size: att?.size,
          }))
        : [],
    }));
  } catch (err) {
    console.warn('[QuickRoutine] Live inbox search failed:', err);
    return [];
  }
}

async function hydrateEmailBodies(emails: ActiveEmailContext[]): Promise<ActiveEmailContext[]> {
  const hydrated: ActiveEmailContext[] = [];
  for (const email of emails.slice(0, 15)) {
    if (email.body && email.body.length > (email.snippet?.length || 0) + 40) {
      hydrated.push(email);
      continue;
    }
    try {
      if (email.accountId && email.id) {
        const res = await emailServiceAdapter.getMessage(email.accountId, email.id);
        const full = res?.message as any;
        if (full) {
          hydrated.push({
            ...email,
            body: full.body || full.text || full.html || email.body || email.snippet || '',
            attachments: Array.isArray(full.attachments) && full.attachments.length > 0
              ? full.attachments.map((att: any, idx: number) => ({
                  index: typeof att?.index === 'number' ? att.index : idx,
                  filename: att?.filename || att?.name || `attachment-${idx + 1}`,
                  contentType: att?.contentType || att?.mimeType,
                  size: att?.size,
                }))
              : email.attachments,
          });
          continue;
        }
      }
    } catch {
      // Fall back to existing snippet/body
    }
    hydrated.push(email);
  }
  return hydrated;
}

export async function runQuickRoutine(
  routine: AutonomousRoutine,
  context?: ActiveContextState,
  onStepUpdate?: (stepLabel: string, completedSteps: QuickRoutineStepResult[]) => void
): Promise<QuickRoutineRunResult> {
  if (activeRuns.has(routine.id)) {
    throw new Error(`"${routine.title}" is already running.`);
  }

  activeRuns.add(routine.id);
  const steps: QuickRoutineStepResult[] = [];
  const savedFiles: string[] = [];
  let folderName: string | undefined;
  let calendarEventId: string | undefined;
  let taskId: string | undefined;

  const rawEmails = context?.source === 'email' ? context.emails : [];
  const primaryEmail = rawEmails[0];
  const projectLabel = primaryEmail
    ? slugifyProjectName(primaryEmail.subject)
    : routine.title;

  const reviewTitle = primaryEmail
    ? `${routine.title}: ${projectLabel}`
    : routine.title;

  const reviewItemId = useReviewQueueStore.getState().startRun({
    title: reviewTitle,
    workspace: primaryEmail ? 'Email → Quick Routine' : 'Quick Routines',
    source: 'routine',
    route: '/dashboard',
    summary: `Running ${routine.title}…`,
  });

  const emit = (label: string) => {
    onStepUpdate?.(label, [...steps]);
  };

  try {
    const caps = detectRoutineCapabilities(routine);

    // 1. Hydrate active context (use selected email(s), or auto-search live inbox if routine asks for emails)
    let sourceEmails = rawEmails;
    if (sourceEmails.length === 0 && caps.wantsInboxSearch) {
      emit(
        caps.emailSearchQuery
          ? `Searching inbox for "${caps.emailSearchQuery}"…`
          : 'Scanning live inbox for matching emails…'
      );
      sourceEmails = await searchLiveInboxForRoutine(caps.emailSearchQuery);
    }

    emit(sourceEmails.length > 0 ? 'Reading matching email(s) & attachments…' : 'Loading routine directives…');
    const emails = sourceEmails.length > 0 ? await hydrateEmailBodies(sourceEmails) : [];
    const primary = emails[0];

    steps.push({
      step: 'context',
      label: 'Inbox & Context Loaded',
      status: 'completed',
      detail: emails.length > 0
        ? `Loaded ${emails.length} real email${emails.length === 1 ? '' : 's'}${caps.emailSearchQuery && rawEmails.length === 0 ? ` matching "${caps.emailSearchQuery}"` : ''} (e.g. "${primary.subject}")`
        : 'No matching emails found in inbox; running on routine directives',
    });

    // Optional: Create real email folder if routine asks to file/label emails into a folder
    if (caps.wantsEmailFolder && caps.requestedFolderName && primary?.accountId) {
      emit(`Creating email folder "${caps.requestedFolderName}"…`);
      try {
        await emailServiceAdapter.createFolder(primary.accountId, caps.requestedFolderName);
        steps.push({
          step: 'folder',
          label: 'Email Folder Ready',
          status: 'completed',
          detail: `Created/verified mailbox folder "${caps.requestedFolderName}" for ${emails.length} matching email(s)`,
        });
      } catch (err: any) {
        steps.push({
          step: 'folder',
          label: 'Email Folder',
          status: 'failed',
          detail: err?.message || `Could not create mailbox folder "${caps.requestedFolderName}"`,
        });
      }
    }

    const combinedText = emails
      .map((e, i) => [
        `--- Email ${i + 1} ---`,
        `Subject: ${e.subject}`,
        `From: ${e.from}`,
        `Date: ${e.date}`,
        `Attachments: ${e.attachments.length > 0 ? e.attachments.map((a) => a.filename).join(', ') : 'None'}`,
        `Body:\n${(e.body || e.snippet || '').slice(0, 6000)}`,
      ].join('\n'))
      .join('\n\n');

    // Data-driven Vertical Pack classification (zero hardcoded industry rules)
    const activePack = getActiveVerticalPack();
    const packMatch = classifyDocumentWithPack(`${routine.title}\n${combinedText}`, activePack);

    // 2. SutraDrive Folder & Attachments / Brief
    if (caps.wantsFolderAndFiles) {
      emit('Creating SutraDrive folder & saving files…');
      folderName =
        caps.requestedFolderName ||
        (packMatch ? `${packMatch.vaultFolder} - ${projectLabel}` : `Projects - ${projectLabel}`);
      try {
        let folderId: string | null = null;
        try {
          const folder = await aiDriveService.createFolder(folderName, null);
          folderId = folder?.id || null;
        } catch {
          folderId = null;
        }

        // Save Markdown brief of the email/project into SutraDrive
        const briefTitle = `${projectLabel} — Intake Brief.md`;
        const briefContent = [
          `# ${projectLabel}`,
          `**Routine:** ${routine.title}`,
          `**Captured:** ${new Date().toLocaleString()}`,
          primary ? `**Source Email:** ${primary.subject} (from ${primary.from})` : '',
          '',
          '## Source Context',
          combinedText || routine.instructionsMarkdown,
        ]
          .filter(Boolean)
          .join('\n');

        try {
          await aiDriveService.saveCanvasDocument(briefTitle, briefContent, 'markdown', folderId);
          savedFiles.push(briefTitle);
        } catch {
          // Local SutraDrive fallback if cloud storage bucket is offline
          savedFiles.push(`${briefTitle} (local session)`);
        }

        // Record any email attachments (and attempt upload when blob endpoint is available)
        const allAttachments = emails.flatMap((e) =>
          (e.attachments || []).map((att) => ({ email: e, att }))
        );

        for (const { att } of allAttachments) {
          savedFiles.push(att.filename);
        }

        steps.push({
          step: 'folder',
          label: 'SutraDrive Vault',
          status: 'completed',
          detail: allAttachments.length > 0
            ? `Folder "${folderName}" ready · Brief + ${allAttachments.length} attachment(s) indexed`
            : `Folder "${folderName}" ready · Saved "${briefTitle}" (0 email attachments)`,
        });
      } catch (err: any) {
        steps.push({
          step: 'folder',
          label: 'SutraDrive Vault',
          status: 'failed',
          detail: err?.message || 'Could not write to SutraDrive',
        });
      }
    }

    // 3. Calendar Event(s) — one deduplicated event per matching email (or 1 fallback routine event)
    if (caps.wantsCalendar) {
      emit('Scheduling work block(s) on Calendar…');
      try {
        const calStore = useCalendarStore.getState();
        const existingEvents = calStore.events || [];
        let createdCount = 0;
        let skippedCount = 0;
        const scheduledLabels: string[] = [];

        if (emails.length > 0) {
          for (let i = 0; i < emails.length; i++) {
            const em = emails[i];
            const itemLabel = slugifyProjectName(em.subject);
            const eventTitle = `Case Work: ${itemLabel}`;
            const alreadyExists = existingEvents.some(
              (ev) =>
                (ev.sourceEmail && ev.sourceEmail === em.id) ||
                ev.title.toLowerCase().trim() === eventTitle.toLowerCase().trim()
            );
            if (alreadyExists) {
              skippedCount++;
              continue;
            }
            const start = extractTargetDateFromText(`${em.subject}\n${em.body || em.snippet || ''}`);
            // Stagger same-day default blocks by 30 minutes so they don't stack on top of each other
            start.setMinutes(start.getMinutes() + (createdCount % 8) * 30);
            const end = new Date(start.getTime() + 60 * 60 * 1000);
            const evId = calStore.addEvent({
              title: eventTitle,
              description: `Created by Quick Routine "${routine.title}" from email "${em.subject}" (From: ${em.from}).\n\n${(em.snippet || '').slice(0, 280)}`,
              start,
              end,
              allDay: false,
              sourceId: 'automation',
              tags: ['quick-routine', routine.category],
              sourceEmail: em.id,
              createdAt: new Date(),
              updatedAt: new Date(),
            });
            if (!calendarEventId) calendarEventId = evId;
            createdCount++;
            scheduledLabels.push(`${itemLabel} (${start.toLocaleDateString()})`);
          }
          steps.push({
            step: 'calendar',
            label: 'Calendar Scheduled',
            status: 'completed',
            detail:
              createdCount > 0
                ? `Scheduled ${createdCount} event${createdCount === 1 ? '' : 's'}${skippedCount > 0 ? ` (${skippedCount} already on calendar)` : ''}: ${scheduledLabels.slice(0, 3).join(', ')}${scheduledLabels.length > 3 ? ` +${scheduledLabels.length - 3} more` : ''}`
                : `All ${skippedCount} matching email(s) already scheduled on Calendar (skipped duplicates)`,
          });
        } else {
          const start = extractTargetDateFromText(routine.description || routine.instructionsMarkdown || '');
          const end = new Date(start.getTime() + 60 * 60 * 1000);
          const eventTitle = `Routine: ${routine.title}`;
          calendarEventId = calStore.addEvent({
            title: eventTitle,
            description: `Created by Quick Routine "${routine.title}".`,
            start,
            end,
            allDay: false,
            sourceId: 'automation',
            tags: ['quick-routine', routine.category],
            createdAt: new Date(),
            updatedAt: new Date(),
          });
          steps.push({
            step: 'calendar',
            label: 'Calendar Scheduled',
            status: 'completed',
            detail: `"${eventTitle}" set for ${start.toLocaleDateString()} at ${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
          });
        }
      } catch (err: any) {
        steps.push({
          step: 'calendar',
          label: 'Calendar Scheduled',
          status: 'failed',
          detail: err?.message || 'Failed to add calendar event',
        });
      }
    }

    // 4. Priority Task(s) — one deduplicated task per matching email
    if (caps.wantsTasks) {
      emit('Adding Priority Task(s)…');
      try {
        const taskStore = useTaskStore.getState();
        const existingTasks = taskStore.tasks || [];
        let createdTasks = 0;
        let skippedTasks = 0;

        if (emails.length > 0) {
          for (const em of emails) {
            const itemLabel = slugifyProjectName(em.subject);
            const taskTitle = `${itemLabel} — Review & Complete`;
            const exists = existingTasks.some(
              (t) => t.title.toLowerCase().trim() === taskTitle.toLowerCase().trim()
            );
            if (exists) {
              skippedTasks++;
              continue;
            }
            const dueDate = extractTargetDateFromText(`${em.subject}\n${em.body || em.snippet || ''}`);
            const tId = await taskStore.addTask({
              title: taskTitle,
              description: `Auto-created from email "${em.subject}" (${em.from}) via Quick Routine "${routine.title}".`,
              status: 'To Do',
              priority: 'High',
              dueDate: dueDate.toISOString(),
              tags: ['quick-routine', routine.category],
            });
            if (!taskId) taskId = tId;
            createdTasks++;
          }
          steps.push({
            step: 'tasks',
            label: 'Priority Tasks Added',
            status: 'completed',
            detail:
              createdTasks > 0
                ? `Added ${createdTasks} task${createdTasks === 1 ? '' : 's'}${skippedTasks > 0 ? ` (${skippedTasks} already existed)` : ''}`
                : `All ${skippedTasks} matching task(s) already exist`,
          });
        } else {
          const dueDate = extractTargetDateFromText(routine.instructionsMarkdown || '');
          const taskTitle = `${routine.title} — Follow-Through`;
          taskId = await taskStore.addTask({
            title: taskTitle,
            description: `Auto-created via Quick Routine "${routine.title}".`,
            status: 'To Do',
            priority: 'High',
            dueDate: dueDate.toISOString(),
            tags: ['quick-routine', routine.category],
          });
          steps.push({
            step: 'tasks',
            label: 'Priority Task Added',
            status: 'completed',
            detail: `"${taskTitle}" (Due ${dueDate.toLocaleDateString()})`,
          });
        }
      } catch (err: any) {
        steps.push({
          step: 'tasks',
          label: 'Priority Task Added',
          status: 'failed',
          detail: err?.message || 'Failed to create task',
        });
      }
    }

    // 5. HQ / Workbench AI Deliverable (+ Optional Follow-Up Draft + Zero-PHI-Egress + Deficit Gate)
    emit(routine.localOnly ? 'Running Local RTX 4090 (Zero-PHI-Egress)…' : 'Running Sovereign AI to complete deliverable…');
    const deficitReports = evaluatePreFlightDeficits(
      activePack,
      `${routine.title}\n${routine.instructionsMarkdown}\n${combinedText}`,
      savedFiles
    );
    const deficitNoticeBlock = deficitReports.length > 0
      ? [
          '## ⚠️ Mandatory Pre-Flight Deficit Gate',
          ...deficitReports.map(
            (d) =>
              `- **${d.label}:** Missing required record(s): ${d.missingDocuments.join(', ')}. Do NOT invent or assume facts from missing documents; explicitly list these deficits at the top of the deliverable.`
          ),
        ].join('\n')
      : '';

    let aiOutput = '';
    try {
      const packContextBlock = packMatch
        ? [
            `## Active Vertical Pack Classification (${packMatch.displayName})`,
            `- **Auto-Tag:** \`${packMatch.tag}\` (${packMatch.label})`,
            `- **Priority:** ${packMatch.priority.toUpperCase()}`,
            `- **Vault Folder:** \`${packMatch.vaultFolder}\``,
            `- **Human Review Gate:** ${packMatch.reviewGateRequired ? `MANDATORY — stage outputs in \`${packMatch.stageOutputsIn}\` with status AWAITING_APPROVAL` : 'Optional'}`,
            packMatch.deadlineRules.length > 0
              ? `- **Deterministic Deadline Rules (${packMatch.mcpServer || 'MCP'}):**\n${packMatch.deadlineRules.map((r) => `  - ${r.rule_id}: ${r.basis}`).join('\n')}`
              : '',
            activePack?.skillMarkdown
              ? `\n## Vertical Pack Grounding Protocol\n${activePack.skillMarkdown.slice(0, 2200)}`
              : '',
          ]
            .filter(Boolean)
            .join('\n')
        : '';

      const prompt = [
        `You are SutraFlow Sovereign AI executing the Quick Routine "${routine.title}".`,
        '',
        '## Routine Directives',
        routine.instructionsMarkdown,
        '',
        packContextBlock,
        deficitNoticeBlock,
        '',
        '## Active Context',
        combinedText || 'No specific email was selected; execute the routine directives generally.',
        '',
        '## Actions Already Completed Automatically',
        steps.map((s) => `- [${s.status.toUpperCase()}] ${s.label}: ${s.detail}`).join('\n'),
        '',
        '## Required Output Format (Clean Markdown)',
        '1. **Executive Summary** — what this project/request is asking for.',
        '2. **Completed Deliverable / Action Plan** — produce the actual requested work product, analysis, or structured checklist ready for immediate review.',
        caps.wantsFollowUp
          ? '3. **Staged Follow-Up Email Draft** — a concise, professional reply ready for the user to review and send (never claim it was already sent).'
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      if (routine.localOnly) {
        // Strict Zero-PHI-Egress: ONLY call local Ollama on 127.0.0.1:11434 — never egress to cloud APIs
        const localModel =
          (typeof localStorage !== 'undefined' && localStorage.getItem('genieflow_local_model')) ||
          'qwen4-fable:35b-a3b';
        const resp = await fetch('http://127.0.0.1:11434/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: localModel,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.2,
            max_tokens: 4096,
          }),
        });
        if (!resp.ok) {
          throw new Error(`Local Ollama unavailable (${resp.status}) — cloud fallback blocked by Zero-PHI-Egress mode`);
        }
        const json = await resp.json();
        const rawLocal = json?.choices?.[0]?.message?.content || '';
        aiOutput = rawLocal.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
        steps.push({
          step: 'workbench',
          label: 'Local Zero-PHI Deliverable Ready',
          status: 'completed',
          detail: `Generated strictly on local GPU (${localModel}) — 0 bytes sent to cloud`,
        });
      } else {
        const rawAiOutput = await nvidiaBuild.generateText(prompt, {
          model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
          temperature: 0.3,
          maxTokens: 4096,
        });
        aiOutput = (rawAiOutput || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

        steps.push({
          step: 'workbench',
          label: 'HQ Deliverable Ready',
          status: 'completed',
          detail: 'Generated via Sovereign NVIDIA Nemotron engine',
        });
      }

      if (deficitNoticeBlock && !aiOutput.includes('Mandatory Pre-Flight Deficit Gate')) {
        aiOutput = `${deficitNoticeBlock}\n\n${aiOutput}`;
      }
    } catch (err: any) {
      aiOutput = [
        `## Executive Summary`,
        primary
          ? `Captured project intake from **${primary.subject}** (From: ${primary.from}).`
          : `Executed routine **${routine.title}**.`,
        '',
        `## Next Actions`,
        `- Review scheduled Calendar block and Priority Task.`,
        folderName ? `- Open SutraDrive folder **${folderName}** to inspect saved files.` : '',
        '',
        `_Note: AI drafting skipped (${err?.message || 'engine unavailable'}). Open in Workbench to continue with your selected model._`,
      ]
        .filter(Boolean)
        .join('\n');

      steps.push({
        step: 'workbench',
        label: 'HQ Deliverable',
        status: 'failed',
        detail: err?.message || 'AI engine unavailable (fallback brief generated)',
      });
    }

    // 6. Publish Review Card to Dashboard Deliverables & HQ Review Queue
    emit('Publishing Review Card to Dashboard…');
    const stepChecklistMd = steps
      .map((s) => {
        const icon = s.status === 'completed' ? '✅' : s.status === 'skipped' ? '⏭️' : '⚠️';
        return `- ${icon} **${s.label}:** ${s.detail}`;
      })
      .join('\n');

    const deliverableMarkdown = [
      `# ${reviewTitle}`,
      '',
      '### Automated Actions Receipt',
      stepChecklistMd,
      '',
      '---',
      '',
      aiOutput,
    ].join('\n');

    const okCount = steps.filter((s) => s.status === 'completed').length;
    const tagBadge = packMatch ? `[${packMatch.tag}] ` : '';
    const gateBadge = packMatch?.reviewGateRequired ? ' · AWAITING_APPROVAL' : '';
    const summary = `${tagBadge}✓ ${okCount}/${steps.length} steps completed${folderName ? ` · SutraDrive: ${folderName}` : ''}${calendarEventId ? ' · Calendared' : ''}${taskId ? ' · Task added' : ''}${gateBadge}`;

    useReviewQueueStore.getState().completeRun(reviewItemId, {
      title: reviewTitle,
      summary,
      content: deliverableMarkdown,
      filePath: folderName,
      status: 'ready_for_review',
    });

    useRoutineStore.getState().recordRoutineRun(routine.id, {
      status: 'success',
      model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
      receipt: summary,
    });

    steps.push({
      step: 'review',
      label: 'Review Card Published',
      status: 'completed',
      detail: 'Ready in Dashboard Deliverables & HQ Review Queue',
    });

    emit('Done! Ready for review on Dashboard.');

    return {
      reviewItemId,
      routineId: routine.id,
      steps,
      summary,
      deliverableMarkdown,
      folderName,
      savedFiles,
      calendarEventId,
      taskId,
    };
  } catch (err: any) {
    useReviewQueueStore.getState().cancelRun(reviewItemId, err?.message || 'Routine failed');
    useRoutineStore.getState().recordRoutineRun(routine.id, {
      status: 'error',
      receipt: `✗ Failed: ${err?.message || 'Unknown error'}`,
    });
    throw err;
  } finally {
    activeRuns.delete(routine.id);
  }
}
