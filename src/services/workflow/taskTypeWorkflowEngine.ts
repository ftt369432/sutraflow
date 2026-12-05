import { useCalendarStore } from '../../store/calendarStore';

export type RegulatedTaskType =
  | 'qme_evaluation'
  | 'msc_hearing'
  | 'lien_conference'
  | 'patient_followup'
  | 'client_audit';

export interface MilestoneRule {
  key: string;
  labelPrefix: string;
  offsetDays: number;
  eventType: string;
}

export interface TaskTypeRule {
  id: RegulatedTaskType;
  label: string;
  complianceTag: string;
  milestones: MilestoneRule[];
}

export const TASK_TYPE_RULES: Record<RegulatedTaskType, TaskTypeRule> = {
  qme_evaluation: {
    id: 'qme_evaluation',
    label: 'QME / Med-Legal Evaluation',
    complianceTag: '8 CCR 30-Day Clock',
    milestones: [
      { key: 'record_cutoff', labelPrefix: 'QME Record Cutoff (T-20d):', offsetDays: -20, eventType: 'deadline' },
      { key: 'exam_date', labelPrefix: 'QME Exam:', offsetDays: 0, eventType: 'appointment' },
      { key: 'report_due', labelPrefix: 'QME 30-Day Report Due:', offsetDays: 30, eventType: 'deadline' },
    ],
  },
  msc_hearing: {
    id: 'msc_hearing',
    label: 'MSC / WCAB Hearing',
    complianceTag: 'CA SB 574 Gate',
    milestones: [
      { key: 'ptcs_prep', labelPrefix: 'Pre-Trial Statement Prep (T-10d):', offsetDays: -10, eventType: 'deadline' },
      { key: 'hearing', labelPrefix: 'WCAB Hearing:', offsetDays: 0, eventType: 'hearing' },
    ],
  },
  lien_conference: {
    id: 'lien_conference',
    label: 'WCAB Lien Conference',
    complianceTag: 'LC § 4903 / 8 CCR',
    milestones: [
      { key: 'demand_followup', labelPrefix: 'Lien Demand Follow-Up (T-7d):', offsetDays: -7, eventType: 'deadline' },
      { key: 'conference', labelPrefix: 'Lien Conference:', offsetDays: 0, eventType: 'hearing' },
    ],
  },
  patient_followup: {
    id: 'patient_followup',
    label: 'Patient Follow-Up & PR-2',
    complianceTag: 'CA AB 3030 / SB 1120',
    milestones: [
      { key: 'visit', labelPrefix: 'Patient Follow-Up:', offsetDays: 0, eventType: 'appointment' },
      { key: 'pr2_check', labelPrefix: 'PR-2 / RFA Check (+5d):', offsetDays: 5, eventType: 'deadline' },
    ],
  },
  client_audit: {
    id: 'client_audit',
    label: 'SutraFlow Client Audit',
    complianceTag: 'Zero-Retention SOW',
    milestones: [
      { key: 'kickoff', labelPrefix: 'Audit Kickoff:', offsetDays: 0, eventType: 'meeting' },
      { key: 'blueprint_delivery', labelPrefix: 'ROI Blueprint Delivery (+14d):', offsetDays: 14, eventType: 'deadline' },
    ],
  },
};

const LEARNED_WORKFLOWS_KEY = 'sutraflow_learned_workflows';

export interface LearnedWorkflowStat {
  taskType: RegulatedTaskType;
  count: number;
  lastTriggeredAt: string;
  readyToPromoteToRoutine: boolean;
}

export function detectTaskTypeFromTask(task: {
  taskType?: string;
  tags?: string[];
}): RegulatedTaskType | null {
  if (task.taskType && task.taskType in TASK_TYPE_RULES) {
    return task.taskType as RegulatedTaskType;
  }
  const tags = task.tags || [];
  for (const tag of tags) {
    const clean = tag.toLowerCase().replace(/^task-type:/, '').trim();
    if (clean in TASK_TYPE_RULES) {
      return clean as RegulatedTaskType;
    }
  }
  return null;
}

export function recordLearnedWorkflowPattern(taskType: RegulatedTaskType): LearnedWorkflowStat {
  let map: Record<string, LearnedWorkflowStat> = {};
  try {
    const raw = localStorage.getItem(LEARNED_WORKFLOWS_KEY);
    if (raw) map = JSON.parse(raw);
  } catch {}

  const prev = map[taskType];
  const count = (prev?.count || 0) + 1;
  const stat: LearnedWorkflowStat = {
    taskType,
    count,
    lastTriggeredAt: new Date().toISOString(),
    readyToPromoteToRoutine: count >= 2,
  };
  map[taskType] = stat;
  try {
    localStorage.setItem(LEARNED_WORKFLOWS_KEY, JSON.stringify(map));
  } catch {}
  return stat;
}

export function runTaskTypeCalendarWorkflow(task: {
  id: string;
  title: string;
  description?: string;
  dueDate?: string | null;
  taskType?: string;
  tags?: string[];
}): { createdEventIds: string[]; learnedStat: LearnedWorkflowStat | null } {
  // Default-OFF: only fires when a task carries an explicit regulated Task Type AND dueDate
  const taskType = detectTaskTypeFromTask(task);
  if (!taskType || !task.dueDate) {
    return { createdEventIds: [], learnedStat: null };
  }

  const baseDate = new Date(task.dueDate);
  if (Number.isNaN(baseDate.getTime())) {
    return { createdEventIds: [], learnedStat: null };
  }

  const rule = TASK_TYPE_RULES[taskType];
  const calendarStore = useCalendarStore.getState();
  const createdEventIds: string[] = [];

  for (const milestone of rule.milestones) {
    const start = new Date(baseDate.getTime() + milestone.offsetDays * 86400000);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const eventId = calendarStore.addEvent({
      title: `${milestone.labelPrefix} ${task.title}`,
      description: `${task.description || ''}\n[Auto-scheduled via Task Type: ${rule.label} | ${rule.complianceTag}]`.trim(),
      start,
      end,
      allDay: milestone.offsetDays !== 0,
      sourceId: 'tasks',
      taskId: `${task.id}::${milestone.key}`,
      eventType: milestone.eventType,
      completed: false,
    } as any);
    createdEventIds.push(eventId);
  }

  const learnedStat = recordLearnedWorkflowPattern(taskType);
  return { createdEventIds, learnedStat };
}
