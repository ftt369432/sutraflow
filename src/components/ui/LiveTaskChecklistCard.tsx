import React from 'react';
import { CheckCircle2, Circle, Loader2, AlertCircle, MinusCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

export type LiveTaskStepStatus = 'pending' | 'in_progress' | 'done' | 'failed' | 'skipped';

export interface LiveTaskStep {
  title: string;
  status: LiveTaskStepStatus;
}

interface LiveTaskChecklistCardProps {
  steps: LiveTaskStep[];
  title?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Antigravity-style Contained Live Task Checklist Card
 * Renders a crisp sculpted container with live checkmark progression
 * (pending -> in_progress -> done) inside Agent HQ and Workbench streams.
 */
export const LiveTaskChecklistCard: React.FC<LiveTaskChecklistCardProps> = ({
  steps,
  title,
  compact = false,
  className
}) => {
  if (!steps || steps.length === 0) return null;

  const doneCount = steps.filter((s) => s.status === 'done').length;
  const isRunning = steps.some((s) => s.status === 'in_progress');
  const allDone = doneCount === steps.length;

  return (
    <div
      className={cn(
        'w-full rounded-2xl border transition-all duration-200',
        'bg-white/95 dark:bg-[#111827]/95',
        isRunning
          ? 'border-blue-200/90 dark:border-blue-500/35 shadow-[0_6px_20px_-8px_rgba(37,99,235,0.18),inset_0_1px_0_rgba(255,255,255,0.85)]'
          : 'border-slate-200/85 dark:border-white/[0.08] shadow-[0_4px_16px_-8px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.8)]',
        compact ? 'px-3.5 py-2.5' : 'px-4 py-3',
        className
      )}
    >
      {(title || isRunning) && (
        <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-slate-100 dark:border-white/[0.06]">
          <span className="text-[11px] font-semibold tracking-tight text-slate-600 dark:text-slate-300">
            {title || (allDone ? 'Completed steps' : 'Working through steps')}
          </span>
          <span
            className={cn(
              'text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full',
              allDone
                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
            )}
          >
            {doneCount}/{steps.length}
          </span>
        </div>
      )}

      <ul className="space-y-2">
        {steps.map((step, idx) => (
          <li
            key={`${idx}-${step.title}`}
            className="flex items-center gap-2.5 text-[13px] leading-snug"
          >
            {step.status === 'done' ? (
              <CheckCircle2 className="w-4 h-4 text-slate-500 dark:text-emerald-400 shrink-0" />
            ) : step.status === 'in_progress' ? (
              <Loader2 className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />
            ) : step.status === 'failed' ? (
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            ) : step.status === 'skipped' ? (
              <MinusCircle className="w-4 h-4 text-slate-400 shrink-0" />
            ) : (
              <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
            )}

            <span
              className={cn(
                'truncate',
                step.status === 'in_progress'
                  ? 'font-semibold text-slate-900 dark:text-white'
                  : step.status === 'done'
                    ? 'text-slate-600 dark:text-slate-300'
                    : step.status === 'failed'
                      ? 'text-rose-600 dark:text-rose-400 font-medium'
                      : 'text-slate-400 dark:text-slate-500'
              )}
            >
              {step.title}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
