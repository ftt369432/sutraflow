/**
 * Dashboard Page - Executive Command Center
 * Life In Action Schedule elevated as the primary operational surface.
 * Strictly compliant with the 500-line modularity protocol.
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  HardDrive,
  Brain,
  Zap,
  Compass,
  CheckSquare,
  Mail
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCalendarStore } from '../store/calendarStore';
import { useAttachedDriveStore } from '../store/attachedDriveStore';
import {
  LifeInActionSchedule,
  ScheduleEventItem,
  ConflictItem,
  ProactiveLogItem
} from '../components/dashboard/LifeInActionSchedule';

const LOGS_STORAGE_KEY = 'genieflow_proactive_logs';
const CONFLICTS_STORAGE_KEY = 'genieflow_pending_conflicts';

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());
  const { events: calendarEvents } = useCalendarStore();
  const drives = useAttachedDriveStore((s) => s.drives);
  const attachedCount = drives.filter(d => d.type !== 'generated').length;

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Read business profile or fallback to personal account profile
  const meta = user?.user_metadata || {};
  const companyName = meta.company || meta.business_name || meta.practice_name || meta.organization;
  const personalName = meta.full_name || meta.name || user?.email?.split('@')[0] || 'Executive User';
  const displayName = companyName || personalName;
  const displaySubtitle = companyName && personalName !== companyName
    ? `${personalName} • Business Profile`
    : (user?.email || 'Active Practice Environment');

  const formattedDate = currentTime.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
  const formattedTime = currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Dynamically map TODAY's real calendar events to the LifeInAction schedule timeline
  const todayStr = currentTime.toDateString();
  const todayCalendarEvents = calendarEvents
    .filter((evt) => {
      const start = evt.start || evt.startDate;
      if (!start) return false;
      return new Date(start).toDateString() === todayStr;
    })
    .sort((a, b) => new Date(a.start || a.startDate || 0).getTime() - new Date(b.start || b.startDate || 0).getTime());

  const scheduleEvents: ScheduleEventItem[] = todayCalendarEvents.map((evt) => {
    const start = new Date(evt.start || evt.startDate || Date.now());
    const end = new Date(evt.end || evt.endDate || start.getTime() + 3600000);
    const timeStr = evt.allDay
      ? 'All Day'
      : `${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    let type = evt.eventType || 'focus';
    let color = 'border-l-4 border-indigo-500 bg-indigo-500/5 text-indigo-700 dark:text-indigo-400';
    if (type === 'hearing' || type === 'court-date' || evt.title.toLowerCase().includes('court') || evt.title.toLowerCase().includes('hearing') || evt.title.toLowerCase().includes('wcab')) {
      type = 'hearing';
      color = 'border-l-4 border-rose-500 bg-rose-500/5 text-rose-700 dark:text-rose-400';
    } else if (type === 'transit' || evt.title.toLowerCase().includes('transit') || evt.title.toLowerCase().includes('travel')) {
      type = 'transit';
      color = 'border-l-4 border-amber-500 bg-amber-500/5 text-amber-700 dark:text-amber-400';
    } else if (type === 'prep' || type === 'preparation') {
      type = 'prep';
      color = 'border-l-4 border-sky-500 bg-sky-500/5 text-sky-700 dark:text-sky-400';
    }

    return {
      id: evt.id,
      time: timeStr,
      title: evt.title,
      description: evt.description || 'Scheduled calendar commitment.',
      location: evt.location || 'Local Workspace',
      type,
      badge: evt.allDay ? 'All Day' : 'Confirmed',
      color
    };
  });

  const [proactiveLogs, setProactiveLogs] = useState<ProactiveLogItem[]>(() => {
    try {
      const saved = localStorage.getItem(LOGS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [
      {
        id: 'log-init',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: 'Cortex initialized. Monitoring active agenda, task priorities, and background routines.'
      }
    ];
  });

  const [pendingConflicts, setPendingConflicts] = useState<ConflictItem[]>(() => {
    try {
      const saved = localStorage.getItem(CONFLICTS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(proactiveLogs));
    } catch (e) {
      console.error(e);
    }
  }, [proactiveLogs]);

  useEffect(() => {
    try {
      localStorage.setItem(CONFLICTS_STORAGE_KEY, JSON.stringify(pendingConflicts));
    } catch (e) {
      console.error(e);
    }
  }, [pendingConflicts]);

  const handleResolveConflict = (id: string, resolution: string) => {
    setPendingConflicts((prev) => prev.filter((c) => c.id !== id));
    setProactiveLogs((prev) => [
      {
        id: Date.now().toString(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: `Resolved conflict: ${resolution}`
      },
      ...prev
    ]);
  };

  const handleAddLog = (logText: string) => {
    setProactiveLogs((prev) => [
      {
        id: Date.now().toString(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: logText
      },
      ...prev
    ]);
  };

  return (
    <div className="min-h-screen bg-transparent">
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        {/* Executive Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 pb-5 border-b border-slate-200/80 dark:border-slate-800/80">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {displayName}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Command Active
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2 flex-wrap">
              <span>{displaySubtitle}</span>
              <span>•</span>
              <span className="font-medium text-slate-700 dark:text-slate-300">{formattedDate}</span>
              <span>•</span>
              <span className="font-mono">{formattedTime}</span>
            </p>
          </div>

          {/* Telemetry & Quick Stat Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-2xs text-xs flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-blue-500" />
              <span className="font-bold text-slate-800 dark:text-slate-200">{scheduleEvents.length}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Events Today</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-2xs text-xs flex items-center gap-2">
              <HardDrive className="w-3.5 h-3.5 text-emerald-500" />
              <span className="font-bold text-slate-800 dark:text-slate-200">{attachedCount}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Drives Attached</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shadow-2xs text-xs flex items-center gap-2">
              <Brain className="w-3.5 h-3.5 text-purple-500" />
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Cortex Heartbeat</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            </div>
          </div>
        </div>

        {/* Quick Launch Action Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar">
          <button
            onClick={() => navigate('/agent-hq')}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold sutra-silver-create shimmer-button-energy flex items-center gap-2 shadow-2xs hover:brightness-105 transition cursor-pointer shrink-0"
          >
            <Zap className="w-3.5 h-3.5 text-blue-500" />
            <span>Agent HQ</span>
          </button>
          <button
            onClick={() => navigate('/workbench')}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-center gap-2 shadow-2xs transition cursor-pointer shrink-0"
          >
            <Compass className="w-3.5 h-3.5 text-purple-500" />
            <span>Workbench</span>
          </button>
          <button
            onClick={() => navigate('/calendar')}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-center gap-2 shadow-2xs transition cursor-pointer shrink-0"
          >
            <Calendar className="w-3.5 h-3.5 text-emerald-500" />
            <span>Full Calendar</span>
          </button>
          <button
            onClick={() => navigate('/tasks')}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-center gap-2 shadow-2xs transition cursor-pointer shrink-0"
          >
            <CheckSquare className="w-3.5 h-3.5 text-amber-500" />
            <span>Tasks</span>
          </button>
          <button
            onClick={() => navigate('/email')}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-center gap-2 shadow-2xs transition cursor-pointer shrink-0"
          >
            <Mail className="w-3.5 h-3.5 text-indigo-500" />
            <span>Email</span>
          </button>
          <button
            onClick={() => navigate('/drive')}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-center gap-2 shadow-2xs transition cursor-pointer shrink-0"
          >
            <HardDrive className="w-3.5 h-3.5 text-teal-500" />
            <span>Drives & Vaults</span>
          </button>
        </div>

        {/* Core Life in Action Surface */}
        <LifeInActionSchedule
          scheduleEvents={scheduleEvents}
          pendingConflicts={pendingConflicts}
          proactiveLogs={proactiveLogs}
          onResolveConflict={handleResolveConflict}
          onAddLog={handleAddLog}
        />
      </div>
    </div>
  );
}

export default DashboardPage;
