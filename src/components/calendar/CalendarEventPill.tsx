import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Clock,
  MapPin,
  AlignLeft,
  Pencil,
  Trash2,
  X,
  Sparkles,
  Zap,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { CalendarEvent } from '../../store/calendarStore';
import { useTheme } from '../../contexts/ThemeContext';

const EVENT_COLORS_DARK: Record<string, { pill: string; dot: string; accent: string; label: string }> = {
  'court-date': {
    pill: 'bg-rose-500/15 border-l-rose-400 text-rose-200 hover:bg-rose-500/25',
    dot: 'bg-rose-400',
    accent: 'bg-rose-500',
    label: 'Key Deadline',
  },
  deposition: {
    pill: 'bg-amber-500/15 border-l-amber-400 text-amber-200 hover:bg-amber-500/25',
    dot: 'bg-amber-400',
    accent: 'bg-amber-500',
    label: 'Meeting / Call',
  },
  qme: {
    pill: 'bg-purple-500/15 border-l-purple-400 text-purple-200 hover:bg-purple-500/25',
    dot: 'bg-purple-400',
    accent: 'bg-purple-500',
    label: 'Client / External',
  },
  transit: {
    pill: 'bg-sky-500/15 border-l-sky-400 text-sky-200 hover:bg-sky-500/25',
    dot: 'bg-sky-400',
    accent: 'bg-sky-500',
    label: 'Travel Buffer',
  },
  preparation: {
    pill: 'bg-emerald-500/15 border-l-emerald-400 text-emerald-200 hover:bg-emerald-500/25',
    dot: 'bg-emerald-400',
    accent: 'bg-emerald-500',
    label: 'Prep & Review',
  },
  deep_work: {
    pill: 'bg-indigo-500/20 border-l-indigo-400 text-indigo-200 hover:bg-indigo-500/30',
    dot: 'bg-indigo-400',
    accent: 'bg-indigo-500',
    label: 'Deep Work',
  },
  meeting: {
    pill: 'bg-blue-500/20 border-l-blue-400 text-blue-200 hover:bg-blue-500/30',
    dot: 'bg-blue-400',
    accent: 'bg-blue-500',
    label: 'Meeting',
  },
  default: {
    pill: 'bg-slate-700/60 border-l-slate-400 text-slate-200 hover:bg-slate-700/90',
    dot: 'bg-slate-400',
    accent: 'bg-slate-500',
    label: 'Event',
  },
};

const EVENT_COLORS_LIGHT: Record<string, { pill: string; dot: string; accent: string; label: string }> = {
  'court-date': {
    pill: 'bg-rose-50 border-l-rose-500 text-rose-800 hover:bg-rose-100',
    dot: 'bg-rose-500',
    accent: 'bg-rose-500',
    label: 'Key Deadline',
  },
  deposition: {
    pill: 'bg-amber-50 border-l-amber-500 text-amber-900 hover:bg-amber-100',
    dot: 'bg-amber-500',
    accent: 'bg-amber-500',
    label: 'Meeting / Call',
  },
  qme: {
    pill: 'bg-purple-50 border-l-purple-500 text-purple-800 hover:bg-purple-100',
    dot: 'bg-purple-500',
    accent: 'bg-purple-500',
    label: 'Client / External',
  },
  transit: {
    pill: 'bg-sky-50 border-l-sky-500 text-sky-800 hover:bg-sky-100',
    dot: 'bg-sky-500',
    accent: 'bg-sky-500',
    label: 'Travel Buffer',
  },
  preparation: {
    pill: 'bg-emerald-50 border-l-emerald-500 text-emerald-800 hover:bg-emerald-100',
    dot: 'bg-emerald-500',
    accent: 'bg-emerald-500',
    label: 'Prep & Review',
  },
  deep_work: {
    pill: 'bg-blue-50 border-l-blue-600 text-slate-800 hover:bg-blue-100',
    dot: 'bg-blue-600',
    accent: 'bg-blue-600',
    label: 'Deep Work',
  },
  meeting: {
    pill: 'bg-indigo-50 border-l-indigo-600 text-indigo-900 hover:bg-indigo-100',
    dot: 'bg-indigo-600',
    accent: 'bg-indigo-600',
    label: 'Meeting',
  },
  default: {
    pill: 'bg-slate-100 border-l-slate-500 text-slate-800 hover:bg-slate-200',
    dot: 'bg-slate-500',
    accent: 'bg-slate-500',
    label: 'Event',
  },
};

export function getEventColors(eventType?: string, isDark?: boolean) {
  const key = (eventType || '').toLowerCase();
  const colors = isDark ? EVENT_COLORS_DARK : EVENT_COLORS_LIGHT;
  return colors[key] ?? colors['default'];
}

function formatCompactTime(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  const suffix = h >= 12 ? 'p' : 'a';
  const h12 = h % 12 || 12;
  return m === 0 ? `${h12}${suffix}` : `${h12}:${String(m).padStart(2, '0')}${suffix}`;
}

interface CalendarEventPillProps {
  event: CalendarEvent;
  onClick: (event: CalendarEvent) => void;
  onDelete?: (id: string) => void;
  compact?: boolean;
}

export function CalendarEventPill({ event, onClick, onDelete, compact = false }: CalendarEventPillProps) {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const colors = getEventColors(event.eventType || event.tags?.[0], isDark);
  const startRaw = event.start || event.startDate;
  const endRaw = event.end || event.endDate;
  const startDate = startRaw ? new Date(startRaw) : null;
  const endDate = endRaw ? new Date(endRaw) : null;

  const pillRef = useRef<HTMLDivElement>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const [hoverPos, setHoverPos] = useState<{ top: number; left: number; placeAbove: boolean } | null>(null);
  const [pinnedPos, setPinnedPos] = useState<{ top: number; left: number; placeAbove: boolean } | null>(null);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    };
  }, []);

  // Close pinned popover on Escape
  useEffect(() => {
    if (!pinnedPos) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPinnedPos(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pinnedPos]);

  const computeAnchor = (cardW: number, cardH: number) => {
    const el = pillRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const zoom = parseFloat(getComputedStyle(document.documentElement).zoom || '1') || 1;
    const vw = window.innerWidth / zoom;
    const vh = window.innerHeight / zoom;
    const rawLeft = rect.left / zoom;
    const clampedLeft = Math.max(12, Math.min(rawLeft, vw - cardW - 12));
    const rectTop = rect.top / zoom;
    const rectBottom = rect.bottom / zoom;
    const placeAbove = rectTop > cardH + 20 || rectBottom + cardH > vh;
    return {
      top: placeAbove ? Math.max(12, rectTop - 8) : rectBottom + 8,
      left: clampedLeft,
      placeAbove,
    };
  };

  const handleMouseEnter = () => {
    if (pinnedPos) return;
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      const pos = computeAnchor(300, 175);
      if (pos) setHoverPos(pos);
    }, 100);
  };

  const handleMouseLeave = () => {
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    setHoverPos(null);
  };

  const handlePillClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    setHoverPos(null);
    const pos = computeAnchor(360, 240);
    if (pos) {
      setPinnedPos(pos);
    } else {
      onClick(event);
    }
  };

  const fullDateLine = startDate
    ? event.allDay
      ? `${startDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · All day`
      : `${startDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · ${startDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}${
          endDate ? ` – ${endDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''
        }`
    : '';

  const handleSendToWorkbench = () => {
    const prompt = `Help me prepare for this calendar event:\n\n**Event:** ${event.title}\n**When:** ${fullDateLine}${
      event.location ? `\n**Location:** ${event.location}` : ''
    }${event.description ? `\n**Notes:** ${event.description}` : ''}\n\nGive me a crisp action checklist and prep notes.`;
    try {
      sessionStorage.setItem('sutraflow_pending_workbench_prompt', prompt);
    } catch {}
    window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
    setPinnedPos(null);
    navigate('/workbench');
  };

  const handleSendToHQ = () => {
    const prompt = `Create a preparation plan and follow-up tasks for calendar event "${event.title}" (${fullDateLine}).${
      event.description ? `\nNotes: ${event.description}` : ''
    }`;
    try {
      sessionStorage.setItem('sutraflow_pending_hq_prompt', prompt);
    } catch {}
    window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
    setPinnedPos(null);
    navigate('/hq');
  };

  return (
    <>
      <motion.div
        ref={pillRef}
        whileHover={{ y: -0.5 }}
        whileTap={{ scale: 0.98 }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={handlePillClick}
        className={`
          cursor-pointer rounded-[5px] border-l-[3px] transition-all duration-150
          ${colors.pill}
          ${compact ? 'px-1.5 py-[3px] text-[10.5px] leading-tight' : 'px-2 py-1 text-xs'}
          truncate flex items-center gap-1 hover:shadow-sm
        `}
      >
        {startDate && !event.allDay && (
          <span className="opacity-65 font-semibold shrink-0 tabular-nums text-[9.5px]">
            {formatCompactTime(startDate)}
          </span>
        )}
        <span className="truncate font-medium">{event.title}</span>
      </motion.div>

      {/* Instant Solid Hover Preview Card */}
      {hoverPos &&
        !pinnedPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              top: hoverPos.top,
              left: hoverPos.left,
              transform: hoverPos.placeAbove ? 'translateY(-100%)' : 'none',
              width: 300,
              zIndex: 9998,
            }}
            className={`pointer-events-none rounded-2xl border shadow-2xl overflow-hidden ${
              isDark
                ? 'bg-[#0f172a] border-slate-700 text-slate-100 shadow-black/70'
                : 'bg-white border-slate-200 text-slate-900 shadow-slate-900/20'
            }`}
          >
            <div className={`h-1.5 w-full ${colors.accent}`} />
            <div className="p-3.5 space-y-2">
              <div className="flex items-start gap-2.5">
                <span className={`mt-1.5 w-2.5 h-2.5 rounded-[4px] shrink-0 ${colors.dot}`} />
                <p className="text-[13px] font-bold leading-snug break-words">{event.title}</p>
              </div>

              {fullDateLine && (
                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  <span>{fullDateLine}</span>
                </div>
              )}

              {event.location && (
                <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-75" />
                  <span className="line-clamp-2 break-words">{event.location}</span>
                </div>
              )}

              {event.description && (
                <div className="flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-300 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <AlignLeft className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-60" />
                  <p className="line-clamp-3 whitespace-pre-line break-words leading-relaxed">
                    {event.description}
                  </p>
                </div>
              )}

              <div className="pt-1 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                <span>{colors.label}</span>
                <span>Click for quick actions</span>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Interactive Pinned Event Card on Click (Edit / Delete / Prep in Workbench / Agent HQ) */}
      {pinnedPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div
              className="fixed inset-0 z-[9997]"
              onClick={(e) => {
                e.stopPropagation();
                setPinnedPos(null);
              }}
            />
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'fixed',
                top: pinnedPos.top,
                left: pinnedPos.left,
                transform: pinnedPos.placeAbove ? 'translateY(-100%)' : 'none',
                width: 360,
                zIndex: 9999,
              }}
              className={`rounded-2xl border shadow-2xl overflow-hidden ${
                isDark
                  ? 'bg-[#0f172a] border-slate-700 text-slate-100 shadow-black/75'
                  : 'bg-white border-slate-200 text-slate-900 shadow-slate-900/25'
              }`}
            >
              {/* Top Action Bar */}
              <div
                className={`flex items-center justify-between px-3.5 py-2 border-b ${
                  isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span className={`w-2 h-2 rounded-[3px] ${colors.dot}`} />
                  {colors.label}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPinnedPos(null);
                      onClick(event);
                    }}
                    title="Edit event"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        setPinnedPos(null);
                        onDelete(event.id);
                      }}
                      title="Delete event"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPinnedPos(null)}
                    title="Close"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Event Body */}
              <div className="p-4 space-y-3">
                <div>
                  <h3 className="text-[15px] font-bold leading-snug break-words">{event.title}</h3>
                  {fullDateLine && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0 opacity-75" />
                      <span>{fullDateLine}</span>
                    </p>
                  )}
                </div>

                {event.location && (
                  <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                    <span className="break-words">{event.location}</span>
                  </div>
                )}

                {event.description && (
                  <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800 max-h-32 overflow-y-auto">
                    <AlignLeft className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                    <p className="whitespace-pre-line break-words leading-relaxed">{event.description}</p>
                  </div>
                )}

                {event.sourceId && (
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                    <CalendarIcon className="h-3 w-3 shrink-0" />
                    <span>Synced Calendar Feed</span>
                  </div>
                )}

                {/* SutraFlow AI Quick Actions */}
                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSendToWorkbench}
                    className="flex-1 px-3 py-1.5 rounded-xl text-xs font-bold sutra-silver-create shimmer-button-energy flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                    <span>Prep in Workbench</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSendToHQ}
                    className="flex-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0f172a] to-[#1e3a8a] hover:brightness-110 text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Zap className="h-3.5 w-3.5 text-sky-400" />
                    <span>Agent HQ</span>
                  </button>
                </div>
              </div>
            </div>
          </>,
          document.body
        )}
    </>
  );
}
