import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { syncAllSavedIcsFeedsIfStale } from '../../services/calendar/icsSyncService';
import {
  Brain,
  Car,
  Briefcase,
  Shield,
  Users,
  MapPin,
  Navigation,
  Sparkles,
  ArrowRight,
  RefreshCw,
  AlertTriangle,
  Check,
  CheckSquare,
  Compass,
  Plus,
  Play,
  Mail,
  Clock,
  Trash2,
  Eye,
  CheckCircle2,
  ExternalLink,
  Layers
} from 'lucide-react';
import { useTaskStore } from '../../store/taskStore';
import { useCalendarStore } from '../../store/calendarStore';
import { useRoutineStore } from '../../store/routineStore';
import { useReviewQueueStore, ReviewQueueItem } from '../../store/reviewQueueStore';
import { useHQStore } from '../../store/hqStore';
import { loadSavedWorkspaces } from '../workbench/BrainGenesisModal';
import { useEmail } from '../../contexts/EmailContext';
import { analyzeEmailRow } from '../email/InboxTriageBar';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export interface ScheduleEventItem {
  id: string;
  time: string;
  title: string;
  description: string;
  location: string;
  type: string;
  badge: string;
  color: string;
}

export interface ConflictItem {
  id: string;
  severity: string;
  title: string;
  description: string;
  actionA: string;
  actionB: string;
}

export interface ProactiveLogItem {
  id: string;
  time: string;
  text: string;
}

interface LifeInActionScheduleProps {
  scheduleEvents: ScheduleEventItem[];
  pendingConflicts: ConflictItem[];
  proactiveLogs: ProactiveLogItem[];
  onResolveConflict: (id: string, resolution: string) => void;
  onAddLog: (logText: string) => void;
}

export const LifeInActionSchedule: React.FC<LifeInActionScheduleProps> = ({
  scheduleEvents,
  pendingConflicts,
  proactiveLogs,
  onResolveConflict,
  onAddLog
}) => {
  const navigate = useNavigate();
  const [agendaView, setAgendaView] = useState<'day' | 'week'>('day');
  const [commandInput, setCommandInput] = useState('');
  const [captureMode, setCaptureMode] = useState<'auto' | 'task' | 'event' | 'hq'>('auto');
  const [mcpToolCount, setMcpToolCount] = useState<number | null>(null);
  const [recentLeads, setRecentLeads] = useState<Array<{ id: string; company_name: string; industry?: string; created_at: string }>>([]);
  const { tasks, addTask, completeTask } = useTaskStore();
  const { events: allCalendarEvents, addEvent, updateEvent } = useCalendarStore();
  const { routines } = useRoutineStore();
  const {
    items: reviewItems,
    approveItem,
    removeItem: removeReviewItem,
    clearApproved
  } = useReviewQueueStore();
  const [primaryTab, setPrimaryTab] = useState<'deliverables' | 'agenda' | 'routines'>('deliverables');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'running' | 'ready_for_review' | 'approved'>('all');
  const [previewReviewId, setPreviewReviewId] = useState<string | null>(null);
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const savedWorkspaces = useMemo(() => loadSavedWorkspaces(), []);
  const { messages: inboxMessages, folders: inboxFolders } = useEmail();

  // Auto-sync saved external ICS calendars + probe live MCP bridge + fetch recent leads
  useEffect(() => {
    syncAllSavedIcsFeedsIfStale(10).catch(() => {});

    fetch('/api/mcp/tools')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.count === 'number') {
          setMcpToolCount(data.count);
        }
      })
      .catch(() => {});

    supabase
      .from('agentification_leads')
      .select('id, company_name, industry, created_at')
      .order('created_at', { ascending: false })
      .limit(4)
      .then(
        ({ data }) => {
          if (Array.isArray(data)) {
            setRecentLeads(data);
          }
        },
        () => {}
      );
  }, []);

  const inboxPulse = useMemo(() => {
    const list = inboxMessages || [];
    let actionCount = 0;
    let noiseCount = 0;
    let topSubject = '';
    for (const m of list) {
      const intel = analyzeEmailRow(m, inboxFolders || []);
      if (intel.category === 'action') {
        actionCount++;
        if (!topSubject) topSubject = m.subject || '';
      } else if (intel.category === 'noise') {
        noiseCount++;
      }
    }
    return { total: list.length, actionCount, noiseCount, topSubject };
  }, [inboxMessages, inboxFolders]);

  const handleLaunchRoutineOnDashboard = (routine: any) => {
    const prompt = `[AUTONOMOUS ROUTINE TRIGGER: ${routine.title}]\n${routine.instructionsMarkdown}`;
    try {
      sessionStorage.setItem('sutraflow_pending_hq_prompt', prompt);
    } catch {}
    window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
    navigate('/hq');
  };

  const handleRealScanCalendarAndEmails = () => {
    const list = inboxMessages || [];
    let datesFound = 0;
    for (const m of list) {
      const intel = analyzeEmailRow(m, inboxFolders || []);
      if (intel.detectedDateIso) datesFound++;
    }
    const msg =
      list.length > 0
        ? `Scanned ${list.length} emails (${inboxPulse.actionCount} priority, ${datesFound} with dates, ${inboxPulse.noiseCount} noise) and ${allCalendarEvents.length} calendar events.`
        : `Scanned ${allCalendarEvents.length} calendar events. Connect/refresh Email to include inbox scanning.`;
    onAddLog(msg);
    toast.success(msg);
  };

  const activeEngineLabel = useMemo(() => {
    try {
      const provider = (localStorage.getItem('genieflow_ai_provider') || 'private').toLowerCase();
      if (provider === 'private' || provider === 'local' || provider === 'ollama') {
        const localModel = localStorage.getItem('genieflow_local_model') || 'qwen3.8:27b';
        return `Local · ${localModel}`;
      }
      if (provider === 'google' || provider === 'gemini') {
        return localStorage.getItem('genieflow_gemini_model') || 'Gemini 3.1 Pro';
      }
      return provider.toUpperCase();
    } catch {
      return 'Local · Sovereign Engine';
    }
  }, []);

  const activeTasks = useMemo(() => {
    const isDemo = typeof localStorage !== 'undefined' && localStorage.getItem('genieflow_demo_mode_active') === 'true';
    const xprizeSeedTitles = new Set([
      'XPRIZE Final Submission System Audit',
      'Legal Precedent Synthesis & Risk Matrix',
      'Financial Revenue & Margin Forecast',
      'Auto-Tasking: Enterprise Security Compliance',
    ]);
    return (tasks || [])
      .filter((t) => !t.completed && (isDemo || !xprizeSeedTitles.has(t.title)))
      .slice(0, 5);
  }, [tasks]);

  // Compute live 7-day timeline from real calendarStore events
  const weekEvents = useMemo(() => {
    const today = new Date();
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const isToday = i === 0;
      const dayStr = d.toDateString();
      const dayLabel = d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

      const realDayEvents = (allCalendarEvents || [])
        .filter((e) => {
          const st = e.start || e.startDate;
          return st && new Date(st).toDateString() === dayStr;
        })
        .sort((a, b) => new Date(a.start || a.startDate || 0).getTime() - new Date(b.start || b.startDate || 0).getTime())
        .map((e) => {
          const st = new Date(e.start || e.startDate || Date.now());
          const lower = (e.title || '').toLowerCase();
          const type =
            e.eventType === 'court-date' || e.eventType === 'hearing' || lower.includes('hearing') || lower.includes('wcab')
              ? 'hearing'
              : e.eventType === 'transit' || lower.includes('travel')
                ? 'transit'
                : e.eventType === 'preparation' || e.eventType === 'prep' || lower.includes('prep')
                  ? 'prep'
                  : 'focus';
          return {
            time: e.allDay ? 'All Day' : st.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            title: e.title,
            type,
          };
        });

      days.push({
        day: dayLabel,
        isToday,
        events: realDayEvents
      });
    }
    return days;
  }, [allCalendarEvents]);

  const handleCommandSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = commandInput.trim();
    if (!raw) return;

    const lower = raw.toLowerCase();

    // Route 1: Direct to Agent HQ (with MCP tools)
    if (captureMode === 'hq' || /^(ask|hq|agent):/i.test(raw)) {
      const prompt = raw.replace(/^(ask|hq|agent):\s*/i, '');
      try {
        sessionStorage.setItem('sutraflow_pending_hq_prompt', prompt);
      } catch {}
      window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
      setCommandInput('');
      navigate('/hq');
      return;
    }

    // Route 2: Quick Task Creation ("task: ..." or "+ Task" mode)
    if (captureMode === 'task' || /^(task|todo):/i.test(raw)) {
      const title = raw.replace(/^(task|todo):\s*/i, '').trim() || raw;
      const priority = /\b(urgent|asap|p0)\b/i.test(title)
        ? 'Urgent'
        : /\b(high|important)\b/i.test(title)
        ? 'High'
        : 'Medium';
      const inferredType = /\bqme\b/i.test(title)
        ? 'qme_evaluation'
        : /\b(msc|wcab|hearing)\b/i.test(title)
        ? 'msc_hearing'
        : /\blien\b/i.test(title)
        ? 'lien_conference'
        : /\baudit\b/i.test(title)
        ? 'client_audit'
        : undefined;
      await addTask({
        title,
        description: 'Captured from Dashboard Command Hub',
        priority,
        status: 'To Do',
        taskType: inferredType,
      });
      const msg = `Added task: "${title}"`;
      onAddLog(msg);
      toast.success(msg);
      setCommandInput('');
      return;
    }

    // Pattern 1: "Push <keyword> back <N> mins/hours"
    const pushMatch = /push\s+(.+?)\s+back\s+(\d+)\s*(min|mins|minute|minutes|hr|hrs|hour|hours)/i.exec(raw);
    if (pushMatch) {
      const keyword = pushMatch[1].trim().toLowerCase();
      const amount = parseInt(pushMatch[2], 10);
      const isHours = pushMatch[3].toLowerCase().startsWith('h');
      const deltaMs = amount * (isHours ? 3600000 : 60000);
      const target = allCalendarEvents.find((ev) => ev.title.toLowerCase().includes(keyword));
      if (target) {
        const newStart = new Date(new Date(target.start).getTime() + deltaMs);
        const newEnd = new Date(new Date(target.end).getTime() + deltaMs);
        updateEvent(target.id, { start: newStart, end: newEnd });
        const msg = `Rescheduled "${target.title}" to ${newStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        onAddLog(msg);
        toast.success(msg);
        setCommandInput('');
        return;
      }
    }

    // Pattern 2: Create a real event from natural language (date + time + duration)
    const start = new Date();
    start.setSeconds(0, 0);
    if (lower.includes('tomorrow')) {
      start.setDate(start.getDate() + 1);
    }
    const timeMatch = /\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i.exec(raw);
    if (timeMatch) {
      let hr = parseInt(timeMatch[1], 10);
      const min = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
      const mer = (timeMatch[3] || '').toLowerCase();
      if (mer === 'pm' && hr < 12) hr += 12;
      if (mer === 'am' && hr === 12) hr = 0;
      start.setHours(hr, min, 0, 0);
    } else {
      // Round up to next half hour
      start.setMinutes(start.getMinutes() < 30 ? 30 : 60);
    }

    const durMatch = /(\d+(?:\.\d+)?)\s*(hour|hours|hr|hrs|min|mins|minute|minutes)/i.exec(raw);
    let durationMs = 60 * 60000;
    if (durMatch) {
      const val = parseFloat(durMatch[1]);
      durationMs = durMatch[2].toLowerCase().startsWith('h') ? val * 3600000 : val * 60000;
    }
    const end = new Date(start.getTime() + durationMs);

    const eventType = /\b(wcab|msc|trial|hearing|court)\b/i.test(raw)
      ? 'court-date'
      : /\b(depo|deposition)\b/i.test(raw)
        ? 'deposition'
        : /\b(qme|pqme|ame|exam)\b/i.test(raw)
          ? 'qme'
          : /\b(travel|drive|transit)\b/i.test(raw)
            ? 'transit'
            : /\b(prep|brief|draft)\b/i.test(raw)
              ? 'preparation'
              : 'deep_work';

    const cleanTitle = raw
      .replace(/^(block|schedule|add|create)\s+/i, '')
      .replace(/\bfor\s+\d+(?:\.\d+)?\s*(hours?|hrs?|mins?|minutes?)\b/i, '')
      .replace(/\b\d+(?:\.\d+)?\s*(hours?|hrs?|mins?|minutes?)\s+(for|of)\s+/i, '')
      .replace(/\b(today|tomorrow)\b/gi, '')
      .replace(/\bat\s+\d{1,2}(?::\d{2})?\s*(am|pm)?\b/gi, '')
      .trim() || raw;

    addEvent({
      title: cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1),
      description: `Scheduled via Dashboard Command: "${raw}"`,
      start,
      end,
      allDay: false,
      sourceId: 'primary',
      eventType,
      tags: [eventType, 'ai-scheduled'],
    });

    const msg = `Added "${cleanTitle}" (${start.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;
    onAddLog(msg);
    toast.success(msg);
    setCommandInput('');
  };

  const upcoming7DayCount = useMemo(
    () => weekEvents.reduce((sum, d) => sum + d.events.length, 0),
    [weekEvents]
  );

  return (
    <div className="space-y-6">
      {/* Today's Brief + System & MCP Health Strip */}
      <div className="bg-white dark:bg-slate-800/90 rounded-2xl shadow-[0_18px_40px_-12px_rgba(15,23,42,0.20),0_6px_16px_-4px_rgba(15,23,42,0.12)] dark:shadow-[0_20px_45px_-12px_rgba(0,0,0,0.65)] border border-slate-300/70 dark:border-slate-700/70 px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_24px_48px_-12px_rgba(15,23,42,0.26),0_10px_22px_-6px_rgba(15,23,42,0.16)]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            <span className="font-bold text-slate-900 dark:text-white">Today's Brief:</span>{' '}
            <button onClick={() => navigate('/email')} className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
              {inboxPulse.actionCount} priority email{inboxPulse.actionCount === 1 ? '' : 's'}
            </button>{' '}
            ·{' '}
            <button onClick={() => navigate('/calendar')} className="font-semibold text-slate-900 dark:text-white hover:underline cursor-pointer">
              {upcoming7DayCount} event{upcoming7DayCount === 1 ? '' : 's'} this week
            </button>{' '}
            ·{' '}
            <button onClick={() => navigate('/tasks')} className="font-semibold text-slate-900 dark:text-white hover:underline cursor-pointer">
              {activeTasks.length} open task{activeTasks.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <button
            onClick={() => navigate('/mcp')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-semibold cursor-pointer"
            title="View MCP Tools & Stack"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {mcpToolCount !== null ? `${mcpToolCount} MCP Tools Live` : '36 Built-in Tools'}
          </button>
          <button
            onClick={() => navigate('/email')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${inboxPulse.total > 0 ? 'bg-emerald-500' : 'bg-amber-400'}`} />
            Email ({inboxPulse.total})
          </button>
          <button
            onClick={() => navigate('/drive')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Vault &amp; Cloud Sync
          </button>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono">
            {activeEngineLabel}
          </span>
        </div>
      </div>

    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Timeline Column */}
      <div className="lg:col-span-2 space-y-6">
        {/* Completed & In-Progress Deliverables Review Deck (Walk Away & Come Back) */}
        {(() => {
          const runningCount = reviewItems.filter((i) => i.status === 'running').length;
          const readyCount = reviewItems.filter((i) => i.status === 'ready_for_review').length;
          const approvedCount = reviewItems.filter((i) => i.status === 'approved').length;
          const visibleItems = reviewItems
            .filter((i) => i.status !== 'cancelled')
            .filter((i) => (reviewFilter === 'all' ? true : i.status === reviewFilter))
            .slice(0, 8);

          const handleJumpToThread = (item: ReviewQueueItem) => {
            if (item.source === 'workbench' && item.sessionId) {
              try {
                sessionStorage.setItem('sutraflow_target_workbench_session', item.sessionId);
              } catch {}
              navigate('/workbench');
              return;
            }
            if (item.sessionId) {
              const hqState = useHQStore.getState();
              const matchingMission = hqState.missions.find((m) => m.id === item.sessionId);
              if (matchingMission) {
                hqState.setActiveMission(matchingMission.id);
                navigate('/hq');
                return;
              }
            }
            navigate(item.route || '/hq');
          };

          const activeRoutinesList = (routines || []).filter((r) => r.isActive);

          return (
            <div className="bg-white dark:bg-slate-800/90 rounded-2xl shadow-[0_24px_55px_-12px_rgba(15,23,42,0.24),0_10px_24px_-6px_rgba(15,23,42,0.15)] dark:shadow-[0_26px_60px_-12px_rgba(0,0,0,0.75)] border border-slate-300/70 dark:border-slate-700/70 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_30px_65px_-12px_rgba(15,23,42,0.30),0_14px_30px_-8px_rgba(15,23,42,0.20)]">
              {/* Unified Primary Switcher: Deliverables | Agenda | Routines */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100 dark:border-slate-700">
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900/80 p-1 rounded-xl border border-slate-200/60 dark:border-slate-700/60 w-fit">
                  <button
                    type="button"
                    onClick={() => setPrimaryTab('deliverables')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      primaryTab === 'deliverables'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Deliverables</span>
                    {(readyCount + runningCount) > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                        {readyCount + runningCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrimaryTab('agenda')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      primaryTab === 'agenda'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Briefcase className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Agenda</span>
                    {scheduleEvents.length > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                        {scheduleEvents.length}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrimaryTab('routines')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      primaryTab === 'routines'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Routines</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                      {activeRoutinesList.length}
                    </span>
                  </button>
                </div>

                {primaryTab === 'deliverables' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'running', label: `Running (${runningCount})` },
                        { id: 'ready_for_review', label: `Review (${readyCount})` },
                        { id: 'approved', label: `Approved (${approvedCount})` }
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setReviewFilter(tab.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                          reviewFilter === tab.id
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                            : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                    {approvedCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          clearApproved();
                          toast.success('Cleared approved items');
                        }}
                        className="px-2 py-1 rounded-lg text-[10px] font-semibold text-slate-400 hover:text-rose-500 transition cursor-pointer"
                        title="Clear approved deliverables"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                )}

                {primaryTab === 'agenda' && (
                  <div className="flex items-center gap-2">
                    <div className="flex bg-slate-100 dark:bg-slate-900/80 p-1 rounded-xl border border-slate-200/50 dark:border-slate-700/50">
                      {(['day', 'week'] as const).map((view) => (
                        <button
                          key={view}
                          type="button"
                          onClick={() => setAgendaView(view)}
                          className={`px-3.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            agendaView === view
                              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                        >
                          {view === 'day' ? 'Today' : '7-Day'}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/calendar')}
                      className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer px-1"
                    >
                      Calendar →
                    </button>
                  </div>
                )}

                {primaryTab === 'routines' && (
                  <button
                    type="button"
                    onClick={() => navigate('/hq')}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Manage Schedules in HQ →
                  </button>
                )}
              </div>

              {primaryTab === 'deliverables' && (visibleItems.length === 0 ? (
                <div className="p-5 text-center rounded-xl bg-slate-50/70 dark:bg-slate-900/40 border border-dashed border-slate-200 dark:border-slate-700">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    No deliverables in this view yet
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Kick off a draft in Workbench, launch a mission in Agent HQ, or run a scheduled routine—you can walk away and review the finished product right here.
                  </p>
                  <div className="mt-3 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('/workbench')}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Open Workbench
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/hq')}
                      className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Open Agent HQ
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                  {visibleItems.map((item) => {
                    const isPreviewOpen = previewReviewId === item.id;
                    const sourceBadge =
                      item.source === 'workbench'
                        ? 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20'
                        : item.source === 'routine'
                          ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                          : 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20';

                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-900/40 p-3.5 transition hover:border-indigo-300 dark:hover:border-indigo-700"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border ${sourceBadge}`}>
                                {item.source === 'workbench' ? 'Workbench' : item.source === 'routine' ? 'Scheduled' : 'Agent HQ'}
                              </span>
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 truncate max-w-[180px]">
                                {item.workspace}
                              </span>
                              {item.status === 'running' && (
                                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 animate-pulse">
                                  ● Running
                                </span>
                              )}
                              {item.status === 'ready_for_review' && (
                                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                  ● Ready for Review
                                </span>
                              )}
                              {item.status === 'approved' && (
                                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                  ✓ Approved {item.approvedAt ? new Date(item.approvedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                </span>
                              )}
                              <span className="text-[10px] text-slate-400 ml-auto">
                                {new Date(item.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>

                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {item.title}
                            </div>
                            {item.summary && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                                {item.summary}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {item.content && (
                              <button
                                type="button"
                                onClick={() => setPreviewReviewId(isPreviewOpen ? null : item.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
                                title="Preview deliverable"
                              >
                                <Eye className="w-3 h-3" />
                                <span>{isPreviewOpen ? 'Hide' : 'Preview'}</span>
                              </button>
                            )}
                            {item.status === 'ready_for_review' && (
                              <button
                                type="button"
                                onClick={() => {
                                  approveItem(item.id);
                                  toast.success(`Approved: ${item.title.slice(0, 40)}`);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                                title="Mark Human Reviewed & Approved"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Approve</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleJumpToThread(item)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 text-[11px] font-semibold cursor-pointer"
                              title="Jump back into the exact thread"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Thread</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeReviewItem(item.id)}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                              title="Remove from queue"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {isPreviewOpen && item.content && (
                          <div className="mt-3 p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 max-h-64 overflow-y-auto text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap font-mono leading-relaxed">
                            {item.content}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}

              {/* Routines Tab Inside Unified Command Card */}
              {primaryTab === 'routines' && (
                <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                  {(routines || []).length === 0 ? (
                    <div className="p-6 text-center rounded-xl bg-slate-50/70 dark:bg-slate-900/40 border border-dashed border-slate-200 dark:border-slate-700">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">No routines configured yet</p>
                      <p className="text-[11px] text-slate-500 mt-1">Create recurring `.md` routines in Agent HQ to automate inbox, calendar, and audit sweeps.</p>
                    </div>
                  ) : (
                    (routines || []).map((routine) => (
                      <div
                        key={routine.id}
                        className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/60 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-700 transition"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${routine.isActive ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                            <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{routine.title}</h4>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                              {routine.schedule}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">{routine.description}</p>
                          {routine.lastReceipt && (
                            <div className="flex items-center gap-2 mt-1">
                              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
                                {routine.lastRunTimestamp ? `[${routine.lastRunTimestamp}] ` : ''}
                                {routine.lastReceipt}
                              </p>
                              {routine.lastRunMissionId && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    useHQStore.getState().setActiveMission(routine.lastRunMissionId!);
                                    navigate('/agent-hq');
                                  }}
                                  className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
                                >
                                  View Trace →
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleLaunchRoutineOnDashboard(routine)}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold sutra-silver-create shimmer-button-energy flex items-center gap-1.5 shrink-0 cursor-pointer hover:brightness-105"
                          title="Run routine now in Agent HQ"
                        >
                          <Play className="h-3 w-3 text-blue-600" />
                          <span>Run Now</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Agenda Tab Inside Unified Command Card (Zero Duplicate Outer Box) */}
              {primaryTab === 'agenda' && (
                <div>

          {/* Day View Timeline */}
          {agendaView === 'day' && (
            scheduleEvents.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                <Briefcase className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No Events Scheduled For Today</p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  Add events to your calendar or connect external schedules to populate your daily timeline.
                </p>
              </div>
            ) : (
            <div className="relative pl-6 sm:pl-8 border-l border-dashed border-slate-200 dark:border-slate-700 ml-4 sm:ml-6 space-y-8 py-2">
              {scheduleEvents.map((event) => (
                <div key={event.id} className="relative group">
                  {/* Timeline Dot Indicator */}
                  <span className="absolute -left-[35px] sm:-left-[43px] top-1.5 w-6 h-6 rounded-full bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 flex items-center justify-center group-hover:border-indigo-500 transition-colors shadow-xs">
                    {event.type === 'prep' && <Brain className="h-3.5 w-3.5 text-indigo-500" />}
                    {event.type === 'transit' && <Car className="h-3.5 w-3.5 text-amber-500" />}
                    {event.type === 'hearing' && <Briefcase className="h-3.5 w-3.5 text-rose-500" />}
                    {event.type === 'focus' && <Shield className="h-3.5 w-3.5 text-emerald-500" />}
                    {event.type === 'huddle' && <Users className="h-3.5 w-3.5 text-sky-500" />}
                  </span>

                  {/* Event Card */}
                  <div
                    className={`p-5 rounded-2xl border ${event.color} hover:shadow-md transition-all duration-200 hover:-translate-x-0.5`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider bg-white/70 dark:bg-slate-900/50 px-2.5 py-1 rounded-md border border-slate-100 dark:border-slate-700">
                        {event.time}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded">
                        {event.badge}
                      </span>
                    </div>

                    <h4 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {event.title}
                    </h4>

                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                      {event.description}
                    </p>

                    <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-200/40 dark:border-slate-700/40 text-xs text-slate-500 dark:text-slate-400">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {event.type === 'transit' || event.type === 'hearing' ? (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            event.location
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-indigo-600 hover:underline flex items-center gap-0.5"
                        >
                          <span>{event.location}</span>
                          <Navigation className="h-3 w-3" />
                        </a>
                      ) : (
                        <span>{event.location}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            )
          )}

          {/* Week View Timeline */}
          {agendaView === 'week' && (
            <div className="space-y-4">
              {weekEvents.map((dayData, idx) => {
                const isToday = dayData.isToday;
                return (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border transition-all ${
                      isToday
                        ? 'border-l-4 border-l-indigo-500 border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/20'
                        : 'bg-slate-50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <h4 className="font-bold text-sm mb-3 pb-2 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                      <span className={isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-900 dark:text-white'}>
                        {dayData.day}
                        {isToday && (
                          <span className="ml-2 text-[9px] font-bold uppercase tracking-wider bg-indigo-500 text-white px-1.5 py-0.5 rounded-full">
                            Today
                          </span>
                        )}
                      </span>
                      <span className="text-xs bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-full font-semibold">
                        {dayData.events.length} Events
                      </span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {dayData.events.map((e, eIdx) => (
                        <div
                          key={eIdx}
                          className="bg-white dark:bg-slate-850 p-3 rounded-lg border border-slate-100 dark:border-slate-700/80 shadow-2xs flex items-center space-x-3"
                        >
                          <span className="p-1.5 rounded-md bg-slate-100 dark:bg-slate-800">
                            {e.type === 'prep' && <Brain className="h-4 w-4 text-indigo-500" />}
                            {e.type === 'hearing' && <Briefcase className="h-4 w-4 text-rose-500" />}
                            {e.type === 'transit' && <Car className="h-4 w-4 text-amber-500" />}
                            {e.type === 'focus' && <Shield className="h-4 w-4 text-emerald-500" />}
                            {e.type === 'huddle' && <Users className="h-4 w-4 text-sky-500" />}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[10px] text-slate-500 font-medium">{e.time}</p>
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{e.title}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Color Legend */}
          <div className="flex flex-wrap items-center gap-3 pt-3 text-[10px] text-slate-400 dark:text-slate-500 border-t border-slate-100 dark:border-slate-800">
            {[
              { label: 'Prep', color: 'bg-indigo-500' },
              { label: 'Hearing', color: 'bg-rose-500' },
              { label: 'Focus', color: 'bg-emerald-500' },
              { label: 'Travel', color: 'bg-amber-500' },
              { label: 'Huddle', color: 'bg-sky-500' }
            ].map(({ label, color }) => (
              <span key={label} className="flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full inline-block ${color}`} />
                {label}
              </span>
            ))}
          </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Universal Quick-Capture Bar (Tasks · Calendar · Agent HQ) */}
        <form onSubmit={handleCommandSubmit} className="bg-gradient-to-r from-indigo-500/12 via-purple-500/12 to-blue-500/12 bg-white dark:bg-slate-800/90 rounded-2xl p-4 shadow-[0_20px_48px_-12px_rgba(79,70,229,0.24),0_10px_22px_-6px_rgba(15,23,42,0.14)] dark:shadow-[0_22px_50px_-12px_rgba(0,0,0,0.7)] border border-indigo-300/60 dark:border-indigo-500/30 backdrop-blur-sm space-y-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_26px_58px_-12px_rgba(79,70,229,0.30),0_12px_28px_-6px_rgba(15,23,42,0.18)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
              Quick Capture — Work, Life &amp; Agent Dispatch
            </span>
            <div className="flex items-center gap-1">
              {[
                { id: 'auto', label: 'Smart Auto' },
                { id: 'task', label: '+ Task' },
                { id: 'event', label: '+ Event' },
                { id: 'hq', label: '→ Agent HQ' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCaptureMode(m.id as any)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition cursor-pointer ${
                    captureMode === m.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white/70 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:bg-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="bg-indigo-500 text-white p-2 rounded-lg shadow-xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="flex-1 relative">
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder={
                  captureMode === 'task'
                    ? "Type a task... (e.g., 'Draft QME chronology for Smith' or 'Workout Pull A')"
                    : captureMode === 'hq'
                    ? "Ask Agent HQ with your 29 MCP tools... (e.g., 'Check LC 4600 rules')"
                    : "Quick capture: 'task: Call Dr. Lee', 'Block 2 hours tomorrow at 2pm', or 'Push prep back 30 mins'"
                }
                className="w-full bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg py-2.5 px-4 pr-9 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50 dark:text-white transition-all"
              />
              <button
                type="submit"
                className="absolute right-2 top-1.5 p-1.5 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-md transition-colors cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Right Column: Balanced 2-Card Universal Rail (Priority Tasks + Inbox & Workspaces) */}
      <div className="space-y-6">
        {/* Card 1: Priority Tasks + Inline Quick Add */}
        <div className="bg-white dark:bg-slate-800/90 rounded-2xl shadow-[0_24px_55px_-12px_rgba(15,23,42,0.24),0_10px_24px_-6px_rgba(15,23,42,0.15)] dark:shadow-[0_26px_60px_-12px_rgba(0,0,0,0.75)] border border-slate-300/70 dark:border-slate-700/70 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_30px_65px_-12px_rgba(15,23,42,0.30),0_14px_30px_-8px_rgba(15,23,42,0.20)]">
          <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-100 dark:border-slate-700">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <CheckSquare className="h-4 w-4 text-indigo-500" />
              <span>Priority Tasks</span>
              {activeTasks.length > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                  {activeTasks.length}
                </span>
              )}
            </h3>
            <button
              onClick={() => navigate('/tasks')}
              className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = quickTaskTitle.trim();
              if (!clean) return;
              addTask({
                title: clean,
                status: 'todo',
                priority: 'high'
              } as any);
              setQuickTaskTitle('');
              toast.success(`Added task: "${clean}"`);
            }}
            className="flex items-center gap-1.5 mb-3"
          >
            <input
              type="text"
              value={quickTaskTitle}
              onChange={(e) => setQuickTaskTitle(e.target.value)}
              placeholder="+ Add priority task…"
              className="flex-1 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-indigo-500 dark:text-white"
            />
            {quickTaskTitle.trim() && (
              <button
                type="submit"
                className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                Add
              </button>
            )}
          </form>

          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
            {activeTasks.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-1">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">All clear — 0 open tasks</p>
                <p className="text-[11px] text-slate-400">
                  Type above to capture a task in 1 second.
                </p>
              </div>
            ) : (
              activeTasks.map((task: any) => (
                <div
                  key={task.id}
                  className="p-2.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 border-l-4 border-l-indigo-500 rounded-xl flex items-start gap-2.5 hover:shadow-xs transition-all"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(task.completed)}
                    onChange={() => {
                      completeTask(task.id);
                      toast.success(`Completed "${task.title}"`);
                    }}
                    title="Mark task done"
                    className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 cursor-pointer shrink-0"
                  />
                  <div onClick={() => navigate('/tasks')} className="flex-1 min-w-0 cursor-pointer">
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{task.title}</h4>
                      <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase shrink-0 ${
                        task.priority === 'Urgent' || task.priority === 'urgent' ? 'bg-rose-500/10 text-rose-600' :
                        task.priority === 'High' || task.priority === 'high' ? 'bg-amber-500/10 text-amber-600' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}>
                        {task.priority || 'Normal'}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Card 2: Inbox Pulse & Mobility Hub (Workspaces + 1-Click Sync) */}
        <div className="bg-white dark:bg-slate-800/90 rounded-2xl shadow-[0_24px_55px_-12px_rgba(15,23,42,0.24),0_10px_24px_-6px_rgba(15,23,42,0.15)] dark:shadow-[0_26px_60px_-12px_rgba(0,0,0,0.75)] border border-slate-300/70 dark:border-slate-700/70 p-5 space-y-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_30px_65px_-12px_rgba(15,23,42,0.30),0_14px_30px_-8px_rgba(15,23,42,0.20)]">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-700">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Compass className="h-4 w-4 text-indigo-500" />
              <span>Inbox &amp; Workspaces</span>
            </h3>
            <button
              type="button"
              onClick={handleRealScanCalendarAndEmails}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 transition cursor-pointer"
              title="Scan inbox and calendar for priority items"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Sync</span>
            </button>
          </div>

          {/* Live Inbox Pulse Row */}
          <div
            onClick={() => navigate('/email')}
            className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-400 transition cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-indigo-500" />
                Inbox ({inboxPulse.total})
              </span>
              <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                <span className="px-1.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300">
                  {inboxPulse.actionCount} Priority
                </span>
                <span className="px-1.5 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {inboxPulse.noiseCount} Noise
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {inboxPulse.topSubject ? `Latest: ${inboxPulse.topSubject}` : 'Click to open inbox & triage'}
            </p>
          </div>

          {/* Fast Workspace Jumpers (Universal for Any Practice / Business) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Quick Jump</span>
              <button
                type="button"
                onClick={() => navigate('/workbench')}
                className="text-indigo-600 dark:text-indigo-400 hover:underline normal-case font-semibold cursor-pointer"
              >
                + New Workspace
              </button>
            </div>

            {savedWorkspaces.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {savedWorkspaces.slice(0, 5).map((ws) => (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => navigate('/workbench')}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 dark:bg-slate-900 dark:hover:bg-indigo-950/40 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer truncate max-w-full"
                  >
                    {ws.profile.title}
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/workbench')}
                  className="py-2 px-3 rounded-xl sutra-silver-create shimmer-button-energy text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-105"
                >
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Workbench</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/hq')}
                  className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Brain className="h-3.5 w-3.5 text-purple-500" />
                  <span>Agent HQ</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Pending Conflicts (Only Appears When Real Calendar Conflicts Exist) */}
        {pendingConflicts.length > 0 && (
          <div className="bg-white dark:bg-slate-800/90 rounded-2xl shadow-[0_24px_55px_-12px_rgba(15,23,42,0.24),0_10px_24px_-6px_rgba(15,23,42,0.15)] dark:shadow-[0_26px_60px_-12px_rgba(0,0,0,0.75)] border border-slate-300/70 dark:border-slate-700/70 p-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5 mb-3">
              <AlertTriangle className="h-4 w-4 text-amber-500 animate-pulse" />
              <span>Schedule Conflicts ({pendingConflicts.length})</span>
            </h3>
            <div className="space-y-3">
              {pendingConflicts.map((conflict) => (
                <div key={conflict.id} className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-xl space-y-2">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">{conflict.title}</h4>
                  <p className="text-[10px] text-slate-600 dark:text-slate-300">{conflict.description}</p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => onResolveConflict(conflict.id, conflict.actionA)}
                      className="py-1 bg-slate-900 text-white rounded text-[10px] font-bold hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      {conflict.actionA}
                    </button>
                    <button
                      onClick={() => onResolveConflict(conflict.id, conflict.actionB)}
                      className="py-1 bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-600 rounded text-[10px] font-bold hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      {conflict.actionB}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
    </div>
  );
};
