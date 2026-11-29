import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Clock, MapPin, AlignLeft } from 'lucide-react';
import { CalendarEvent } from '../../store/calendarStore';
import { useTheme } from '../../contexts/ThemeContext';

const EVENT_COLORS_DARK: Record<string, { pill: string; dot: string; accent: string }> = {
  'court-date': {
    pill: 'bg-rose-500/15 border-l-rose-400 text-rose-200 hover:bg-rose-500/25',
    dot: 'bg-rose-400',
    accent: 'bg-rose-500',
  },
  deposition: {
    pill: 'bg-amber-500/15 border-l-amber-400 text-amber-200 hover:bg-amber-500/25',
    dot: 'bg-amber-400',
    accent: 'bg-amber-500',
  },
  qme: {
    pill: 'bg-purple-500/15 border-l-purple-400 text-purple-200 hover:bg-purple-500/25',
    dot: 'bg-purple-400',
    accent: 'bg-purple-500',
  },
  transit: {
    pill: 'bg-sky-500/15 border-l-sky-400 text-sky-200 hover:bg-sky-500/25',
    dot: 'bg-sky-400',
    accent: 'bg-sky-500',
  },
  preparation: {
    pill: 'bg-emerald-500/15 border-l-emerald-400 text-emerald-200 hover:bg-emerald-500/25',
    dot: 'bg-emerald-400',
    accent: 'bg-emerald-500',
  },
  deep_work: {
    pill: 'bg-indigo-500/20 border-l-indigo-400 text-indigo-200 hover:bg-indigo-500/30',
    dot: 'bg-indigo-400',
    accent: 'bg-indigo-500',
  },
  meeting: {
    pill: 'bg-blue-500/20 border-l-blue-400 text-blue-200 hover:bg-blue-500/30',
    dot: 'bg-blue-400',
    accent: 'bg-blue-500',
  },
  default: {
    pill: 'bg-slate-700/60 border-l-slate-400 text-slate-200 hover:bg-slate-700/90',
    dot: 'bg-slate-400',
    accent: 'bg-slate-500',
  },
};

const EVENT_COLORS_LIGHT: Record<string, { pill: string; dot: string; accent: string }> = {
  'court-date': {
    pill: 'bg-rose-50/90 border-l-rose-500 text-rose-800 hover:bg-rose-100/90',
    dot: 'bg-rose-500',
    accent: 'bg-rose-500',
  },
  deposition: {
    pill: 'bg-amber-50/90 border-l-amber-500 text-amber-900 hover:bg-amber-100/90',
    dot: 'bg-amber-500',
    accent: 'bg-amber-500',
  },
  qme: {
    pill: 'bg-purple-50/90 border-l-purple-500 text-purple-800 hover:bg-purple-100/90',
    dot: 'bg-purple-500',
    accent: 'bg-purple-500',
  },
  transit: {
    pill: 'bg-sky-50/90 border-l-sky-500 text-sky-800 hover:bg-sky-100/90',
    dot: 'bg-sky-500',
    accent: 'bg-sky-500',
  },
  preparation: {
    pill: 'bg-emerald-50/90 border-l-emerald-500 text-emerald-800 hover:bg-emerald-100/90',
    dot: 'bg-emerald-500',
    accent: 'bg-emerald-500',
  },
  deep_work: {
    pill: 'bg-blue-50/85 border-l-blue-600 text-slate-800 hover:bg-blue-100/90',
    dot: 'bg-blue-600',
    accent: 'bg-blue-600',
  },
  meeting: {
    pill: 'bg-indigo-50/85 border-l-indigo-600 text-indigo-900 hover:bg-indigo-100/90',
    dot: 'bg-indigo-600',
    accent: 'bg-indigo-600',
  },
  default: {
    pill: 'bg-slate-100/90 border-l-slate-500 text-slate-800 hover:bg-slate-200/80',
    dot: 'bg-slate-500',
    accent: 'bg-slate-500',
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
  compact?: boolean;
}

export function CalendarEventPill({ event, onClick, compact = false }: CalendarEventPillProps) {
  const { isDark } = useTheme();
  const colors = getEventColors(event.eventType || event.tags?.[0], isDark);
  const startRaw = event.start || event.startDate;
  const endRaw = event.end || event.endDate;
  const startDate = startRaw ? new Date(startRaw) : null;
  const endDate = endRaw ? new Date(endRaw) : null;

  const pillRef = useRef<HTMLDivElement>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number; placeAbove: boolean } | null>(null);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const handleMouseEnter = () => {
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      const el = pillRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const zoom = parseFloat(getComputedStyle(document.documentElement).zoom || '1') || 1;
      const cardW = 290;
      const vw = window.innerWidth / zoom;
      const rawLeft = rect.left / zoom;
      const clampedLeft = Math.max(12, Math.min(rawLeft, vw - cardW - 12));
      const rectTop = rect.top / zoom;
      const rectBottom = rect.bottom / zoom;
      const placeAbove = rectTop > 190;
      setPopoverPos({
        top: placeAbove ? rectTop - 8 : rectBottom + 8,
        left: clampedLeft,
        placeAbove,
      });
    }, 110);
  };

  const handleMouseLeave = () => {
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    setPopoverPos(null);
  };

  const dateLine = startDate
    ? event.allDay
      ? `${startDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · All day`
      : `${startDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · ${startDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}${
          endDate ? ` – ${endDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''
        }`
    : '';

  return (
    <>
      <motion.div
        ref={pillRef}
        whileHover={{ y: -0.5 }}
        whileTap={{ scale: 0.98 }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={(e) => {
          e.stopPropagation();
          setPopoverPos(null);
          onClick(event);
        }}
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

      {popoverPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              top: popoverPos.top,
              left: popoverPos.left,
              transform: popoverPos.placeAbove ? 'translateY(-100%)' : 'none',
              width: 290,
              zIndex: 9998,
            }}
            className={`pointer-events-none rounded-xl border shadow-2xl overflow-hidden transition-opacity duration-100 ${
              isDark
                ? 'bg-[#0f172a]/98 border-slate-700/90 text-slate-100 shadow-black/60'
                : 'bg-white/98 border-slate-200/95 text-slate-900 shadow-slate-900/15'
            }`}
          >
            <div className={`h-1 w-full ${colors.accent}`} />
            <div className="p-3 space-y-2">
              <div className="flex items-start gap-2">
                <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${colors.dot}`} />
                <p className="text-xs font-bold leading-snug break-words">{event.title}</p>
              </div>

              {dateLine && (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <Clock className="h-3 w-3 shrink-0 opacity-75" />
                  <span>{dateLine}</span>
                </div>
              )}

              {event.location && (
                <div className="flex items-start gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3 w-3 shrink-0 mt-0.5 opacity-75" />
                  <span className="line-clamp-2 break-words">{event.location}</span>
                </div>
              )}

              {event.description && (
                <div className="flex items-start gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <AlignLeft className="h-3 w-3 shrink-0 mt-0.5 opacity-60" />
                  <p className="line-clamp-4 whitespace-pre-line break-words leading-relaxed">
                    {event.description}
                  </p>
                </div>
              )}

              <div className="pt-1 text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                Click to view details or edit
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
