import React from 'react';
import { Check, Sparkles, Clock, Users, ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ReceiptChecklistCardProps {
  lines: string[];
  className?: string;
}

/**
 * Renders structured agent action receipts in the exact aesthetic of the sovereign practice controller:
 * ✓ Topic → Outcome · Detail metrics
 */
export const ReceiptChecklistCard: React.FC<ReceiptChecklistCardProps> = ({ lines, className }) => {
  if (!lines || lines.length === 0) return null;

  return (
    <div className={cn(
      "my-3 p-4 rounded-2xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 shadow-2xs font-mono text-xs space-y-2",
      className
    )}>
      {lines.map((line, idx) => {
        const clean = line.replace(/^[✓\u2713\-*•]\s*/, '').trim();
        const arrowSplit = clean.split(/\s*→\s*|\s*->\s*/);
        const title = arrowSplit[0] || clean;
        const remainder = arrowSplit[1] || '';

        const dotParts = remainder ? remainder.split(/\s*·\s*|\s*\*\s*/) : [];

        return (
          <div key={idx} className="flex items-start gap-2.5 leading-relaxed text-slate-800 dark:text-slate-200">
            <span className="text-emerald-500 dark:text-emerald-400 font-bold shrink-0 select-none">
              ✓
            </span>
            <div className="flex-1 flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="font-bold text-slate-900 dark:text-slate-100">{title}</span>
              {remainder && (
                <>
                  <span className="text-slate-400 dark:text-slate-500 font-sans">→</span>
                  {dotParts.length > 0 ? (
                    dotParts.map((part, pIdx) => (
                      <React.Fragment key={pIdx}>
                        {pIdx > 0 && <span className="text-slate-300 dark:text-slate-600 font-bold select-none">·</span>}
                        <span className={cn(pIdx === 0 ? "text-slate-700 dark:text-slate-300" : "text-slate-500 dark:text-slate-400")}>
                          {part}
                        </span>
                      </React.Fragment>
                    ))
                  ) : (
                    <span className="text-slate-600 dark:text-slate-400">{remainder}</span>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface CrossAgentCardProps {
  sourceAgents: string[];
  content: string;
  className?: string;
}

/**
 * Renders parallel cross-agent collaboration handoffs (e.g. "Messages from Account Manager and Chief")
 */
export const CrossAgentCollaborationCard: React.FC<CrossAgentCardProps> = ({ sourceAgents, content, className }) => {
  return (
    <div className={cn(
      "my-3 p-3.5 rounded-2xl bg-purple-500/[0.04] dark:bg-purple-500/[0.07] border border-purple-500/20 text-xs shadow-2xs space-y-1.5",
      className
    )}>
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
        <Users className="h-3 w-3 text-purple-500" />
        <span>Messages from {sourceAgents.join(' and ')}</span>
      </div>
      <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium pl-1">
        {content}
      </p>
    </div>
  );
};

