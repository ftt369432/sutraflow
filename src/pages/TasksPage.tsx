import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { 
  Search, 
  Filter, 
  Plus, 
  Calendar, 
  CheckSquare, 
  Clock, 
  Mail, 
  Zap, 
  Target, 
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
  Bot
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
  if (task.metadata?.clientName && String(task.metadata.clientName).trim()) {
    const displayName = String(task.metadata.clientName).trim();
    return {
      key: displayName.toLowerCase().replace(/\s+v\..*$/, '').replace(/\s+case$/i, '').replace(/[^a-z0-9]/g, ''),
      displayName,
      cleanSubtaskTitle: task.title,
    };
  }
  // Match "Action — Troy Manuel v. Ridgeview" or "Action — Troy Manuel Case"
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

// Task categories
const taskCategories = {
  all: { title: 'All', icon: <CheckSquare className="h-4 w-4" /> },
  'auto-created': { title: 'Auto-Created', icon: <Zap className="h-4 w-4" /> },
  'from-emails': { title: 'From Emails', icon: <Mail className="h-4 w-4" /> },
  'calendar-events': { title: 'Calendar Events', icon: <Calendar className="h-4 w-4" /> },
  'high-priority': { title: 'High Priority', icon: <AlertTriangle className="h-4 w-4" /> },
  'due-soon': { title: 'Due Soon', icon: <Clock className="h-4 w-4" /> }
};

export default function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<keyof typeof taskCategories>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [viewMode, setViewMode] = useState<'overview' | 'database'>('overview');
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [taskService] = useState(() => new TaskService());

  const { deleteEvent } = useCalendarEventManager();
  const calendarEvents = useCalendarStore((s) => s.events);
  const addCalendarEvent = useCalendarStore((s) => s.addEvent);
  const deleteMultipleCalendarEvents = useCalendarStore((s) => s.deleteMultipleEvents);

  // Load tasks from TaskService and merge upcoming live Calendar events
  const loadTasks = useCallback(async () => {
    try {
      setIsLoading(true);
      const storedTasks = await taskService.getTasks();
      const existingCalIds = new Set(
        storedTasks.map(t => t.relatedCalendarEventId || t.relatedEventId).filter(Boolean)
      );
      const calendarDerived: Task[] = (calendarEvents || [])
        .filter(evt => evt?.id && !existingCalIds.has(evt.id))
        .slice(0, 30)
        .map(evt => ({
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
          metadata: { source: 'auto' }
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

  // Filter tasks based on category and search
  const filteredTasks = tasks.filter(task => {
    let categoryMatch = true;
    switch (selectedCategory) {
      case 'auto-created':
        categoryMatch = task.metadata?.source === 'auto' || task.source === 'google' || !!task.relatedCalendarEventId || !!task.sourceEmail;
        break;
      case 'from-emails':
        categoryMatch = !!task.sourceEmail || task.metadata?.source === 'email';
        break;
      case 'calendar-events':
        categoryMatch = !!task.relatedCalendarEventId || !!task.relatedEventId;
        break;
      case 'high-priority':
        categoryMatch = task.priority === 'high';
        break;
      case 'due-soon': {
        const threeDays = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
        categoryMatch = task.dueDate ? new Date(task.dueDate) <= threeDays : false;
        break;
      }
    }

    const searchMatch = !searchQuery || 
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.metadata?.caseNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.metadata?.clientName?.toLowerCase().includes(searchQuery.toLowerCase());

    return categoryMatch && searchMatch;
  });

  const categoryCounts: Record<string, number> = {
    all: tasks.length,
    'auto-created': tasks.filter(t => t.metadata?.source === 'auto' || t.source === 'google' || !!t.relatedCalendarEventId || !!t.sourceEmail).length,
    'from-emails': tasks.filter(t => !!t.sourceEmail || t.metadata?.source === 'email').length,
    'calendar-events': tasks.filter(t => !!t.relatedCalendarEventId || !!t.relatedEventId).length,
    'high-priority': tasks.filter(t => t.priority === 'high').length,
    'due-soon': tasks.filter(t => t.dueDate ? new Date(t.dueDate) <= new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) : false).length
  };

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
      toast.success('Task deleted and synced with Calendar');
    } catch (error) {
      console.error('Failed to delete task:', error);
      toast.error('Failed to delete task');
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
      toast.error('Failed to delete selected tasks');
    }
  };

  const toggleSelectTask = (taskId: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleTaskCreate = async () => {
    try {
      const newTask = await taskService.createTask({
        title: 'New Action Task',
        description: 'Autonomous workflow action item.',
        priority: 'medium',
        status: 'todo',
        source: 'custom',
        tags: ['general'],
        metadata: { source: 'manual' }
      });
      setTasks([newTask, ...tasks]);
      toast.success('Task created successfully');
    } catch (error) {
      console.error('Failed to create task:', error);
      toast.error('Failed to create task');
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-700 border border-red-200';
      case 'medium': return 'bg-amber-100 text-amber-700 border border-amber-200';
      case 'low': return 'bg-green-100 text-green-700 border border-green-200';
      default: return 'bg-slate-100 text-slate-700 border border-slate-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-emerald-100 text-emerald-700 border border-emerald-200';
      case 'in-progress': return 'bg-blue-100 text-blue-700 border border-blue-200';
      case 'todo': return 'bg-slate-100 text-slate-700 border border-slate-200';
      default: return 'bg-slate-100 text-slate-700 border border-slate-200';
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-4 space-y-4 text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-600 mx-auto mb-4"></div>
        <p className="text-slate-600">Loading tasks...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-5 md:p-6 space-y-5">
      {/* Header */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500/15 to-cyan-500/15 border border-indigo-500/20 flex items-center justify-center">
              <CheckSquare className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Tasks
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                  <Target className="h-3 w-3 text-indigo-500" />
                  {tasks.length} Total
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Unified action queue synced with Calendar, Email, and Agent HQ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-1">
              <Button
                size="sm"
                variant={viewMode === 'overview' ? 'default' : 'ghost'}
                onClick={() => setViewMode('overview')}
                className={cn(
                  'h-7 px-3 rounded-lg text-xs font-semibold',
                  viewMode === 'overview'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5 mr-1.5" />
                Overview
              </Button>
              <Button
                size="sm"
                variant={viewMode === 'database' ? 'default' : 'ghost'}
                onClick={() => setViewMode('database')}
                className={cn(
                  'h-7 px-3 rounded-lg text-xs font-semibold',
                  viewMode === 'database'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                )}
              >
                <Database className="h-3.5 w-3.5 mr-1.5" />
                Database
              </Button>
            </div>

            <Button
              onClick={handleTaskCreate}
              className="h-9 px-3.5 rounded-xl font-semibold text-xs bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm"
            >
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              New Task
            </Button>

            <Button
              onClick={() => setShowCalendarModal(true)}
              variant="outline"
              className="h-9 px-3.5 rounded-xl font-semibold text-xs border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <CalendarPlus className="h-3.5 w-3.5 mr-1.5 text-indigo-500" />
              New Event
            </Button>
          </div>
        </div>

        {/* Interactive Stats Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => setSelectedCategory('calendar-events')}
            className={cn(
              'text-left p-3.5 rounded-2xl border transition-all bg-white dark:bg-[#0d1322] hover:shadow-md',
              selectedCategory === 'calendar-events'
                ? 'border-indigo-500/50 ring-1 ring-indigo-500/20'
                : 'border-slate-200/80 dark:border-slate-800'
            )}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <Calendar className="h-4 w-4 text-indigo-500" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Calendar Events</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white leading-tight">{categoryCounts['calendar-events']}</p>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory('auto-created')}
            className={cn(
              'text-left p-3.5 rounded-2xl border transition-all bg-white dark:bg-[#0d1322] hover:shadow-md',
              selectedCategory === 'auto-created'
                ? 'border-emerald-500/50 ring-1 ring-emerald-500/20'
                : 'border-emerald-200/70 dark:border-emerald-900/50'
            )}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                <Zap className="h-4 w-4 text-emerald-500" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Automated</p>
                <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 leading-tight">{categoryCounts['auto-created']}</p>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory('from-emails')}
            className={cn(
              'text-left p-3.5 rounded-2xl border transition-all bg-white dark:bg-[#0d1322] hover:shadow-md',
              selectedCategory === 'from-emails'
                ? 'border-blue-500/50 ring-1 ring-blue-500/20'
                : 'border-slate-200/80 dark:border-slate-800'
            )}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                <Mail className="h-4 w-4 text-blue-500" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Email Tasks</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white leading-tight">{categoryCounts['from-emails']}</p>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory('high-priority')}
            className={cn(
              'text-left p-3.5 rounded-2xl border transition-all bg-white dark:bg-[#0d1322] hover:shadow-md',
              selectedCategory === 'high-priority'
                ? 'border-amber-500/50 ring-1 ring-amber-500/20'
                : 'border-amber-200/70 dark:border-amber-900/50'
            )}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">High Priority</p>
                <p className="text-xl font-bold text-amber-600 dark:text-amber-400 leading-tight">{categoryCounts['high-priority']}</p>
              </div>
            </div>
          </button>
        </div>
      </div>

      {viewMode === 'database' ? (
        <AdvancedTaskDatabaseView
          tasks={filteredTasks}
          calendarEvents={calendarEvents as any}
          onTaskUpdate={loadTasks}
          onTaskDelete={handleTaskDelete}
          onTaskCreate={handleTaskCreate}
          onEventView={() => setShowCalendarModal(true)}
        />
      ) : (
        <>
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 p-1.5 bg-slate-100/90 dark:bg-slate-900/80 rounded-xl overflow-x-auto border border-slate-200/80 dark:border-slate-800">
            {Object.entries(taskCategories).map(([key, category]) => (
              <Button
                key={key}
                variant={selectedCategory === key ? "default" : "ghost"}
                size="sm"
                onClick={() => setSelectedCategory(key as keyof typeof taskCategories)}
                className={cn(
                  "flex items-center gap-2 whitespace-nowrap font-medium text-xs rounded-lg h-8 px-3",
                  selectedCategory === key 
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs" 
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                )}
              >
                {category.icon}
                <span>{category.title}</span>
                <span className={cn(
                  "text-[10px] font-semibold px-1.5 py-0.5 rounded-full",
                  selectedCategory === key
                    ? "bg-white/20 dark:bg-slate-900/15"
                    : "bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                )}>
                  {categoryCounts[key]}
                </span>
              </Button>
            ))}
          </div>

          {/* Search and Filters */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search tasks, events, or notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-10 rounded-xl bg-white dark:bg-[#0d1322] border-slate-200 dark:border-slate-800"
              />
            </div>

            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="h-10 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] text-slate-600 dark:text-slate-300"
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
          </div>

          {/* Tasks List */}
          <Card className="rounded-2xl border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0d1322] shadow-xs">
            <CardContent className="p-4">
              {filteredTasks.length > 0 && (
                <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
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
                  <div className="text-center py-10 text-slate-500">
                    <CheckSquare className="h-10 w-10 mx-auto mb-3 opacity-40 text-slate-400" />
                    <p className="text-slate-700 dark:text-slate-200 font-semibold">No tasks found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {tasks.length === 0 
                        ? "No tasks have been created yet. Click 'New Task' to get started."
                        : "Try adjusting your filters or search query"
                      }
                    </p>
                  </div>
                ) : (
                  (() => {
                    // Build Parent Case/Project groups (2+ related tasks collapse into 1 Parent Card with Sub-Agent Subtasks)
                    type TaskEntry =
                      | { kind: 'group'; key: string; title: string; items: Array<{ task: Task; cleanTitle: string }> }
                      | { kind: 'single'; task: Task };

                    const groupBuckets = new Map<string, { title: string; items: Array<{ task: Task; cleanTitle: string }> }>();
                    const groupOrder: string[] = [];
                    const taskToGroupKey = new Map<string, string>();

                    for (const t of filteredTasks) {
                      const info = extractCaseGroupInfo(t);
                      if (info) {
                        const existing = groupBuckets.get(info.key);
                        if (existing) {
                          // Prefer the richer title (e.g. "Troy Manuel v. Ridgeview" over "Troy Manuel")
                          if (info.displayName.length > existing.title.length) {
                            existing.title = info.displayName;
                          }
                          existing.items.push({ task: t, cleanTitle: info.cleanSubtaskTitle });
                        } else {
                          groupBuckets.set(info.key, {
                            title: info.displayName,
                            items: [{ task: t, cleanTitle: info.cleanSubtaskTitle }],
                          });
                          groupOrder.push(info.key);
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

                    const handleSyncGroupToCalendar = (groupTitle: string, groupItems: Array<{ task: Task; cleanTitle: string }>) => {
                      let synced = 0;
                      for (const { task: sub, cleanTitle } of groupItems) {
                        const start = normalizeStaleYearDate(sub.dueDate as any) || new Date(Date.now() + 24 * 60 * 60 * 1000);
                        start.setHours(9, 0, 0, 0);
                        const end = new Date(start.getTime() + 60 * 60 * 1000);
                        addCalendarEvent({
                          title: `${cleanTitle} — ${groupTitle}`,
                          description: sub.description || `Sub-agent task for ${groupTitle}`,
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
                      toast.success(`Synced ${synced} subtask deadline${synced === 1 ? '' : 's'} for "${groupTitle}" to Calendar`, {
                        action: { label: 'Open Calendar', onClick: () => navigate('/calendar') },
                      });
                    };

                    const handleRunGroupHierarchy = (groupTitle: string, groupItems: Array<{ task: Task; cleanTitle: string }>) => {
                      const subList = groupItems
                        .map(({ task: sub, cleanTitle }, idx) => {
                          const role = inferSubAgentRole(sub).label;
                          const due = normalizeStaleYearDate(sub.dueDate as any)?.toLocaleDateString() || 'TBD';
                          return `${idx + 1}. [${role}] ${cleanTitle} (Due: ${due}) — ${sub.description || ''}`;
                        })
                        .join('\n');
                      const prompt = `Orchestrate Sub-Agent Hierarchy for Case/Project: "${groupTitle}".\n\nSubtasks to execute in parallel where independent:\n${subList}\n\nProduce a unified deliverable package, verify all dates/deadlines in 2027 where applicable, and post the consolidated Review Card to Dashboard Deliverables.`;
                      try {
                        sessionStorage.setItem('sutraflow_pending_workbench_prompt', prompt);
                      } catch {}
                      window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
                      navigate('/hq');
                    };

                    return entries.map((entry) => {
                      if (entry.kind === 'group') {
                        const isCollapsed = Boolean(collapsedGroups[entry.key]);
                        const doneCount = entry.items.filter(({ task: t }) => t.status === 'completed').length;
                        const totalCount = entry.items.length;
                        const allGroupSelected = entry.items.every(({ task: t }) => selectedTaskIds.includes(t.id));

                        return (
                          <div
                            key={`group-${entry.key}`}
                            className="rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-gradient-to-b from-indigo-50/40 via-white to-white dark:from-indigo-950/20 dark:via-[#0d1322] dark:to-[#0d1322] shadow-sm overflow-hidden"
                          >
                            {/* Parent Case / Project Header */}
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
                                  {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                </button>
                                <div className="h-8 w-8 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                  <FolderKanban className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center flex-wrap gap-2">
                                    <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                      {entry.title}
                                    </h3>
                                    <Badge variant="outline" className="text-[11px] bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30">
                                      {doneCount}/{totalCount} subtasks
                                    </Badge>
                                  </div>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Sub-Agent Hierarchy · {totalCount} coordinated actions
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleSyncGroupToCalendar(entry.title, entry.items)}
                                  className="h-8 text-xs gap-1.5 border-slate-200 dark:border-slate-700"
                                >
                                  <CalendarPlus className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                                  Sync to Calendar
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => handleRunGroupHierarchy(entry.title, entry.items)}
                                  className="bg-slate-900 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs h-8 gap-1.5 font-semibold shadow-xs"
                                >
                                  <Zap className="h-3.5 w-3.5" />
                                  Run All ({totalCount})
                                </Button>
                              </div>
                            </div>

                            {/* Indented Sub-Agent Subtasks */}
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
                                        isSelected ? 'bg-indigo-50/50 dark:bg-indigo-950/30' : 'hover:bg-slate-50/80 dark:hover:bg-slate-900/50'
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
                                            <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border', role.colorClass)}>
                                              <Bot className="h-2.5 w-2.5" />
                                              {role.label}
                                            </span>
                                            {task.priority && (
                                              <Badge className={cn('text-[10px] py-0', getPriorityColor(task.priority))}>
                                                {task.priority}
                                              </Badge>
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
                                            const pack = domainPackRegistry.resolveEffectivePack(`${task.title} ${task.description || ''}`);
                                            const prompt = `[${role.label}] Execute subtask "${cleanTitle}" for Case/Project "${entry.title}".\nDetails: ${task.description || 'N/A'}\nDue Date: ${normalizedDue ? normalizedDue.toLocaleDateString() : 'N/A'}\nDomain Pack: ${pack.name}\n\nProduce the verified deliverable and update the case tracker.`;
                                            try {
                                              sessionStorage.setItem('sutraflow_pending_workbench_prompt', prompt);
                                            } catch {}
                                            window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
                                            navigate('/workbench');
                                          }}
                                          className="bg-slate-900 hover:bg-indigo-600 dark:bg-white/10 dark:hover:bg-indigo-600 text-white text-[11px] h-7 px-2.5 gap-1 font-semibold"
                                        >
                                          <Zap className="h-3 w-3" />
                                          Run
                                        </Button>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => handleTaskDelete(task.id)}
                                          className="text-red-600 hover:bg-red-50 hover:border-red-200 h-7 px-2"
                                          title="Delete subtask"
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

                      // Standalone single task card
                      const task = entry.task;
                      const isSelected = selectedTaskIds.includes(task.id);
                      const normalizedDue = normalizeStaleYearDate(task.dueDate as any);
                      return (
                    <div
                      key={task.id}
                      className={cn(
                        'flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border rounded-xl transition-all shadow-xs',
                        isSelected
                          ? 'border-indigo-400/70 bg-indigo-50/40 dark:bg-indigo-950/25'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50/80 dark:hover:bg-slate-900/60'
                      )}
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectTask(task.id)}
                          aria-label={`Select ${task.title}`}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center flex-wrap gap-2">
                            <h3 className="font-semibold text-sm text-slate-900 dark:text-white leading-snug">{task.title}</h3>
                            {task.priority && (
                              <Badge className={getPriorityColor(task.priority)}>
                                {task.priority}
                              </Badge>
                            )}
                            {task.status && (
                              <Badge className={getStatusColor(task.status)}>
                                {task.status}
                              </Badge>
                            )}
                            {(task.sourceEmail || task.metadata?.source === 'email' || task.relatedCalendarEventId || task.source === 'google') && (
                              <Badge variant="outline" className="text-xs">
                                {task.sourceEmail || task.metadata?.source === 'email' ? (
                                  <><Mail className="h-3 w-3 mr-1" />email</>
                                ) : (
                                  <><Calendar className="h-3 w-3 mr-1" />calendar</>
                                )}
                              </Badge>
                            )}
                          </div>
                          {task.description && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{task.description}</p>
                          )}
                          <div className="flex items-center flex-wrap gap-4 text-xs text-slate-400 mt-2">
                            {normalizedDue && (
                              <div className="flex items-center">
                                <Clock className="h-3 w-3 mr-1" />
                                Due: {normalizedDue.toLocaleDateString()}
                              </div>
                            )}
                            {task.metadata?.caseNumber && (
                              <div className="flex items-center">
                                <FileText className="h-3 w-3 mr-1" />
                                Case: {task.metadata.caseNumber}
                              </div>
                            )}
                            {task.metadata?.clientName && (
                              <div className="flex items-center">
                                <User className="h-3 w-3 mr-1" />
                                {task.metadata.clientName}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                        <Button 
                          size="sm"
                          onClick={() => {
                            const pack = domainPackRegistry.resolveEffectivePack(`${task.title} ${task.description || ''}`);
                            const prompt = pack.id === 'legal-sovereign'
                              ? `Execute legal workflow preparation for task: "${task.title}".\nDetails: ${task.description || 'N/A'}\nCase Number: ${task.metadata?.caseNumber || 'N/A'}\nClient: ${task.metadata?.clientName || 'N/A'}\nDue Date: ${normalizedDue ? normalizedDue.toLocaleDateString() : 'N/A'}\n\nDraft the appropriate California legal deliverable and verify statutory timelines.`
                              : `Execute autonomous workflow for task: "${task.title}" (Domain Pack: ${pack.name}).\nDetails: ${task.description || 'N/A'}\nDue Date: ${normalizedDue ? normalizedDue.toLocaleDateString() : 'N/A'}\nStatus: ${task.status || 'todo'}\n\nInspect relevant Vault & Drive files, produce a concrete deliverable or action checklist, and summarize next steps.`;
                            try {
                              sessionStorage.setItem('sutraflow_pending_workbench_prompt', prompt);
                            } catch {}
                            window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
                            navigate('/workbench');
                          }}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-8 gap-1.5 font-semibold shadow-xs"
                        >
                          <Zap className="h-3 w-3" />
                          Execute with Agent
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleTaskDelete(task.id)}
                          className="text-red-600 hover:bg-red-50 hover:border-red-200 text-xs h-8"
                          title="Delete item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                      );
                    });
                  })()
                )}
              </div>
            </CardContent>
          </Card>

          {/* Floating Bottom Bulk Action Bar (Matches Email UX) */}
          {selectedTaskIds.length > 0 && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl shadow-slate-900/25 dark:shadow-black/60 border border-slate-200 dark:border-slate-700 px-4 py-2.5 flex items-center gap-2.5 z-[9990] whitespace-nowrap">
              <Badge variant="secondary" className="text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200 border border-indigo-200/70 dark:border-indigo-500/30">
                {selectedTaskIds.length} selected
              </Badge>
              <Button
                size="sm"
                variant="destructive"
                onClick={handleBulkDeleteTasks}
                className="gap-1.5 bg-red-600 hover:bg-red-700 text-white font-semibold h-8"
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
        </>
      )}

      {/* Enhanced Calendar Event Modal */}
      {showCalendarModal && (
        <EnhancedCalendarEventModal
          isOpen={true}
          event={selectedEvent ? {
            ...selectedEvent,
            date: dayjs(selectedEvent.startDate || new Date()),
            createdAt: dayjs(),
            updatedAt: dayjs()
          } : undefined}
          onClose={() => {
            setShowCalendarModal(false);
            setSelectedEvent(null);
          }}
          onSave={async () => {
            setShowCalendarModal(false);
            setSelectedEvent(null);
            toast.success('Calendar event saved successfully');
          }}
          onDelete={selectedEvent ? async () => {
            await deleteEvent(selectedEvent.id);
            setShowCalendarModal(false);
            setSelectedEvent(null);
            toast.success('Calendar event deleted successfully');
          } : undefined}
        />
      )}
    </div>
  );
}
