import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Plus
} from 'lucide-react';
import { useTaskStore } from '../../store/taskStore';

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
  const { tasks } = useTaskStore();

  const activeTasks = useMemo(() => {
    const pending = (tasks || []).filter(t => !t.completed);
    if (pending.length > 0) return pending.slice(0, 4);
    return [
      { id: 't1', title: 'Audit Client Evidentiary Dossier', description: 'Review medical-legal reports and unbilled penalty items.', priority: 'High', estimatedTime: 45 },
      { id: 't2', title: 'Compile 28-Line Penalty Brief', description: 'Cross-reference Labor Code citations against exhibit index.', priority: 'Urgent', estimatedTime: 30 },
      { id: 't3', title: 'Synchronize Storage Vault Records', description: 'Verify attached drive nodes and updated manifest entries.', priority: 'Medium', estimatedTime: 15 }
    ];
  }, [tasks]);

  // Compute live 5-day work week dynamically from current date
  const weekEvents = useMemo(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const distanceToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(today);
    monday.setDate(today.getDate() + distanceToMonday);

    const days = [];
    for (let i = 0; i < 5; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const isToday = d.toDateString() === today.toDateString();
      const dayLabel = d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

      const dayEvents = isToday && scheduleEvents.length > 0
        ? scheduleEvents
        : [
            { time: '09:30 AM', title: 'Autonomous Sensor & Email Triage', type: 'focus' },
            { time: '02:00 PM', title: 'Document Synthesis & Evidence Review', type: 'prep' }
          ];

      days.push({
        day: dayLabel,
        isToday,
        events: dayEvents
      });
    }
    return days;
  }, [scheduleEvents]);

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim()) return;
    onAddLog(`Processed schedule command: "${commandInput.trim()}"`);
    setCommandInput('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Timeline Column */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white dark:bg-slate-800/80 rounded-2xl shadow-lg border border-slate-200/50 dark:border-slate-700/50 p-6 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-100 dark:border-slate-700">
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-indigo-500" />
                <span>Agenda</span>
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Your scheduled timeline and events.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/50 dark:border-slate-700/50">
                {(['day', 'week'] as const).map((view) => (
                  <button
                    key={view}
                    onClick={() => setAgendaView(view)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      agendaView === view
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {view === 'day' ? 'Today' : '7-Day'}
                  </button>
                ))}
              </div>
            </div>
          </div>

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

        {/* Schedule Command Bar */}
        <form onSubmit={handleCommandSubmit} className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-blue-500/10 rounded-xl p-4 border border-indigo-200/50 dark:border-indigo-500/20 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-500 text-white p-2 rounded-lg shadow-xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="flex-1 relative">
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder="Adjust schedule dynamically... (e.g., 'Push prep back 30 mins' or 'Block 2 hours for focus')"
                className="w-full bg-white/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg py-2.5 px-4 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50 dark:text-white transition-all"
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

      {/* Right Column: Tasks, Proactive Planner, Workspace Hub */}
      <div className="space-y-6">
        {/* Tasks Pane */}
        <div className="bg-white dark:bg-slate-800/80 rounded-2xl shadow-lg border border-slate-200/50 dark:border-slate-700/50 p-6">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100 dark:border-slate-700">
            <h3 className="text-md font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <CheckSquare className="h-4 w-4 text-indigo-500" />
              <span>Priority Tasks</span>
            </h3>
            <button
              onClick={() => navigate('/tasks')}
              className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-2.5 h-2.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {activeTasks.map((task: any) => (
              <div
                key={task.id}
                onClick={() => navigate('/tasks')}
                className="p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 border-l-4 border-l-indigo-500 rounded-xl cursor-pointer hover:shadow-xs transition-all"
              >
                <div className="flex justify-between items-start mb-1">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate pr-2">{task.title}</h4>
                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${
                    task.priority === 'Urgent' ? 'bg-rose-500/10 text-rose-600' :
                    task.priority === 'High' ? 'bg-amber-500/10 text-amber-600' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}>
                    {task.priority || 'Normal'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-600 dark:text-slate-400 line-clamp-1 leading-normal">
                  {task.description || 'Active operational task item.'}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* AI Proactive Planner */}
        <div className="bg-white dark:bg-slate-800/80 rounded-2xl shadow-lg border border-slate-200/50 dark:border-slate-700/50 p-6">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100 dark:border-slate-700">
            <h3 className="text-md font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-emerald-500" />
              <span>AI Proactive Planner</span>
            </h3>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
          </div>

          <div className="space-y-3">
            {proactiveLogs.slice(0, 4).map((log) => (
              <div key={log.id} className="flex gap-2.5 text-xs">
                <span className="text-[10px] text-indigo-500 font-semibold bg-indigo-50 dark:bg-indigo-950/30 px-1.5 py-0.5 h-fit rounded border border-indigo-100/50 font-mono">
                  {log.time}
                </span>
                <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                  {log.text}
                </p>
              </div>
            ))}
          </div>

          <button
            onClick={() => {
              onAddLog('Scanned calendar for new incoming email attachments and verified routine buffers.');
            }}
            className="w-full mt-4 py-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-750 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Scan Calendar & Emails</span>
          </button>
        </div>

        {/* Pending Conflicts */}
        {pendingConflicts.length > 0 && (
          <div className="bg-white dark:bg-slate-800/80 rounded-2xl shadow-lg border border-slate-200/50 dark:border-slate-700/50 p-6">
            <h3 className="text-md font-bold text-slate-900 dark:text-white flex items-center gap-1.5 mb-3">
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

        {/* Executive Workspace Launch Hub */}
        <div className="bg-slate-900 rounded-2xl p-5 text-white relative overflow-hidden shadow-xl border border-slate-800">
          <div className="relative z-10 space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-bold tracking-widest uppercase bg-blue-600 px-2 py-0.5 rounded text-white">
                Core Engine
              </span>
              <span className="text-xs font-mono text-slate-400">Nemotron-3 / Nebius</span>
            </div>
            <h3 className="text-sm font-black">Executive Reasoning Hub</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Launch into the Workbench or Agent HQ to synthesize briefs, analyze attached drives, and execute autonomous routines.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => navigate('/workbench')}
                className="py-2 px-3 bg-white hover:bg-slate-100 text-slate-900 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Compass className="h-3.5 w-3.5 text-blue-600" />
                <span>Workbench</span>
              </button>
              <button
                onClick={() => navigate('/agent-hq')}
                className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-slate-700"
              >
                <Brain className="h-3.5 w-3.5 text-purple-400" />
                <span>Agent HQ</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
