import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { cn } from '../../../lib/utils';

interface ApprovalsQueueTabProps {
  approvalQueue: any[];
  authorizeApprovalItem: (id: string) => void;
  rejectApprovalItem: (id: string) => void;
}

export const ApprovalsQueueTab: React.FC<ApprovalsQueueTabProps> = ({
  approvalQueue,
  authorizeApprovalItem,
  rejectApprovalItem
}) => {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wider">1-Click Human Approval Queue</h3>
        <p className="text-xs text-gray-500 dark:text-slate-400">
          Direct Report Protocol: AI Employees stage high-stakes external actions (emails, filings, transactions) here for your review before dispatch.
        </p>
      </div>

      {approvalQueue.length === 0 ? (
        <div className="p-8 rounded-xl bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-center text-gray-500 dark:text-slate-400 text-xs">
          Zero pending items in approval queue. All agent actions have been resolved.
        </div>
      ) : (
        <div className="space-y-3">
          {approvalQueue.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-md"
            >
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                    item.status === 'pending' ? "bg-amber-500/10 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40" :
                    item.status === 'authorized' ? "bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40" :
                    "bg-red-500/10 dark:bg-red-500/20 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-500/40"
                  )}>
                    {item.status}
                  </span>
                  <span className="text-xs text-gray-600 dark:text-slate-400">Staged by <strong>{item.employeeName}</strong></span>
                  <span className="text-xs text-gray-400 dark:text-slate-500">•</span>
                  <span className="text-xs text-cyan-600 dark:text-cyan-400 font-mono capitalize">{item.actionType.replace('_', ' ')}</span>
                </div>

                <h4 className="font-bold text-gray-900 dark:text-white text-sm">{item.title}</h4>
                {item.recipientOrTarget && (
                  <p className="text-xs text-gray-600 dark:text-slate-300">
                    Target Recipient: <span className="font-mono text-emerald-600 dark:text-emerald-400">{item.recipientOrTarget}</span>
                  </p>
                )}
                <pre className="p-3 rounded bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 text-[11px] text-gray-800 dark:text-slate-300 font-mono whitespace-pre-wrap max-h-36 overflow-y-auto">
                  {item.previewContent}
                </pre>
              </div>

              {item.status === 'pending' && (
                <div className="flex md:flex-col items-center gap-2 shrink-0">
                  <button
                    onClick={() => authorizeApprovalItem(item.id)}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-md"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Authorize & Dispatch
                  </button>
                  <button
                    onClick={() => rejectApprovalItem(item.id)}
                    className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/40 text-gray-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 text-xs font-semibold border border-gray-200 dark:border-slate-700 transition-colors"
                  >
                    Reject / Revise
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

