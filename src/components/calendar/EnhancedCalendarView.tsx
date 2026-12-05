import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Calendar as CalendarIcon, ChevronLeft, ChevronRight,
  Plus, Search, Settings, X, Clock, MapPin, Users,
  Zap, List, LayoutGrid, Trash2, CheckSquare, Square, Sparkles,
  RefreshCw, Layers, Link2, Download
} from 'lucide-react';
import { useCalendarStore, CalendarEvent } from '../../store/calendarStore';
import {
  loadSavedIcsFeeds,
  saveIcsFeeds,
  syncIcsFeed,
  exportCalendarToIcs,
  SavedIcsFeed,
} from '../../services/calendar/icsSyncService';
import { EnhancedCalendarEventModal } from './EnhancedCalendarEventModal';
import { CalendarEventPill, getEventColors } from './CalendarEventPill';
import { TaskDefinition } from '../../services/calendar/EmailEventAnalyzer';
import { useTheme } from '../../contexts/ThemeContext';
import { cn } from '../../lib/utils';

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

type ViewMode = 'month' | 'week' | 'agenda';

interface Props { className?: string; }

export function EnhancedCalendarView({ className = '' }: Props) {
  const navigate                  = useNavigate();
  const [date, setDate]           = useState(new Date());
  const [view, setView]           = useState<ViewMode>('month');
  const [panelOpen, setPanelOpen] = useState(true);
  const [selected, setSelected]   = useState<CalendarEvent | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [query, setQuery]         = useState('');
  const [selectedTodayIds, setSelectedTodayIds] = useState<string[]>([]);
  const [panelWidth, setPanelWidth] = useState<number>(() => {
    const saved = localStorage.getItem('calendar_smart_panel_width');
    return saved ? Math.max(240, Math.min(650, parseInt(saved, 10))) : 320;
  });
  const [isResizingPanel, setIsResizingPanel] = useState(false);
  const [dayDrawerDate, setDayDrawerDate] = useState<Date | null>(null);
  const [icsFeeds, setIcsFeeds] = useState<SavedIcsFeed[]>(() => loadSavedIcsFeeds());
  const [showIcsInput, setShowIcsInput] = useState(false);
  const [icsName, setIcsName] = useState('');
  const [icsUrl, setIcsUrl] = useState('');
  const [syncingFeedId, setSyncingFeedId] = useState<string | null>(null);

  const { events, addEvent, updateEvent, deleteEvent, deleteMultipleEvents, deduplicateEvents, syncTasksToCalendar } = useCalendarStore();
  const { isDark } = useTheme();

  // Mouse drag handler for Smart Panel resizing
  useEffect(() => {
    if (!isResizingPanel) return;
    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = window.innerWidth - e.clientX;
      if (newWidth >= 220 && newWidth <= 700) {
        setPanelWidth(newWidth);
      }
    };
    const handleMouseUp = () => {
      setIsResizingPanel(false);
      localStorage.setItem('calendar_smart_panel_width', panelWidth.toString());
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingPanel, panelWidth]);

  const today = new Date();

  const isToday = (d: Date) =>
    d.toDateString() === today.toDateString();

  const generateDays = () => {
    const first = new Date(date.getFullYear(), date.getMonth(), 1);
    const start = new Date(first);
    start.setDate(start.getDate() - first.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
  };

  const eventsFor = (d: Date) =>
    events.filter(e => {
      const start = e.start || e.startDate;
      if (!start) return false;
      const startD = typeof start === 'string' ? new Date(start) : start;
      return startD.toDateString() === d.toDateString();
    });

  const filtered = events.filter(e =>
    !query ||
    e.title.toLowerCase().includes(query.toLowerCase()) ||
    e.description?.toLowerCase().includes(query.toLowerCase()) ||
    e.location?.toLowerCase().includes(query.toLowerCase())
  );

  const handleEventSave = (eventData: CalendarEvent, _tasks: TaskDefinition[]) => {
    if (selected) {
      updateEvent(selected.id, eventData);
    } else {
      addEvent({
        title: eventData.title,
        description: eventData.description,
        start: eventData.start || eventData.startDate || new Date(),
        end: eventData.end || eventData.endDate || new Date(Date.now() + 3600000),
        allDay: eventData.allDay || false,
        sourceId: 'primary',
        location: eventData.location,
        attendees: eventData.attendees || [],
        tags: eventData.tags || [],
      });
    }
    setShowModal(false);
    setSelected(null);
  };

  const handleDelete = async (id: string) => {
    await deleteEvent(id);
    setShowModal(false);
    setSelected(null);
  };

  const calDays = generateDays();
  const todayEvents = eventsFor(today);

  const handleToggleSelectAllToday = () => {
    if (selectedTodayIds.length === todayEvents.length && todayEvents.length > 0) {
      setSelectedTodayIds([]);
    } else {
      setSelectedTodayIds(todayEvents.map((e) => e.id));
    }
  };

  const handleToggleEventSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedTodayIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDeleteSelectedToday = () => {
    if (selectedTodayIds.length === 0) return;
    deleteMultipleEvents(selectedTodayIds);
    setSelectedTodayIds([]);
  };

  const handleDeduplicate = () => {
    const count = deduplicateEvents();
    if (count > 0) {
      toast.success(`Cleaned ${count} duplicate calendar event${count > 1 ? 's' : ''}`);
    } else {
      toast.info('Calendar is clean — zero duplicate events found');
    }
    setSelectedTodayIds([]);
  };

  const handleSyncTasks = () => {
    syncTasksToCalendar();
    toast.success('Active practice tasks and statutory deadlines synced to calendar');
  };

  const handleAddAndSyncIcs = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = icsUrl.trim();
    if (!cleanUrl) return;
    const feed: SavedIcsFeed = {
      id: `ics-${Date.now()}`,
      name: icsName.trim() || 'External Calendar',
      url: cleanUrl,
      color: '#0ea5e9',
    };
    setSyncingFeedId(feed.id);
    try {
      const { imported } = await syncIcsFeed(feed);
      const updatedFeed: SavedIcsFeed = {
        ...feed,
        lastSynced: new Date().toISOString(),
        eventCount: imported,
      };
      const next = [...icsFeeds, updatedFeed];
      setIcsFeeds(next);
      saveIcsFeeds(next);
      setIcsName('');
      setIcsUrl('');
      setShowIcsInput(false);
      toast.success(`Synced ${imported} events from "${updatedFeed.name}"`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to sync .ics calendar URL');
    } finally {
      setSyncingFeedId(null);
    }
  };

  const handleRefreshIcsFeed = async (feed: SavedIcsFeed) => {
    setSyncingFeedId(feed.id);
    try {
      const { imported } = await syncIcsFeed(feed);
      const next = icsFeeds.map((f) =>
        f.id === feed.id ? { ...f, lastSynced: new Date().toISOString(), eventCount: imported } : f
      );
      setIcsFeeds(next);
      saveIcsFeeds(next);
      toast.success(`Refreshed "${feed.name}" (${imported} events)`);
    } catch (err: any) {
      toast.error(err?.message || `Failed to refresh "${feed.name}"`);
    } finally {
      setSyncingFeedId(null);
    }
  };

  const handleRemoveIcsFeed = (feedId: string) => {
    const oldIds = events.filter((e) => e.sourceId === feedId).map((e) => e.id);
    if (oldIds.length > 0) deleteMultipleEvents(oldIds);
    const next = icsFeeds.filter((f) => f.id !== feedId);
    setIcsFeeds(next);
    saveIcsFeeds(next);
    toast.info('Disconnected external calendar feed');
  };

  // ─── Theme-Specific Styles ───────────────────────────────────────────────
  const outerBg = isDark
    ? 'linear-gradient(135deg, #0a0b1a 0%, #111228 60%, #0d0e20 100%)'
    : '#f8fafc'; // light slate-50

  const headerBg = isDark ? 'bg-white/[0.02]' : 'bg-white shadow-sm';
  const borderClass = isDark ? 'border-white/[0.06]' : 'border-slate-200';
  const textClass = isDark ? 'text-white' : 'text-slate-800';
  const mutedTextClass = isDark ? 'text-white/30' : 'text-slate-400';
  const subtitleClass = isDark ? 'text-white/70' : 'text-slate-600';

  const ghostBtn = isDark
    ? `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white/60 hover:text-white hover:bg-white/[0.06] transition-all duration-150`
    : `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all duration-150`;

  const inputClass = isDark
    ? 'bg-white/[0.05] border-white/[0.08] text-white/80 placeholder-white/30 focus:border-indigo-500/40'
    : 'bg-white border-slate-200 text-slate-800 placeholder-slate-400 focus:border-indigo-500/40';

  const dayCellClass = (inMonth: boolean, isT: boolean) => {
    if (isDark) {
      return cn(
        'p-2 min-h-[104px] cursor-pointer transition-colors duration-150 group relative flex flex-col',
        inMonth
          ? 'bg-[#0d1122] hover:bg-white/[0.04]'
          : 'bg-[#090c18] opacity-45 hover:opacity-65',
        isT && 'bg-blue-950/35 ring-1 ring-inset ring-blue-500/40'
      );
    } else {
      return cn(
        'p-2 min-h-[104px] cursor-pointer transition-colors duration-150 group relative flex flex-col',
        inMonth
          ? 'bg-white hover:bg-blue-50/35'
          : 'bg-slate-50/70 opacity-50 hover:opacity-75',
        isT && 'bg-blue-50/45 ring-1 ring-inset ring-blue-500/35'
      );
    }
  };

  const dayNumberClass = (isT: boolean, inMonth: boolean) => {
    if (isDark) {
      return cn(
        'text-[11px] font-semibold flex items-center justify-center w-6 h-6 rounded-full transition-colors',
        isT ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/40' : 'text-white/60 group-hover:text-white'
      );
    } else {
      return cn(
        'text-[11px] font-semibold flex items-center justify-center w-6 h-6 rounded-full transition-colors',
        isT
          ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/40'
          : inMonth
            ? 'text-slate-700 group-hover:text-slate-950'
            : 'text-slate-400'
      );
    }
  };

  const rightPanelClass = isDark
    ? 'border-l border-white/[0.06] bg-white/[0.02] backdrop-blur-xl'
    : 'border-l border-slate-200 bg-white shadow-xl';

  return (
    <div className={cn('flex h-full overflow-hidden', textClass, className)}
         style={{ background: outerBg }}>

      {/* ═══ MAIN AREA ═══════════════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">

        {/* ── Header ── */}
        <div className={cn('flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b shrink-0', headerBg, borderClass)}>
          {/* Left: title + nav */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 shrink-0">
              <div className={cn('p-1.5 rounded-lg border shrink-0',
                isDark ? 'bg-blue-600/10 border-blue-500/20' : 'bg-blue-50 border-blue-100'
              )}>
                <CalendarIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              <span className="font-bold text-sm tracking-tight whitespace-nowrap text-slate-900 dark:text-white">
                Calendar
              </span>
            </div>

            <div className="flex items-center gap-0.5 ml-1 shrink-0">
              <button className={ghostBtn} onClick={() => setDate(new Date(date.getFullYear(), date.getMonth() - 1, 1))}>
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-sm font-semibold min-w-[126px] text-center select-none whitespace-nowrap">
                {MONTHS[date.getMonth()]} {date.getFullYear()}
              </span>
              <button className={ghostBtn} onClick={() => setDate(new Date(date.getFullYear(), date.getMonth() + 1, 1))}>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button className={cn(ghostBtn, 'whitespace-nowrap')} onClick={() => setDate(new Date())}>
                Today
              </button>
            </div>
          </div>

          {/* Right: view toggles + search + actions */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className={cn('flex items-center rounded-lg border overflow-hidden shrink-0',
              isDark ? 'border-white/[0.08] bg-white/[0.03]' : 'border-slate-200 bg-slate-50'
            )}>
              {(['month','week','agenda'] as ViewMode[]).map(m => (
                <button key={m} onClick={() => setView(m)}
                  className={cn('px-2.5 py-1.5 text-xs font-semibold capitalize whitespace-nowrap shrink-0 transition-all duration-150',
                    view === m
                      ? (isDark ? 'bg-blue-600/20 text-blue-300 border-x border-blue-500/20' : 'bg-white text-blue-600 shadow-sm border-x border-slate-200')
                      : (isDark ? 'text-white/50 hover:text-white/80' : 'text-slate-500 hover:text-slate-800')
                  )}>
                  {m}
                </button>
              ))}
            </div>

            <div className="relative shrink-0">
              <Search className={cn('absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5',
                isDark ? 'text-white/30' : 'text-slate-400'
              )} />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search events…"
                className={cn('pl-8 pr-3 py-1.5 text-xs rounded-lg border focus:outline-none w-36 xl:w-48 transition-all', inputClass)}
              />
            </div>

            <button
              onClick={handleSyncTasks}
              className="px-3 py-1.5 rounded-xl text-xs font-bold sutra-silver-create shimmer-button-energy flex items-center gap-1.5 shadow-2xs hover:brightness-105 transition whitespace-nowrap shrink-0 cursor-pointer"
              title="Sync active tasks and deadlines to calendar"
            >
              <Zap className="h-3.5 w-3.5 text-blue-600" />
              <span>Sync Tasks</span>
            </button>

            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={() => { setSelected(null); setShowModal(true); }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 bg-gradient-to-r from-slate-900 via-[#132557] to-blue-900 hover:brightness-110 text-white transition-all shadow-sm cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              New Event
            </motion.button>

            <button onClick={() => setPanelOpen(p => !p)} className={cn(ghostBtn, 'shrink-0 px-2')} title="Toggle Smart Panel">
              <Settings className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* ── Calendar Grid (Month) ── */}
        {view === 'month' && (
          <div className="flex-1 p-4 overflow-auto flex flex-col">
            {/* Unified Crisp Calendar Frame */}
            <div
              className={cn(
                'flex-1 flex flex-col rounded-2xl border overflow-hidden shadow-xs',
                isDark ? 'border-white/[0.08] bg-white/[0.06]' : 'border-slate-200/90 bg-slate-200/75'
              )}
            >
              {/* Day labels */}
              <div
                className={cn(
                  'grid grid-cols-7 border-b',
                  isDark ? 'bg-[#0b0f1f] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'
                )}
              >
                {DAYS.map(d => (
                  <div key={d} className={cn('text-center text-[10px] font-bold uppercase tracking-widest py-2', mutedTextClass)}>
                    {d}
                  </div>
                ))}
              </div>

              {/* Day cells */}
              <div className="grid grid-cols-7 gap-px flex-1">
                {calDays.map((day, i) => {
                  const dayEvts = eventsFor(day);
                  const inMonth = day.getMonth() === date.getMonth();
                  const isT = isToday(day);
                  return (
                    <div
                      key={i}
                      onClick={() => {
                        setSelected({
                          id: '',
                          title: '',
                          start: new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9, 0),
                          end: new Date(day.getFullYear(), day.getMonth(), day.getDate(), 10, 0),
                          allDay: false,
                        } as any);
                        setShowModal(true);
                      }}
                      className={dayCellClass(inMonth, isT)}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className={dayNumberClass(isT, inMonth)}>
                          {day.getDate()}
                        </div>
                        <button
                          type="button"
                          title={`Add event on ${day.toLocaleDateString()}`}
                          className="opacity-0 group-hover:opacity-100 p-0.5 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/15 dark:hover:text-sky-400 transition-all cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="space-y-1 flex-1">
                        {dayEvts.slice(0, 4).map(evt => (
                          <CalendarEventPill
                            key={evt.id}
                            event={evt}
                            onClick={e => { setSelected(e); setShowModal(true); }}
                            onDelete={handleDelete}
                            compact
                          />
                        ))}
                        {dayEvts.length > 4 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDayDrawerDate(day);
                            }}
                            className="text-[10px] pl-1 font-semibold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
                          >
                            +{dayEvts.length - 4} more
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── Agenda View ── */}
        {view === 'agenda' && (
          <div className="flex-1 p-4 overflow-auto space-y-2">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full opacity-40">
                <CalendarIcon className="h-12 w-12 mb-3 text-slate-400" />
                <p className="text-sm font-medium">No events found</p>
                <p className="text-xs mt-1">
                  {query ? 'Try different search terms' : 'Create your first event to get started'}
                </p>
              </div>
            ) : (
              filtered.map(evt => {
                const colors = getEventColors(evt.eventType || evt.tags?.[0], isDark);
                return (
                  <motion.div
                    key={evt.id}
                    whileHover={{ x: 3 }}
                    onClick={() => { setSelected(evt); setShowModal(true); }}
                    className={cn('flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all group',
                      isDark
                        ? 'border-white/[0.06] bg-white/[0.03] hover:bg-white/[0.06]'
                        : 'border-slate-200 bg-white hover:bg-slate-50 shadow-sm'
                    )}
                  >
                    <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${colors.dot}`} />
                    <div className="flex-1 min-w-0">
                      <p className={cn('text-sm font-semibold truncate', isDark ? 'text-white' : 'text-slate-800')}>{evt.title}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-400 dark:text-white/40">
                        {(() => {
                          const eventDate = evt.start || evt.startDate;
                          if (!eventDate) return null;
                          const dateObj = new Date(eventDate);
                          return (
                            <span className="flex items-center gap-1"><Clock className="h-3 w-3" />
                              {dateObj.toLocaleDateString()} · {dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          );
                        })()}
                        {evt.location && (
                          <span className="flex items-center gap-1 truncate"><MapPin className="h-3 w-3" />{evt.location}</span>
                        )}
                        {evt.attendees?.length > 0 && (
                          <span className="flex items-center gap-1"><Users className="h-3 w-3" />{evt.attendees.length}</span>
                        )}
                      </div>
                    </div>
                    {evt.metadata?.caseNumber && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-300 shrink-0">
                        {evt.metadata.caseNumber}
                      </span>
                    )}
                  </motion.div>
                );
              })
            )}
          </div>
        )}

        {/* ── 7-Day Week View ── */}
        {view === 'week' && (() => {
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          weekStart.setHours(0, 0, 0, 0);
          const weekDays = Array.from({ length: 7 }, (_, i) => {
            const d = new Date(weekStart);
            d.setDate(weekStart.getDate() + i);
            return d;
          });
          const hours = Array.from({ length: 17 }, (_, i) => i + 6); // 6 AM to 10 PM
          const now = new Date();

          return (
            <div className="flex-1 p-4 overflow-hidden flex flex-col">
              <div
                className={cn(
                  'flex-1 flex flex-col rounded-2xl border overflow-hidden shadow-xs',
                  isDark ? 'border-white/[0.08] bg-[#0d1122]' : 'border-slate-200/90 bg-white'
                )}
              >
                {/* Week Day Header Row */}
                <div
                  className={cn(
                    'grid grid-cols-[56px_repeat(7,1fr)] border-b shrink-0',
                    isDark ? 'bg-[#0b0f1f] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'
                  )}
                >
                  <div className="py-2.5 text-center text-[10px] font-semibold opacity-40">TIME</div>
                  {weekDays.map((d, idx) => {
                    const isT = isToday(d);
                    return (
                      <div
                        key={idx}
                        className={cn(
                          'py-2 text-center border-l',
                          isDark ? 'border-white/[0.06]' : 'border-slate-200/70',
                          isT && (isDark ? 'bg-blue-950/35' : 'bg-blue-50/60')
                        )}
                      >
                        <div className={cn('text-[10px] font-bold uppercase tracking-wider', mutedTextClass)}>
                          {DAYS[d.getDay()]}
                        </div>
                        <div
                          className={cn(
                            'mt-0.5 mx-auto w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold',
                            isT ? 'bg-blue-600 text-white shadow-sm' : isDark ? 'text-white/80' : 'text-slate-800'
                          )}
                        >
                          {d.getDate()}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Scrollable Hourly Grid */}
                <div className="flex-1 overflow-y-auto">
                  {hours.map((hour) => {
                    const label = hour === 12 ? '12 PM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
                    return (
                      <div
                        key={hour}
                        className={cn(
                          'grid grid-cols-[56px_repeat(7,1fr)] border-b min-h-[52px]',
                          isDark ? 'border-white/[0.05]' : 'border-slate-100'
                        )}
                      >
                        <div className={cn('pr-2 pt-1 text-right text-[10px] font-medium tabular-nums', mutedTextClass)}>
                          {label}
                        </div>
                        {weekDays.map((d, colIdx) => {
                          const slotEvents = eventsFor(d).filter((ev) => {
                            const s = new Date(ev.start || ev.startDate || d);
                            if (ev.allDay) return hour === 6;
                            return s.getHours() === hour;
                          });
                          const isCurrentSlot = isToday(d) && now.getHours() === hour;
                          return (
                            <div
                              key={colIdx}
                              onClick={() => {
                                setSelected({
                                  id: '',
                                  title: '',
                                  start: new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, 0),
                                  end: new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour + 1, 0),
                                  allDay: false,
                                } as any);
                                setShowModal(true);
                              }}
                              className={cn(
                                'relative p-1 border-l space-y-1 cursor-pointer transition-colors',
                                isDark
                                  ? 'border-white/[0.05] hover:bg-white/[0.03]'
                                  : 'border-slate-100 hover:bg-blue-50/35'
                              )}
                            >
                              {isCurrentSlot && (
                                <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-rose-500 z-10 pointer-events-none">
                                  <span className="absolute -left-1 -top-1 w-2.5 h-2.5 rounded-full bg-rose-500" />
                                </div>
                              )}
                              {slotEvents.map((evt) => (
                                <CalendarEventPill
                                  key={evt.id}
                                  event={evt}
                                  onClick={(e) => { setSelected(e); setShowModal(true); }}
                                  onDelete={handleDelete}
                                  compact
                                />
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* ═══ RIGHT PANEL ════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {panelOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: panelWidth, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: isResizingPanel ? 0 : 0.2, ease: 'easeInOut' }}
            className={cn('overflow-hidden flex flex-col relative select-none', rightPanelClass)}
            style={{ width: `${panelWidth}px`, minWidth: '220px', maxWidth: '700px' }}
          >
            {/* Draggable Left Resize Handle */}
            <div
              onMouseDown={(e) => {
                e.preventDefault();
                setIsResizingPanel(true);
              }}
              onDoubleClick={() => setPanelWidth(320)}
              title="Drag to resize Smart Panel (double-click to reset)"
              className="w-2 hover:w-3 cursor-col-resize absolute left-0 top-0 bottom-0 z-30 flex items-center justify-center transition-all bg-transparent hover:bg-indigo-500/30 group"
            >
              <div className="w-0.5 h-8 bg-slate-400/40 dark:bg-white/20 rounded-full group-hover:bg-indigo-400 group-hover:h-12 transition-all" />
            </div>

            {/* Panel header */}
            <div className={cn('flex items-center justify-between px-4 py-3 border-b', borderClass)}>
              <div className="flex items-center gap-2">
                <Zap className="h-3.5 w-3.5 text-yellow-500" />
                <span className="text-xs font-bold uppercase tracking-wider opacity-60">Smart Panel</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleDeduplicate}
                  title="Purge duplicate events across entire calendar"
                  className="px-2 py-0.5 rounded text-[10px] font-semibold text-amber-500 hover:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 flex items-center gap-1 transition cursor-pointer"
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>Deduplicate</span>
                </button>
                <button onClick={() => setPanelOpen(false)} className="opacity-40 hover:opacity-80 transition-colors ml-1 cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="p-4 space-y-5 overflow-y-auto flex-1">
              {/* Today's events with Select All & Bulk Delete */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <p className={cn('text-[10px] font-bold uppercase tracking-widest', mutedTextClass)}>Today</p>
                    {todayEvents.length > 0 && (
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        {todayEvents.length}
                      </span>
                    )}
                  </div>

                  {todayEvents.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleSelectAllToday}
                        className="text-[10px] font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer select-none"
                      >
                        {selectedTodayIds.length === todayEvents.length && todayEvents.length > 0 ? (
                          <>
                            <CheckSquare className="w-3 h-3 text-blue-500" />
                            <span>Deselect</span>
                          </>
                        ) : (
                          <>
                            <Square className="w-3 h-3 opacity-60" />
                            <span>Select All</span>
                          </>
                        )}
                      </button>

                      {selectedTodayIds.length > 0 && (
                        <button
                          type="button"
                          onClick={handleDeleteSelectedToday}
                          className="px-1.5 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-[10px] font-semibold flex items-center gap-1 transition cursor-pointer"
                          title="Delete selected events"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete ({selectedTodayIds.length})</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {todayEvents.length === 0 ? (
                  <p className="text-xs opacity-50">No events today</p>
                ) : (
                  <div className="space-y-1.5">
                    {todayEvents.map(e => {
                      const isSelected = selectedTodayIds.includes(e.id);
                      return (
                        <div key={e.id} className="group relative flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(ev) => handleToggleEventSelect(e.id, ev)}
                            className="p-0.5 rounded hover:bg-slate-200/50 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
                            title={isSelected ? 'Deselect event' : 'Select event'}
                          >
                            {isSelected ? (
                              <CheckSquare className="w-3.5 h-3.5 text-blue-500" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-slate-400 opacity-60 group-hover:opacity-100" />
                            )}
                          </button>
                          <div className="flex-1 min-w-0">
                            <CalendarEventPill
                              event={e}
                              onClick={ev => { setSelected(ev); setShowModal(true); }}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              deleteEvent(e.id);
                              setSelectedTodayIds(prev => prev.filter(id => id !== e.id));
                            }}
                            className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-rose-500/20 text-slate-400 hover:text-rose-500 transition cursor-pointer shrink-0"
                            title="Delete this event"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Quick actions */}
              <div>
                <p className={cn('text-[10px] font-bold uppercase tracking-widest mb-2', mutedTextClass)}>Quick Actions</p>
                <div className="space-y-1.5">
                  {[
                    { icon: Plus, label: 'New Event', action: () => { setSelected(null); setShowModal(true); } },
                    { icon: Sparkles, label: 'Clean & Deduplicate', action: handleDeduplicate },
                    { icon: Zap, label: 'Sync Tasks & Deadlines', action: handleSyncTasks },
                    { icon: List, label: 'Bulk Manager & Merge', action: () => navigate('/calendar/bulk') },
                    {
                      icon: Download,
                      label: `Export Calendar (.ics)`,
                      action: () => {
                        exportCalendarToIcs(events);
                        toast.success(`Exported ${events.length} calendar events to .ics`);
                      },
                    },
                  ].map(({ icon: Icon, label, action }) => (
                    <button key={label} onClick={action}
                      className={cn('w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-all cursor-pointer',
                        isDark
                          ? 'text-white/50 hover:text-white hover:bg-white/[0.06] border-transparent hover:border-white/[0.08]'
                          : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50 border-transparent hover:border-slate-200 shadow-sm bg-white'
                      )}>
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* External Calendar Sync (.ics — Zero-OAuth Google/Outlook) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className={cn('text-[10px] font-bold uppercase tracking-widest', mutedTextClass)}>
                    External Sync (.ics)
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowIcsInput((v) => !v)}
                    className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Link2 className="h-3 w-3" />
                    {showIcsInput ? 'Cancel' : '+ Add Feed'}
                  </button>
                </div>

                {showIcsInput && (
                  <form onSubmit={handleAddAndSyncIcs} className={cn('p-2.5 rounded-lg border mb-2 space-y-2', isDark ? 'bg-white/[0.03] border-white/[0.08]' : 'bg-slate-50 border-slate-200')}>
                    <input
                      value={icsName}
                      onChange={(e) => setIcsName(e.target.value)}
                      placeholder="Label (e.g. Google Calendar)"
                      className={cn('w-full px-2.5 py-1.5 text-xs rounded-md border focus:outline-none', inputClass)}
                    />
                    <input
                      value={icsUrl}
                      onChange={(e) => setIcsUrl(e.target.value)}
                      placeholder="Paste private .ics URL..."
                      required
                      className={cn('w-full px-2.5 py-1.5 text-xs rounded-md border focus:outline-none', inputClass)}
                    />
                    <button
                      type="submit"
                      disabled={!!syncingFeedId}
                      className="w-full py-1.5 rounded-md text-xs font-semibold bg-gradient-to-r from-[#0f172a] to-[#1e3a8a] hover:brightness-110 text-white transition cursor-pointer disabled:opacity-50"
                    >
                      {syncingFeedId ? 'Syncing feed...' : 'Subscribe & Sync Now'}
                    </button>
                    <details
                      open
                      className={cn(
                        'rounded-md border p-2 text-[10px] leading-relaxed',
                        isDark
                          ? 'bg-slate-900/60 border-white/10 text-slate-300'
                          : 'bg-white border-slate-200 text-slate-600'
                      )}
                    >
                      <summary className="font-semibold cursor-pointer select-none text-blue-600 dark:text-sky-400">
                        Quick Setup: Private Google / Outlook Sync (No API Key)
                      </summary>
                      <div className="mt-1.5 space-y-1">
                        <p className="opacity-85">
                          No Google API key or OAuth needed — your calendar stays <strong>100% private</strong>:
                        </p>
                        <ol className="list-decimal pl-3.5 space-y-0.5">
                          <li>
                            In <strong>Google Calendar → Settings and sharing</strong>, keep{' '}
                            <em>&ldquo;Make available to public&rdquo;</em> <strong>unchecked</strong>.
                          </li>
                          <li>
                            Scroll to <strong>Integrate calendar</strong> and copy{' '}
                            <strong>Secret address in iCal format</strong> (ends in <code>/basic.ics</code>).
                          </li>
                          <li>
                            Paste it above and click <strong>Subscribe &amp; Sync Now</strong> to pull full titles,
                            times, locations &amp; notes.
                          </li>
                        </ol>
                        <p className="opacity-75 pt-0.5">
                          Tip: Public links only show &ldquo;Busy&rdquo; unless details are exposed. Also supports
                          Outlook &amp; Apple iCloud <code>.ics</code> / <code>webcal://</code> links.
                        </p>
                      </div>
                    </details>
                  </form>
                )}

                {icsFeeds.length === 0 ? (
                  <p className="text-[11px] opacity-50 leading-snug">
                    No external feeds yet. Paste a Google/Outlook `.ics` link to sync without OAuth.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {icsFeeds.map((feed) => (
                      <div
                        key={feed.id}
                        className={cn(
                          'flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs',
                          isDark ? 'bg-white/[0.03] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                        )}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{feed.name}</p>
                          <p className="text-[10px] opacity-50 truncate">
                            {feed.eventCount ?? 0} events
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleRefreshIcsFeed(feed)}
                            disabled={syncingFeedId === feed.id}
                            title="Refresh ICS feed"
                            className="p-1 rounded hover:bg-blue-500/15 text-blue-500 cursor-pointer"
                          >
                            <RefreshCw className={cn('h-3 w-3', syncingFeedId === feed.id && 'animate-spin')} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveIcsFeed(feed.id)}
                            title="Remove feed"
                            className="p-1 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Calendar legend */}
              <div>
                <p className={cn('text-[10px] font-bold uppercase tracking-widest mb-2', mutedTextClass)}>Categories</p>
                <div className="space-y-1.5">
                  {[
                    { type: 'court-date', label: 'Key Deadlines' },
                    { type: 'deposition', label: 'Meetings & Calls' },
                    { type: 'qme', label: 'Client / External' },
                    { type: 'transit', label: 'Travel Buffers' },
                    { type: 'preparation', label: 'Prep & Review' },
                    { type: 'deep_work', label: 'Deep Work' },
                  ].map(({ type, label }) => {
                    const c = getEventColors(type, isDark);
                    return (
                      <div key={type} className="flex items-center gap-2 text-xs opacity-80">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${c.dot}`} />
                        {label}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Day Overflow Agenda Drawer (+X more) */}
      {dayDrawerDate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 backdrop-blur-xs"
          onClick={() => setDayDrawerDate(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md h-full p-5 overflow-y-auto border-l shadow-2xl ${
              isDark ? 'bg-[#0b1120] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold">
                  {dayDrawerDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                </h3>
                <p className="text-xs text-slate-500">{eventsFor(dayDrawerDate).length} scheduled events</p>
              </div>
              <button
                type="button"
                onClick={() => setDayDrawerDate(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2">
              {eventsFor(dayDrawerDate).map(evt => (
                <CalendarEventPill
                  key={evt.id}
                  event={evt}
                  onClick={(ev) => {
                    setDayDrawerDate(null);
                    setSelected(ev);
                    setShowModal(true);
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Event Modal ── */}
      {showModal && (
        <EnhancedCalendarEventModal
          isOpen={showModal}
          event={selected}
          onClose={() => { setShowModal(false); setSelected(null); }}
          onSave={handleEventSave}
          onDelete={selected ? () => handleDelete(selected.id) : undefined}
        />
      )}
    </div>
  );
}
