import React, { useState } from 'react';
import { cn } from '../../lib/utils';

export interface TimelineTurnItem {
  id: string;
  label: string;
  time?: string;
}

interface TurnTimelineScrubberProps {
  title?: string;
  turns: TimelineTurnItem[];
  activeId?: string | null;
  onJumpToTurn?: (id: string) => void;
}

/**
 * Ultra-minimal Antigravity-style vertical dot scrubber on the left edge of chat.
 * Zero bulk when idle; hovering reveals a crisp floating turn index to jump across long runs.
 */
export const TurnTimelineScrubber: React.FC<TurnTimelineScrubberProps> = ({
  title = 'Conversation Timeline',
  turns,
  activeId,
  onJumpToTurn,
}) => {
  const [hovered, setHovered] = useState(false);

  if (!turns || turns.length < 2) return null;

  const handleJump = (id: string) => {
    if (onJumpToTurn) {
      onJumpToTurn(id);
      return;
    }
    const el = document.getElementById(`turn-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="hidden sm:flex fixed left-auto z-30 items-center pointer-events-auto"
      style={{ top: '50%', transform: 'translateY(-50%)', marginLeft: '6px' }}
    >
      {/* Minimal vertical dot rail */}
      <div className="flex flex-col items-center gap-1.5 py-2 px-1.5 rounded-full hover:bg-slate-200/50 dark:hover:bg-white/5 transition-colors cursor-pointer">
        {turns.slice(-24).map((t, idx) => {
          const isLast = idx === Math.min(turns.length, 24) - 1;
          const isActive = activeId ? activeId === t.id : isLast;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => handleJump(t.id)}
              title={t.label}
              className={cn(
                'rounded-full transition-all cursor-pointer',
                isActive
                  ? 'w-1.5 h-3.5 bg-slate-800 dark:bg-blue-400'
                  : 'w-1.5 h-1.5 bg-slate-300 dark:bg-slate-600 hover:bg-blue-500 dark:hover:bg-blue-400 hover:scale-125'
              )}
            />
          );
        })}
      </div>

      {/* Floating Turn Index Popover on Hover */}
      {hovered && (
        <div className="ml-2 w-72 max-h-80 overflow-y-auto rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-700/80 shadow-xl p-3 animate-in fade-in slide-in-from-left-1 duration-150">
          <div className="pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{title}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{turns.length} turns · click to jump</p>
          </div>
          <div className="space-y-0.5">
            {turns.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  handleJump(t.id);
                  setHovered(false);
                }}
                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors flex items-baseline gap-2 cursor-pointer"
              >
                {t.time && (
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">{t.time}</span>
                )}
                <span className="text-xs text-slate-700 dark:text-slate-200 truncate">{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
