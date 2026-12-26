import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import {
  Search,
  Plus,
  Calendar,
  CheckSquare,
  Clock,
  Mail,
  Zap,
  AlertTriangle,
  FileText,
  User,
  CalendarPlus,
  LayoutGrid,
  Database,
  Trash2,
  X,
  ChevronDown,
  ChevronRight,
  FolderKanban,
  Bot,
  Briefcase,
  Heart,
  ListChecks,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { TaskService, Task } from '../services/tasks/taskService';
import { CalendarEvent } from '../services/calendar/EmailEventAnalyzer';
import { useCalendarStore } from '../store/calendarStore';
import { domainPackRegistry } from '../services/packs/DomainPackRegistry';
import { EnhancedCalendarEventModal } from '../components/calendar/EnhancedCalendarEventModal';
import { AdvancedTaskDatabaseView } from '../components/tasks/AdvancedTaskDatabaseView';
import { useCalendarEventManager } from '../hooks/useCalendarEventManager';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';

const SUBTASKS_STORAGE_KEY = 'sutraflow_task_subtasks_v1';

interface InlineSubtask {
  id: string;
  title: string;
  done: boolean;
}

type SubtaskMap = Record<string, InlineSubtask[]>;

const loadStoredSubtasks = (): SubtaskMap => {
  try {
    const raw = localStorage.getItem(SUBTASKS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return {};
};

const normalizeStaleYearDate = (raw?: string | Date | null): Date | null => {
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  if (now.getTime() - d.getTime() > 60 * 24 * 60 * 60 * 1000) {
    const rolled = new Date(d);
    rolled.setFullYear(rolled.getFullYear() + 1);
    return rolled;
  }
  return d;
};

const WORK_PRODUCT_SIGNALS =
  /\b(adj\d+|wcab|msc|qme|ame|pqme|depo|deposition|hearing|trial|brief|petition|motion|subpoena|invoice|billing|client|claim|pinnacle|workflow|case|filing|exhibit|demand|lien|settlement|contract|audit|deliverable|proposal|discovery|pleading|counsel|attorney|medical record|chronology|dor|ptcs|recon|reconsideration|email|archive|review|draft|report|meeting|call with|deadline)\b/i;

const PERSONAL_HABIT_SIGNALS =
  /\b(fast|fasting|modified fast|intermittent fast|hard[- ]boiled eggs|eggs\s*\+\s*coffee|black coffee|electrolytes|herbal tea|workout|exercise|gym|cardio|weights|run|jog|walk|stretch|yoga|pilates|meal prep|breakfast|lunch|dinner|snack|protein|calories|hydration|vitamins|supplement|medication|meds|sleep|bedtime|wake up|dentist|haircut|grocery|groceries|laundry|chores|birthday|anniversary|family dinner|personal reminder)\b/i;

/**
 * Separates personal lifestyle/health/habit calendar reminders (e.g. fasting, workouts, meals)
 * from real executable Work Products.
 */
const isPersonalHabitReminder = (task: Task): boolean => {
  const tags = (task.tags || []).map((t) => String(t).toLowerCase());
  if (tags.some((t) => ['personal', 'habit', 'health', 'wellness', 'fitness', 'diet', 'nutrition'].includes(t))) {
    return true;
  }
  const text = `${task.title || ''} ${task.description || ''}`;
  // Strong work-product signals always stay in Work Products
  if (WORK_PRODUCT_SIGNALS.test(text) || task.metadata?.caseNumber || task.metadata?.clientName || task.sourceEmail) {
    return false;
  }
  return PERSONAL_HABIT_SIGNALS.test(text);
};

const inferSubAgentRole = (task: Task): { label: string; colorClass: string } => {
  const hay = `${task.title} ${task.description || ''}`.toLowerCase();
  if (/\b(ocr|medical|record|chronology|qme|ame|pdrs)\b/.test(hay)) {
    return { label: 'Medical OCR Agent', colorClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25' };
  }
  if (/\b(calendar|deadline|hearing|schedule|statute)\b/.test(hay)) {
    return { label: 'Calendar Agent', colorClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25' };
  }
  if (/\b(mpn|compliance|penalty|notice|wcab|labor code|8 ccr)\b/.test(hay)) {
    return { label: 'Compliance Agent', colorClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25' };
  }
  if (/\b(settlement|strategy|valuation|demand|negotiation)\b/.test(hay)) {
    return { label: 'Strategy Agent', colorClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25' };
  }
  if (/\b(interview|client|call|follow[- ]?up|outreach)\b/.test(hay)) {
    return { label: 'Client Agent', colorClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25' };
  }
  if (/\b(case facts|intake|facts|file|brief|pleading)\b/.test(hay)) {
    return { label: 'Intake Agent', colorClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25' };
  }
  return { label: 'Sub-Agent', colorClass: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-400/25' };
};

const extractCaseGroupInfo = (task: Task): { key: string; displayName: string; cleanSubtaskTitle: string } | null => {
  if (isPersonalHabitReminder(task)) return null;
  if (task.metadata?.clientName && String(task.metadata.clientName).trim()) {
    const displayName = String(task.metadata.clientName).trim();
    return {
      key: displayName.toLowerCase().replace(/\s+v\..*$/, '').replace(/\s+case$/i, '').replace(/[^a-z0-9]/g, ''),
      displayName,
      cleanSubtaskTitle: task.title,
    };
  }
  const dashMatch = task.title.match(/^(.+?)\s+[—–-]\s+(.+)$/);
  if (dashMatch) {
    const actionPart = dashMatch[1].trim();
    const subjectPart = dashMatch[2].trim();
    const baseEntity = subjectPart
      .replace(/\s+v\.\s+.+$/i, '')
      .replace(/\s+case$/i, '')
      .trim();
    const key = baseEntity.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (key.length >= 4) {
      return {
        key,
        displayName: subjectPart.replace(/\s+case$/i, '').trim(),
        cleanSubtaskTitle: actionPart,
      };
    }
  }
  return null;
};

type CategoryKey = 'work' | 'from-emails' | 'high-priority' | 'due-soon' | 'personal' | 'all';

const taskCategories: Record<CategoryKey, { title: string; icon: React.ReactNode }> = {
  work: { title: 'Work Products', icon: <Briefcase className="h-3.5 w-3.5" /> },
  'from-emails': { title: 'From Emails', icon: <Mail className="h-3.5 w-3.5" /> },
  'high-priority': { title: 'High Priority', icon: <AlertTriangle className="h-3.5 w-3.5" /> },
  'due-soon': { title: 'Due Soon', icon: <Clock className="h-3.5 w-3.5" /> },
  personal: { title: 'Personal / Habits', icon: <Heart className="h-3.5 w-3.5" /> },
  all: { title: 'All', icon: <CheckSquare className="h-3.5 w-3.5" /> },
};

const DASHBOARD_PILL_CLASS =
  'px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-300/70 dark:border-slate-700/70 shadow-[0_10px_24px_-6px_rgba(15,23,42,0.14),0_4px_10px_-2px_rgba(15,23,42,0.08)] dark:shadow-[0_12px_28px_-6px_rgba(0,0,0,0.65)] text-xs flex items-center gap-2 transition-all';

export default function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('work');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [viewMode, setViewMode] = useState<'overview' | 'database'>('overview');
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [expandedSubtaskCards, setExpandedSubtaskCards] = useState<Record<string, boolean>>({});
  const [subtasksByTask, setSubtasksByTask] = useState<SubtaskMap>(loadStoredSubtasks);
  const [subtaskDrafts, setSubtaskDrafts] = useState<Record<string, string>>({});
  const [quickAddTitle, setQuickAddTitle] = useState('');
  const [quickAddPriority, setQuickAddPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [completedCalIds, setCompletedCalIds] = useState<Record<string, boolean>>({});
  const [taskService] = useState(() => new TaskService());

  const { deleteEvent } = useCalendarEventManager();
  const calendarEvents = useCalendarStore((s) => s.events);
  const addCalendarEvent = useCalendarStore((s) => s.addEvent);
  const deleteMultipleCalendarEvents = useCalendarStore((s) => s.deleteMultipleEvents);

  useEffect(() => {
    try {
      localStorage.setItem(SUBTASKS_STORAGE_KEY, JSON.stringify(subtasksByTask));
    } catch {
      // ignore storage errors
    }
  }, [subtasksByTask]);

  const loadTasks = useCallback(async () => {
    try {
      setIsLoading(true);
      const storedTasks = await taskService.getTasks();
      const existingCalIds = new Set(
        storedTasks.map((t) => t.relatedCalendarEventId || t.relatedEventId).filter(Boolean)
      );
      const calendarDerived: Task[] = (calendarEvents || [])
        .filter((evt) => evt?.id && !existingCalIds.has(evt.id))
        .slice(0, 40)
        .map((evt) => ({
          id: `cal_${evt.id}`,
          title: evt.title,
          description: evt.description || (evt.location ? `Location: ${evt.location}` : 'Scheduled calendar item'),
          priority: ((evt as any).priority || 'medium') as any,
          status: 'todo',
          dueDate: new Date(evt.start) as any,
          source: 'google',
          relatedCalendarEventId: evt.id,
          relatedEventId: evt.id,
          tags: ['calendar'],
          createdAt: new Date() as any,
          updatedAt: new Date() as any,
          metadata: { source: 'auto' },
        }));
      setTasks([...storedTasks, ...calendarDerived]);
    } catch (error) {
      console.error('❌ TasksPage: Failed to load tasks:', error);
      toast.error('Failed to load tasks');
    } finally {
      setIsLoading(false);
    }
  }, [taskService, calendarEvents]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const workTasks = useMemo(() => tasks.filter((t) => !isPersonalHabitReminder(t)), [tasks]);
  const personalTasks = useMemo(() => tasks.filter((t) => isPersonalHabitReminder(t)), [tasks]);

  const categoryCounts: Record<CategoryKey, number> = useMemo(() => {
    const threeDays = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    return {
      work: workTasks.length,
      'from-emails': workTasks.filter((t) => !!t.sourceEmail || t.metadata?.source === 'email').length,
      'high-priority': workTasks.filter((t) => t.priority === 'high').length,
      'due-soon': workTasks.filter((t) => {
        const due = normalizeStaleYearDate(t.dueDate as any);
        return due ? due <= threeDays : false;
      }).length,
      personal: personalTasks.length,
      all: tasks.length,
    };
  }, [tasks, workTasks, personalTasks]);

  const filteredTasks = useMemo(() => {
    const threeDays = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    return tasks.filter((task) => {
      const isPersonal = isPersonalHabitReminder(task);
      let categoryMatch = true;
      switch (selectedCategory) {
        case 'work':
          categoryMatch = !isPersonal;
          break;
        case 'from-emails':
          categoryMatch = !isPersonal && (!!task.sourceEmail || task.metadata?.source === 'email');
          break;
        case 'high-priority':
          categoryMatch = !isPersonal && task.priority === 'high';
          break;
        case 'due-soon': {
          const due = normalizeStaleYearDate(task.dueDate as any);
          categoryMatch = !isPersonal && (due ? due <= threeDays : false);
          break;
        }
        case 'personal':
          categoryMatch = isPersonal;
          break;
        case 'all':
          categoryMatch = true;
          break;
      }

      const q = searchQuery.trim().toLowerCase();
      const subMatches = (subtasksByTask[task.id] || []).some((st) => st.title.toLowerCase().includes(q));
      const searchMatch =
        !q ||
        task.title.toLowerCase().includes(q) ||
        task.description?.toLowerCase().includes(q) ||
        task.metadata?.caseNumber?.toLowerCase().includes(q) ||
        task.metadata?.clientName?.toLowerCase().includes(q) ||
        subMatches;

      return categoryMatch && searchMatch;
    });
  }, [tasks, selectedCategory, searchQuery, subtasksByTask]);

  const deleteTasksAndSyncedEvents = async (idsToDelete: string[]) => {
    const idSet = new Set(idsToDelete);
    const targets = tasks.filter((t) => idSet.has(t.id));
    const calEventIds: string[] = [];

    for (const t of targets) {
      if (t.id.startsWith('cal_')) {
        calEventIds.push(t.id.slice(4));
      } else {
        await taskService.deleteTask(t.id);
        const relId = t.relatedCalendarEventId || t.relatedEventId;
        if (relId) calEventIds.push(relId);
      }
    }

    if (calEventIds.length > 0) {
      deleteMultipleCalendarEvents(calEventIds);
    }

    setTasks((prev) => prev.filter((t) => !idSet.has(t.id)));
    setSelectedTaskIds((prev) => prev.filter((id) => !idSet.has(id)));
  };

  const handleTaskDelete = async (taskId: string) => {
    try {
      await deleteTasksAndSyncedEvents([taskId]);
      toast.success('Item deleted and synced with Calendar');
    } catch (error) {
      console.error('Failed to delete task:', error);
      toast.error('Failed to delete item');
    }
  };

  const handleBulkDeleteTasks = async () => {
    if (selectedTaskIds.length === 0) return;
    const count = selectedTaskIds.length;
    try {
      await deleteTasksAndSyncedEvents(selectedTaskIds);
      toast.success(`Deleted ${count} item${count === 1 ? '' : 's'} (synced with Calendar)`);
    } catch (error) {
      console.error('Failed to bulk delete tasks:', error);
      toast.error('Failed to delete selected items');
    }
  };

  const toggleSelectTask = (taskId: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleQuickAddWorkProduct = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const title = quickAddTitle.trim();
    if (!title) return;
    try {
      const newTask = await taskService.createTask({
        title,
        description: 'Work product item ready for Agent HQ execution or subtask breakdown.',
        priority: quickAddPriority,
        status: 'todo',
        source: 'custom',
        tags: ['work-product'],
        metadata: { source: 'manual' },
      });
      setTasks((prev) => [newTask, ...prev]);
      setQuickAddTitle('');
      setSelectedCategory('work');
      setExpandedSubtaskCards((prev) => ({ ...prev, [newTask.id]: true }));
      toast.success(`Added work product: "${title}"`);
    } catch (error) {
      console.error('Failed to create work product:', error);
      toast.error('Failed to create work product');
    }
  };

  const handleTaskCreateFallback = async () => {
    const newTask = await taskService.createTask({
      title: 'New Work Product',
      description: 'Deliverable item ready for subtask breakdown.',
      priority: 'medium',
      status: 'todo',
      source: 'custom',
      tags: ['work-product'],
      metadata: { source: 'manual' },
    });
    setTasks((prev) => [newTask, ...prev]);
    setExpandedSubtaskCards((prev) => ({ ...prev, [newTask.id]: true }));
    toast.success('Work product created');
  };

  const handleAddSubtask = (taskId: string) => {
    const text = (subtaskDrafts[taskId] || '').trim();
    if (!text) return;
    const item: InlineSubtask = {
      id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: text,
      done: false,
    };
    setSubtasksByTask((prev) => ({
      ...prev,
      [taskId]: [...(prev[taskId] || []), item],
    }));
    setSubtaskDrafts((prev) => ({ ...prev, [taskId]: '' }));
    setExpandedSubtaskCards((prev) => ({ ...prev, [taskId]: true }));
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    setSubtasksByTask((prev) => ({
      ...prev,
      [taskId]: (prev[taskId] || []).map((st) =>
        st.id === subtaskId ? { ...st, done: !st.done } : st
      ),
    }));
  };

  const handleDeleteSubtask = (taskId: string, subtaskId: string) => {
    setSubtasksByTask((prev) => ({
      ...prev,
      [taskId]: (prev[taskId] || []).filter((st) => st.id !== subtaskId),
    }));
  };

  const handleToggleTaskDone = async (task: Task) => {
    if (task.id.startsWith('cal_')) {
      setCompletedCalIds((prev) => ({ ...prev, [task.id]: !prev[task.id] }));
      return;
    }
    const nextStatus = task.status === 'completed' ? 'todo' : 'completed';
    try {
      await taskService.updateTask(task.id, { status: nextStatus });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    } catch {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    }
  };

  const dispatchToAgentHQ = (prompt: string) => {
    try {
      sessionStorage.setItem('sutraflow_pending_hq_prompt', prompt);
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
    navigate('/hq');
  };

  const getPriorityBadge = (priority?: string) => {
    switch (priority) {
      case 'high':
        return 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20';
      case 'medium':
        return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20';
      case 'low':
        return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-100/60 dark:bg-transparent flex items-center justify-center py-16">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mx-auto" />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Loading Work Products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/60 dark:bg-transparent">
      <div className="container mx-auto px-4 py-6 max-w-7xl space-y-5">
        {/* Executive Header Bar — Matches DashboardPage.tsx */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Work Products & Tasks
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {categoryCounts.work} Active Work Products
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Executable deliverables with inline subtasks — personal &amp; habit reminders are filtered out automatically.
            </p>
          </div>

          {/* Right Telemetry Pills + Mode Switch — Matches DashboardPage.tsx */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedCategory('work')}
              className={cn(
                DASHBOARD_PILL_CLASS,
                'cursor-pointer hover:border-indigo-400/70',
                selectedCategory === 'work' && 'ring-1 ring-indigo-500/35 border-indigo-400/70'
              )}
            >
              <Briefcase className="w-3.5 h-3.5 text-indigo-500" />
              <span className="font-bold text-slate-800 dark:text-slate-200">{categoryCounts.work}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Work Products</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedCategory('due-soon')}
              className={cn(
                DASHBOARD_PILL_CLASS,
                'cursor-pointer hover:border-amber-400/70',
                selectedCategory === 'due-soon' && 'ring-1 ring-amber-500/35 border-amber-400/70'
              )}
            >
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span className="font-bold text-slate-800 dark:text-slate-200">{categoryCounts['due-soon']}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Due Soon</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedCategory('personal')}
              className={cn(
                DASHBOARD_PILL_CLASS,
                'cursor-pointer hover:border-rose-400/70',
                selectedCategory === 'personal' && 'ring-1 ring-rose-500/35 border-rose-400/70'
              )}
              title="Personal & lifestyle calendar reminders kept separate from Work Products"
            >
              <Heart className="w-3.5 h-3.5 text-rose-500" />
              <span className="font-bold text-slate-800 dark:text-slate-200">{categoryCounts.personal}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Personal</span>
            </button>

            <div className="flex items-center gap-1 bg-white dark:bg-slate-900/90 border border-slate-300/70 dark:border-slate-700/70 rounded-xl p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setViewMode('overview')}
                className={cn(
                  'h-7 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer',
                  viewMode === 'overview'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode('database')}
                className={cn(
                  'h-7 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer',
                  viewMode === 'database'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <Database className="h-3.5 w-3.5" />
                Table
              </button>
            </div>

            <Button
              onClick={() => setShowCalendarModal(true)}
              variant="outline"
              size="sm"
              className="h-9 px-3 rounded-xl font-semibold text-xs border-slate-300/70 dark:border-slate-700 bg-white dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <CalendarPlus className="h-3.5 w-3.5 mr-1.5 text-indigo-500" />
              New Event
            </Button>
          </div>
        </div>

        {viewMode === 'database' ? (
          <AdvancedTaskDatabaseView
            tasks={filteredTasks}
            calendarEvents={calendarEvents as any}
            onTaskUpdate={loadTasks}
            onTaskDelete={handleTaskDelete}
            onTaskCreate={handleTaskCreateFallback}
            onEventView={() => setShowCalendarModal(true)}
          />
        ) : (
          /* Main Sculpted Work Products Panel — Matches Dashboard Cards */
          <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-[0_10px_24px_-6px_rgba(15,23,42,0.10),0_4px_10px_-2px_rgba(15,23,42,0.05)] dark:shadow-[0_12px_28px_-6px_rgba(0,0,0,0.55)] overflow-hidden">
            {/* Top Toolbar: Tabs + Search */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {(Object.keys(taskCategories) as CategoryKey[]).map((key) => {
                  const category = taskCategories[key];
                  const active = selectedCategory === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedCategory(key)}
                      className={cn(
                        'inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-xs rounded-full h-8 px-3 transition-all cursor-pointer',
                        active
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                          : 'bg-slate-100/90 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                      )}
                    >
                      {category.icon}
                      <span>{category.title}</span>
                      <span
                        className={cn(
                          'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full',
                          active
                            ? 'bg-white/20 dark:bg-slate-900/15'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                        )}
                      >
                        {categoryCounts[key]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-72 shrink-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <Input
                  placeholder="Search work products or subtasks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs rounded-xl bg-slate-50/90 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800"
                />
              </div>
            </div>

            {/* Inline Quick-Add Work Product Bar */}
            {selectedCategory !== 'personal' && (
              <form
                onSubmit={handleQuickAddWorkProduct}
                className="px-4 py-3 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <div className="relative flex-1">
                  <Plus className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-indigo-500" />
                  <Input
                    value={quickAddTitle}
                    onChange={(e) => setQuickAddTitle(e.target.value)}
                    placeholder="Add a work product (e.g., Draft MSC Brief — Escobar ADJ17848859) and press Enter..."
                    className="pl-8 h-9 text-xs rounded-xl bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800"
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={quickAddPriority}
                    onChange={(e) => setQuickAddPriority(e.target.value as 'high' | 'medium' | 'low')}
                    aria-label="Work product priority"
                    className="h-9 px-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    <option value="high">High Priority</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!quickAddTitle.trim()}
                    className="h-9 px-3.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Add Work Product
                  </Button>
                </div>
              </form>
            )}

            {/* Personal tab notice */}
            {selectedCategory === 'personal' && (
              <div className="px-4 py-2.5 bg-rose-50/50 dark:bg-rose-950/20 border-b border-rose-100 dark:border-rose-900/30 flex items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300">
                <span className="flex items-center gap-2">
                  <Heart className="h-3.5 w-3.5 shrink-0" />
                  Personal &amp; lifestyle reminders from your Calendar live here so your Work Products queue stays focused.
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/calendar')}
                  className="font-semibold underline underline-offset-2 hover:text-rose-900 dark:hover:text-rose-100 shrink-0 cursor-pointer"
                >
                  Open Calendar
                </button>
              </div>
            )}

            {/* Task List Body */}
            <div className="p-4">
              {filteredTasks.length > 0 && (
                <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800/80">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={
                        filteredTasks.length > 0 &&
                        filteredTasks.every((t) => selectedTaskIds.includes(t.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedTaskIds(filteredTasks.map((t) => t.id));
                        } else {
                          setSelectedTaskIds([]);
                        }
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span>
                      {selectedTaskIds.length > 0
                        ? `${selectedTaskIds.length} of ${filteredTasks.length} selected`
                        : `Select All (${filteredTasks.length})`}
                    </span>
                  </label>
                  {selectedTaskIds.length > 0 && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedTaskIds([])}
                        className="h-7 text-xs text-slate-500"
                      >
                        Clear
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={handleBulkDeleteTasks}
                        className="h-7 text-xs bg-red-600 hover:bg-red-700 text-white gap-1.5 font-semibold"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete ({selectedTaskIds.length})
                      </Button>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                {filteredTasks.length === 0 ? (
                  <div className="text-center py-12 text-slate-500">
                    <Briefcase className="h-9 w-9 mx-auto mb-3 opacity-35 text-slate-400" />
                    <p className="text-sm text-slate-700 dark:text-slate-200 font-semibold">
                      {selectedCategory === 'personal'
                        ? 'No personal or habit reminders found'
                        : 'All clear — no work products match this view'}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {selectedCategory === 'personal'
                        ? 'Health, fasting, and exercise events from Calendar appear here automatically.'
                        : 'Type a deliverable in the Quick-Add bar above to start a Work Product with inline subtasks.'}
                    </p>
                  </div>
                ) : (
                  (() => {
                    type TaskEntry =
                      | { kind: 'group'; key: string; title: string; items: Array<{ task: Task; cleanTitle: string }> }
                      | { kind: 'single'; task: Task };

                    const groupBuckets = new Map<string, { title: string; items: Array<{ task: Task; cleanTitle: string }> }>();
                    const taskToGroupKey = new Map<string, string>();

                    for (const t of filteredTasks) {
                      const info = extractCaseGroupInfo(t);
                      if (info) {
                        const existing = groupBuckets.get(info.key);
                        if (existing) {
                          if (info.displayName.length > existing.title.length) {
                            existing.title = info.displayName;
                          }
                          existing.items.push({ task: t, cleanTitle: info.cleanSubtaskTitle });
                        } else {
                          groupBuckets.set(info.key, {
                            title: info.displayName,
                            items: [{ task: t, cleanTitle: info.cleanSubtaskTitle }],
                          });
                        }
                        taskToGroupKey.set(t.id, info.key);
                      }
                    }

                    const entries: TaskEntry[] = [];
                    const emittedGroups = new Set<string>();
                    for (const t of filteredTasks) {
                      const gKey = taskToGroupKey.get(t.id);
                      if (gKey) {
                        const bucket = groupBuckets.get(gKey);
                        if (bucket && bucket.items.length >= 2) {
                          if (!emittedGroups.has(gKey)) {
                            emittedGroups.add(gKey);
                            entries.push({ kind: 'group', key: gKey, title: bucket.title, items: bucket.items });
                          }
                          continue;
                        }
                      }
                      entries.push({ kind: 'single', task: t });
                    }

                    const handleSyncGroupToCalendar = (
                      groupTitle: string,
                      groupItems: Array<{ task: Task; cleanTitle: string }>
                    ) => {
                      let synced = 0;
                      for (const { task: sub, cleanTitle } of groupItems) {
                        const start =
                          normalizeStaleYearDate(sub.dueDate as any) ||
                          new Date(Date.now() + 24 * 60 * 60 * 1000);
                        start.setHours(9, 0, 0, 0);
                        const end = new Date(start.getTime() + 60 * 60 * 1000);
                        addCalendarEvent({
                          title: `${cleanTitle} — ${groupTitle}`,
                          description: sub.description || `Work product task for ${groupTitle}`,
                          start,
                          end,
                          allDay: false,
                          sourceId: 'tasks',
                          taskId: sub.id,
                          tags: ['sub-agent', 'case-task'],
                          createdAt: new Date(),
                          updatedAt: new Date(),
                        });
                        synced++;
                      }
                      toast.success(
                        `Synced ${synced} deadline${synced === 1 ? '' : 's'} for "${groupTitle}" to Calendar`,
                        {
                          action: { label: 'Open Calendar', onClick: () => navigate('/calendar') },
                        }
                      );
                    };

                    const handleRunGroupHierarchy = (
                      groupTitle: string,
                      groupItems: Array<{ task: Task; cleanTitle: string }>
                    ) => {
                      const subList = groupItems
                        .map(({ task: sub, cleanTitle }, idx) => {
                          const role = inferSubAgentRole(sub).label;
                          const due = normalizeStaleYearDate(sub.dueDate as any)?.toLocaleDateString() || 'TBD';
                          return `${idx + 1}. [${role}] ${cleanTitle} (Due: ${due}) — ${sub.description || ''}`;
                        })
                        .join('\n');
                      const prompt = `Orchestrate Sub-Agent Hierarchy for Work Product Group: "${groupTitle}".\n\nSubtasks to execute:\n${subList}\n\nProduce a unified deliverable package, verify all dates/deadlines, and post the consolidated Review Card to Dashboard Deliverables.`;
                      dispatchToAgentHQ(prompt);
                    };

                    return entries.map((entry) => {
                      if (entry.kind === 'group') {
                        const isCollapsed = Boolean(collapsedGroups[entry.key]);
                        const doneCount = entry.items.filter(({ task: t }) => t.status === 'completed').length;
                        const totalCount = entry.items.length;
                        const allGroupSelected = entry.items.every(({ task: t }) =>
                          selectedTaskIds.includes(t.id)
                        );

                        return (
                          <div
                            key={`group-${entry.key}`}
                            className="rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-gradient-to-b from-indigo-50/40 via-white to-white dark:from-indigo-950/20 dark:via-slate-900/90 dark:to-slate-900/90 shadow-xs overflow-hidden"
                          >
                            {/* Parent Matter / Project Header */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 border-b border-indigo-100/80 dark:border-indigo-500/20">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={allGroupSelected}
                                  onChange={(e) => {
                                    const ids = entry.items.map(({ task: t }) => t.id);
                                    if (e.target.checked) {
                                      setSelectedTaskIds((prev) => Array.from(new Set([...prev, ...ids])));
                                    } else {
                                      setSelectedTaskIds((prev) => prev.filter((id) => !ids.includes(id)));
                                    }
                                  }}
                                  aria-label={`Select all subtasks for ${entry.title}`}
                                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCollapsedGroups((prev) => ({ ...prev, [entry.key]: !prev[entry.key] }))
                                  }
                                  className="p-1 rounded-lg hover:bg-indigo-100/70 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 cursor-pointer"
                                >
                                  {isCollapsed ? (
                                    <ChevronRight className="h-4 w-4" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
                                </button>
                                <div className="h-8 w-8 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                  <FolderKanban className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center flex-wrap gap-2">
                                    <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                      {entry.title}
                                    </h3>
                                    <Badge
                                      variant="outline"
                                      className="text-[11px] bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30"
                                    >
                                      {doneCount}/{totalCount} actions
                                    </Badge>
                                  </div>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Matter Group · {totalCount} coordinated work products
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleSyncGroupToCalendar(entry.title, entry.items)}
                                  className="h-8 text-xs gap-1.5 rounded-xl border-slate-200 dark:border-slate-700"
                                >
                                  <CalendarPlus className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                                  Sync Calendar
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => handleRunGroupHierarchy(entry.title, entry.items)}
                                  className="bg-slate-900 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs h-8 rounded-xl gap-1.5 font-semibold shadow-xs"
                                >
                                  <Zap className="h-3.5 w-3.5" />
                                  Run All ({totalCount})
                                </Button>
                              </div>
                            </div>

                            {!isCollapsed && (
                              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 pl-5 sm:pl-9 pr-3 py-1">
                                {entry.items.map(({ task, cleanTitle }) => {
                                  const isSelected = selectedTaskIds.includes(task.id);
                                  const role = inferSubAgentRole(task);
                                  const normalizedDue = normalizeStaleYearDate(task.dueDate as any);
                                  return (
                                    <div
                                      key={task.id}
                                      className={cn(
                                        'flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-2.5 px-2.5 rounded-lg transition-colors',
                                        isSelected
                                          ? 'bg-indigo-50/50 dark:bg-indigo-950/30'
                                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-900/50'
                                      )}
                                    >
                                      <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                        <input
                                          type="checkbox"
                                          checked={isSelected}
                                          onChange={() => toggleSelectTask(task.id)}
                                          aria-label={`Select ${cleanTitle}`}
                                          className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                                        />
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center flex-wrap gap-1.5">
                                            <span className="font-semibold text-xs text-slate-800 dark:text-slate-100">
                                              {cleanTitle}
                                            </span>
                                            <span
                                              className={cn(
                                                'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border',
                                                role.colorClass
                                              )}
                                            >
                                              <Bot className="h-2.5 w-2.5" />
                                              {role.label}
                                            </span>
                                            {task.priority && (
                                              <span
                                                className={cn(
                                                  'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                                                  getPriorityBadge(task.priority)
                                                )}
                                              >
                                                {task.priority}
                                              </span>
                                            )}
                                            {normalizedDue && (
                                              <span className="inline-flex items-center text-[11px] text-slate-400 ml-1">
                                                <Clock className="h-3 w-3 mr-1" />
                                                Due: {normalizedDue.toLocaleDateString()}
                                              </span>
                                            )}
                                          </div>
                                          {task.description && (
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                                              {task.description}
                                            </p>
                                          )}
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-1.5 shrink-0 pl-6 sm:pl-0">
                                        <Button
                                          size="sm"
                                          onClick={() => {
                                            const pack = domainPackRegistry.resolveEffectivePack(
                                              `${task.title} ${task.description || ''}`
                                            );
                                            const prompt = `[${role.label}] Execute work product "${cleanTitle}" for "${entry.title}".\nDetails: ${task.description || 'N/A'}\nDue Date: ${normalizedDue ? normalizedDue.toLocaleDateString() : 'N/A'}\nDomain Pack: ${pack.name}\n\nProduce the verified deliverable and update the tracker.`;
                                            dispatchToAgentHQ(prompt);
                                          }}
                                          className="bg-slate-900 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-[11px] h-7 px-2.5 rounded-lg gap-1 font-semibold"
                                        >
                                          <Zap className="h-3 w-3" />
                                          Run
                                        </Button>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => handleTaskDelete(task.id)}
                                          className="text-red-600 hover:bg-red-50 hover:border-red-200 h-7 px-2 rounded-lg"
                                          title="Delete item"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </Button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      }

                      // Standalone Single Task Card — with Inline Subtasks inside the single item!
                      const task = entry.task;
                      const isPersonal = isPersonalHabitReminder(task);
                      const isSelected = selectedTaskIds.includes(task.id);
                      const isDone =
                        task.status === 'completed' || Boolean(completedCalIds[task.id]);
                      const normalizedDue = normalizeStaleYearDate(task.dueDate as any);
                      const subtasks = subtasksByTask[task.id] || [];
                      const doneSubtasks = subtasks.filter((st) => st.done).length;
                      const isSubtasksOpen = Boolean(expandedSubtaskCards[task.id]);
                      const pct =
                        subtasks.length > 0
                          ? Math.round((doneSubtasks / subtasks.length) * 100)
                          : 0;

                      return (
                        <div
                          key={task.id}
                          className={cn(
                            'rounded-2xl border transition-all overflow-hidden',
                            isSelected
                              ? 'border-indigo-400/70 bg-indigo-50/35 dark:bg-indigo-950/20'
                              : isPersonal
                              ? 'border-rose-200/60 dark:border-rose-900/40 bg-rose-50/15 dark:bg-slate-900/60 hover:border-rose-300/80'
                              : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm'
                          )}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 p-4">
                            <div className="flex items-start gap-3 flex-1 min-w-0">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelectTask(task.id)}
                                aria-label={`Select ${task.title}`}
                                className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                              />

                              <button
                                type="button"
                                onClick={() => handleToggleTaskDone(task)}
                                title={isDone ? 'Mark as open' : 'Mark as complete'}
                                className="mt-0.5 text-slate-400 hover:text-emerald-600 transition-colors shrink-0 cursor-pointer"
                              >
                                {isDone ? (
                                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" />
                                ) : (
                                  <Circle className="h-4.5 w-4.5" />
                                )}
                              </button>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center flex-wrap gap-2">
                                  <h3
                                    className={cn(
                                      'font-bold text-sm leading-snug',
                                      isDone
                                        ? 'line-through text-slate-400 dark:text-slate-500'
                                        : 'text-slate-900 dark:text-white'
                                    )}
                                  >
                                    {task.title}
                                  </h3>

                                  {isPersonal ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20">
                                      <Heart className="h-2.5 w-2.5" />
                                      Personal / Habit
                                    </span>
                                  ) : (
                                    task.priority && (
                                      <span
                                        className={cn(
                                          'px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize',
                                          getPriorityBadge(task.priority)
                                        )}
                                      >
                                        {task.priority}
                                      </span>
                                    )
                                  )}

                                  {(task.sourceEmail ||
                                    task.metadata?.source === 'email' ||
                                    task.relatedCalendarEventId ||
                                    task.source === 'google') && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                                      {task.sourceEmail || task.metadata?.source === 'email' ? (
                                        <>
                                          <Mail className="h-2.5 w-2.5" />
                                          email
                                        </>
                                      ) : (
                                        <>
                                          <Calendar className="h-2.5 w-2.5" />
                                          calendar
                                        </>
                                      )}
                                    </span>
                                  )}
                                </div>

                                {task.description && (
                                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                                    {task.description}
                                  </p>
                                )}

                                <div className="flex items-center flex-wrap gap-3 text-[11px] text-slate-400 mt-2">
                                  {normalizedDue && (
                                    <span className="inline-flex items-center font-medium text-slate-500 dark:text-slate-400">
                                      <Clock className="h-3 w-3 mr-1" />
                                      Due: {normalizedDue.toLocaleDateString()}
                                    </span>
                                  )}
                                  {task.metadata?.caseNumber && (
                                    <span className="inline-flex items-center">
                                      <FileText className="h-3 w-3 mr-1" />
                                      {task.metadata.caseNumber}
                                    </span>
                                  )}
                                  {task.metadata?.clientName && (
                                    <span className="inline-flex items-center">
                                      <User className="h-3 w-3 mr-1" />
                                      {task.metadata.clientName}
                                    </span>
                                  )}

                                  {/* Inline Subtasks Toggle Pill inside the Single Item */}
                                  {!isPersonal && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedSubtaskCards((prev) => ({
                                          ...prev,
                                          [task.id]: !prev[task.id],
                                        }))
                                      }
                                      className={cn(
                                        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer border',
                                        subtasks.length > 0
                                          ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-500/30 hover:bg-indigo-100/70'
                                          : 'bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:bg-slate-200/70'
                                      )}
                                    >
                                      {isSubtasksOpen ? (
                                        <ChevronDown className="h-3 w-3" />
                                      ) : (
                                        <ChevronRight className="h-3 w-3" />
                                      )}
                                      <ListChecks className="h-3 w-3" />
                                      {subtasks.length > 0
                                        ? `${doneSubtasks}/${subtasks.length} Subtasks`
                                        : 'Add Subtasks'}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                              {!isPersonal ? (
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    const pack = domainPackRegistry.resolveEffectivePack(
                                      `${task.title} ${task.description || ''}`
                                    );
                                    const remainingSubtasks = subtasks.filter((st) => !st.done);
                                    const subtaskBlock =
                                      remainingSubtasks.length > 0
                                        ? `\n\nRemaining Subtasks to complete:\n${remainingSubtasks
                                            .map((st, idx) => `${idx + 1}. ${st.title}`)
                                            .join('\n')}`
                                        : '';
                                    const prompt =
                                      pack.id === 'legal-sovereign'
                                        ? `Execute work product: "${task.title}".\nDetails: ${task.description || 'N/A'}\nCase Number: ${task.metadata?.caseNumber || 'N/A'}\nClient: ${task.metadata?.clientName || 'N/A'}\nDue Date: ${normalizedDue ? normalizedDue.toLocaleDateString() : 'N/A'}${subtaskBlock}\n\nInspect relevant Vault & Drive files, produce the verified deliverable, and summarize next steps.`
                                        : `Execute work product: "${task.title}" (Domain Pack: ${pack.name}).\nDetails: ${task.description || 'N/A'}\nDue Date: ${normalizedDue ? normalizedDue.toLocaleDateString() : 'N/A'}${subtaskBlock}\n\nInspect relevant Vault & Drive files, produce a concrete deliverable or action checklist, and summarize next steps.`;
                                    dispatchToAgentHQ(prompt);
                                  }}
                                  className="bg-slate-900 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs h-8 px-3 rounded-xl gap-1.5 font-semibold shadow-xs"
                                >
                                  <Zap className="h-3 w-3" />
                                  Execute with Agent
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => navigate('/calendar')}
                                  className="h-8 px-2.5 rounded-xl text-xs border-slate-200 dark:border-slate-700"
                                >
                                  <Calendar className="h-3 w-3 mr-1 text-rose-500" />
                                  Calendar
                                </Button>
                              )}

                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleTaskDelete(task.id)}
                                className="text-red-600 hover:bg-red-50 hover:border-red-200 dark:hover:bg-red-950/30 text-xs h-8 px-2.5 rounded-xl border-slate-200 dark:border-slate-700"
                                title="Delete item"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>

                          {/* Expandable Inline Subtasks Drawer inside the single Work Product card */}
                          {!isPersonal && isSubtasksOpen && (
                            <div className="px-4 pb-3.5 pt-2.5 bg-slate-50/80 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
                              {subtasks.length > 0 && (
                                <div className="flex items-center gap-2.5">
                                  <div className="flex-1 h-1.5 rounded-full bg-slate-200/90 dark:bg-slate-800 overflow-hidden">
                                    <div
                                      className="h-full bg-emerald-500 transition-all duration-300 rounded-full"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
                                    {doneSubtasks}/{subtasks.length} ({pct}%)
                                  </span>
                                </div>
                              )}

                              {subtasks.length > 0 && (
                                <div className="space-y-1">
                                  {subtasks.map((st) => (
                                    <div
                                      key={st.id}
                                      className="group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900/90 border border-slate-200/70 dark:border-slate-800"
                                    >
                                      <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={st.done}
                                          onChange={() => handleToggleSubtask(task.id, st.id)}
                                          className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                                        />
                                        <span
                                          className={cn(
                                            'text-xs truncate',
                                            st.done
                                              ? 'line-through text-slate-400 dark:text-slate-500'
                                              : 'text-slate-700 dark:text-slate-200 font-medium'
                                          )}
                                        >
                                          {st.title}
                                        </span>
                                      </label>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteSubtask(task.id, st.id)}
                                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-opacity cursor-pointer"
                                        title="Remove subtask"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Inline Add Subtask Row */}
                              <div className="flex items-center gap-2">
                                <Input
                                  value={subtaskDrafts[task.id] || ''}
                                  onChange={(e) =>
                                    setSubtaskDrafts((prev) => ({
                                      ...prev,
                                      [task.id]: e.target.value,
                                    }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleAddSubtask(task.id);
                                    }
                                  }}
                                  placeholder="Add a subtask step (press Enter)..."
                                  className="h-8 text-xs rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleAddSubtask(task.id)}
                                  disabled={!(subtaskDrafts[task.id] || '').trim()}
                                  className="h-8 px-2.5 rounded-xl text-xs font-semibold shrink-0"
                                >
                                  <Plus className="h-3.5 w-3.5 mr-1" />
                                  Add
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    });
                  })()
                )}
              </div>
            </div>
          </div>
        )}

        {/* Floating Bottom Bulk Action Bar */}
        {selectedTaskIds.length > 0 && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl shadow-slate-900/25 dark:shadow-black/60 border border-slate-200 dark:border-slate-700 px-4 py-2.5 flex items-center gap-2.5 z-[9990] whitespace-nowrap">
            <Badge
              variant="secondary"
              className="text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200 border border-indigo-200/70 dark:border-indigo-500/30"
            >
              {selectedTaskIds.length} selected
            </Badge>
            <Button
              size="sm"
              variant="destructive"
              onClick={handleBulkDeleteTasks}
              className="gap-1.5 bg-red-600 hover:bg-red-700 text-white font-semibold h-8 rounded-xl"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete ({selectedTaskIds.length})
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedTaskIds([])}
              className="h-8 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white gap-1"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </Button>
          </div>
        )}

        {/* Enhanced Calendar Event Modal */}
        {showCalendarModal && (
          <EnhancedCalendarEventModal
            isOpen={true}
            event={
              selectedEvent
                ? {
                    ...selectedEvent,
                    date: dayjs(selectedEvent.startDate || new Date()),
                    createdAt: dayjs(),
                    updatedAt: dayjs(),
                  }
                : undefined
            }
            onClose={() => {
              setShowCalendarModal(false);
              setSelectedEvent(null);
            }}
            onSave={async () => {
              setShowCalendarModal(false);
              setSelectedEvent(null);
              toast.success('Calendar event saved successfully');
            }}
            onDelete={
              selectedEvent
                ? async () => {
                    await deleteEvent(selectedEvent.id);
                    setShowCalendarModal(false);
                    setSelectedEvent(null);
                    toast.success('Calendar event deleted successfully');
                  }
                : undefined
            }
          />
        )}
      </div>
    </div>
  );
}
