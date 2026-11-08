import React from 'react';
import {
  Sparkles,
  ChevronDown,
  Mic,
  MicOff,
  Zap,
  TrendingUp,
  Scale,
  DollarSign,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  Send,
  Clock,
  Database
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { AIEmployee, WorkstreamTask } from '../../../services/agents/employeeTypes';
import { renderEmployeeIcon } from './bizUtils';

interface MissionControlTabProps {
  workingNowCount: number;
  pendingApprovalsCount: number;
  readyToReviewCount: number;
  selectedArea: string;
  setSelectedArea: (val: string) => void;
  macroInput: string;
  setMacroInput: (val: string) => void;
  isListening: boolean;
  toggleVoiceInput: () => void;
  handleDecomposeGoal: (customGoal?: string) => void;
  isDecomposing: boolean;
  approvalQueue: any[];
  authorizeApprovalItem: (id: string) => void;
  rejectApprovalItem: (id: string) => void;
  activeBriefing: any;
  handleCommitVault: () => void;
  vaultNotice: string | null;
  employees: AIEmployee[];
  selectedTask: WorkstreamTask | null;
  setSelectedTask: (task: WorkstreamTask) => void;
  handleStageForApproval: (task: WorkstreamTask) => void;
}

export const MissionControlTab: React.FC<MissionControlTabProps> = ({
  workingNowCount,
  pendingApprovalsCount,
  readyToReviewCount,
  selectedArea,
  setSelectedArea,
  macroInput,
  setMacroInput,
  isListening,
  toggleVoiceInput,
  handleDecomposeGoal,
  isDecomposing,
  approvalQueue,
  authorizeApprovalItem,
  rejectApprovalItem,
  activeBriefing,
  handleCommitVault,
  vaultNotice,
  employees,
  selectedTask,
  setSelectedTask,
  handleStageForApproval
}) => {
  return (
    <div className="space-y-6">
      {/* Top 4 Counter Metric Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-900/80 border border-gray-200 dark:border-slate-800 text-center">
          <span className="block text-2xl font-black text-cyan-600 dark:text-cyan-400">{workingNowCount}</span>
          <span className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Working Now</span>
        </div>
        <div className={cn(
          "p-4 rounded-xl border text-center transition-all",
          pendingApprovalsCount > 0
            ? "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-500/60 text-amber-700 dark:text-amber-300"
            : "bg-gray-50 dark:bg-slate-900/80 border-gray-200 dark:border-slate-800 text-gray-500 dark:text-slate-400"
        )}>
          <span className={cn(
            "block text-2xl font-black",
            pendingApprovalsCount > 0 ? "text-amber-600 dark:text-amber-400 animate-pulse" : "text-gray-400 dark:text-slate-500"
          )}>
            {pendingApprovalsCount}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wider">Needs You</span>
        </div>
        <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-900/80 border border-gray-200 dark:border-slate-800 text-center">
          <span className="block text-2xl font-black text-emerald-600 dark:text-emerald-400">{readyToReviewCount}</span>
          <span className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Ready to Review</span>
        </div>
        <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-900/80 border border-gray-200 dark:border-slate-800 text-center">
          <span className="block text-2xl font-black text-gray-400 dark:text-slate-500">0</span>
          <span className="text-[11px] font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Problems</span>
        </div>
      </div>

      {/* "While You Were Away" / Morning Executive Briefing Banner */}
      <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-slate-900/60 border border-gray-200 dark:border-slate-800/80 flex items-center justify-between text-xs text-gray-700 dark:text-slate-300">
        <div className="flex items-center gap-2.5">
          <span className="px-2 py-0.5 rounded bg-cyan-500/10 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 font-bold text-[10px]">
            WHILE YOU WERE AWAY
          </span>
          <span>Executive Sitrep synced with Sovereign Vault • All overnight routines completed.</span>
        </div>
        <span className="text-gray-400 dark:text-slate-500 font-mono text-[11px]">Synced Today at 9:00 AM</span>
      </div>

      {/* THE UNIVERSAL DELEGATE & VOICE BAR ("JUST TALK TO IT") */}
      <div className="p-5 rounded-2xl bg-gradient-to-b from-gray-50 to-white dark:from-slate-900 dark:to-slate-900/90 border border-gray-200 dark:border-slate-800 shadow-lg space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-orange-500" />
            Delegate to Team Coordinator
          </label>
          <span className="text-[11px] text-gray-400 dark:text-slate-400">Speak naturally or type your directive</span>
        </div>

        <div className="flex flex-col md:flex-row items-stretch gap-2.5">
          {/* Area Selector Dropdown */}
          <div className="relative md:w-56 shrink-0">
            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="w-full appearance-none px-3.5 py-3 rounded-xl bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-700/80 text-gray-900 dark:text-slate-200 text-xs font-semibold focus:outline-none focus:border-orange-500 pr-8 cursor-pointer shadow-sm"
            >
              <option value="auto">Auto — Choose Area</option>
              <option value="revenue">Revenue & Outbound (CRO)</option>
              <option value="legal">Workers' Comp Litigation</option>
              <option value="finance">Statutory Billing & Audit</option>
              <option value="operations">Operations & Sovereign SOPs</option>
            </select>
            <ChevronDown className="h-4 w-4 text-gray-400 dark:text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Main Prompt Input Bar */}
          <div className="flex-1 relative flex items-center">
            <input
              type="text"
              value={macroInput}
              onChange={(e) => setMacroInput(e.target.value)}
              placeholder={isListening ? "Listening to your voice..." : "What do you want your team to get done?"}
              className={cn(
                "w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-950 border text-gray-900 dark:text-white text-sm focus:outline-none pr-12 transition-all shadow-sm",
                isListening
                  ? "border-red-500 ring-2 ring-red-500/20 placeholder-red-400"
                  : "border-gray-300 dark:border-slate-700/80 focus:border-orange-500"
              )}
              onKeyDown={(e) => e.key === 'Enter' && handleDecomposeGoal()}
            />

            {/* Voice Input Microphone Button */}
            <button
              type="button"
              onClick={toggleVoiceInput}
              className={cn(
                "absolute right-2.5 p-2 rounded-lg transition-all",
                isListening
                  ? "bg-red-500 text-white animate-pulse"
                  : "text-gray-400 hover:text-orange-500 hover:bg-gray-100 dark:hover:bg-slate-800"
              )}
              title={isListening ? "Stop listening" : "Click to speak voice directive"}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
          </div>

          {/* Delegate Button */}
          <button
            onClick={() => handleDecomposeGoal()}
            disabled={isDecomposing}
            className={cn(
              "px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md shrink-0",
              isDecomposing
                ? "bg-orange-800 text-orange-200 cursor-not-allowed animate-pulse"
                : "bg-orange-600 hover:bg-orange-500 text-white"
            )}
          >
            <Zap className={cn("h-4 w-4", isDecomposing && "animate-spin")} />
            {isDecomposing ? "Deploying with NVIDIA..." : "Delegate"}
          </button>
        </div>

        {/* Quick Strategic Presets */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="text-gray-400 dark:text-slate-500">Quick Shortcuts:</span>
          <button
            onClick={() => {
              const goal = "Prospect 50 TPA claims directors on LinkedIn and stage outbound LC § 4622 penalty demand letters.";
              setMacroInput(goal);
              handleDecomposeGoal(goal);
            }}
            className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-slate-700 transition-colors flex items-center gap-1.5"
          >
            <TrendingUp className="h-3 w-3 text-orange-500" />
            Outbound CRO Outreach
          </button>
          <button
            onClick={() => {
              const goal = "Audit unreviewed QME records for John Ureno and draft formal 28-line objection under LC § 4062.3.";
              setMacroInput(goal);
              handleDecomposeGoal(goal);
            }}
            className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-slate-700 transition-colors flex items-center gap-1.5"
          >
            <Scale className="h-3 w-3 text-cyan-500" />
            28-Line Legal Objection
          </button>
          <button
            onClick={() => {
              const goal = "Audit delinquent treatment and medical-legal ledgers past 60 days, calculating 10% penalty and 7% interest.";
              setMacroInput(goal);
              handleDecomposeGoal(goal);
            }}
            className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-slate-700 transition-colors flex items-center gap-1.5"
          >
            <DollarSign className="h-3 w-3 text-emerald-500" />
            LC § 4622 Interest Audit
          </button>
        </div>
      </div>

      {/* "NEEDS YOU" SECTION */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-amber-500" />
            Needs You
          </h3>
          <span className="text-[11px] text-gray-500">
            {pendingApprovalsCount === 0 ? "ALL CLEAR" : `${pendingApprovalsCount} Action(s) Waiting For Sign-off`}
          </span>
        </div>

        {pendingApprovalsCount === 0 ? (
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-800/80 text-center text-gray-500 dark:text-slate-400 text-xs">
            All Clear — No pending agent approvals or questions. Review Open Loops for business decisions.
          </div>
        ) : (
          <div className="space-y-3">
            {approvalQueue.filter(item => item.status === 'pending').map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-500/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-md"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-amber-500/10 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-400/30 dark:border-amber-500/40 text-[10px] font-bold uppercase">
                      {item.actionType.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-gray-600 dark:text-slate-400">Staged by <strong>{item.employeeName}</strong></span>
                    {item.recipientOrTarget && (
                      <span className="text-xs text-emerald-600 dark:text-emerald-400 font-mono">→ {item.recipientOrTarget}</span>
                    )}
                  </div>
                  <h4 className="font-bold text-gray-900 dark:text-white text-sm">{item.title}</h4>
                  <pre className="p-3 rounded bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 text-[11px] text-gray-800 dark:text-slate-300 font-mono whitespace-pre-wrap max-h-32 overflow-y-auto">
                    {item.previewContent}
                  </pre>
                </div>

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
                    className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/40 text-gray-700 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 text-xs font-semibold border border-gray-300 dark:border-slate-700 transition-colors"
                  >
                    Reject / Revise
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* "READY TO REVIEW" SECTION */}
      {activeBriefing && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Ready to Review ({activeBriefing.workstreams.length} Workstreams)
            </h3>
            <button
              onClick={handleCommitVault}
              className="px-3 py-1 rounded-lg bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 text-xs font-semibold border border-gray-200 dark:border-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <Database className="h-3.5 w-3.5 text-cyan-500" />
              Commit to Vault
            </button>
          </div>

          {vaultNotice && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {vaultNotice}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeBriefing.workstreams.map((task: WorkstreamTask) => {
              const assignedEmp = employees.find((e) => e.id === task.assignedEmployeeId) || employees[0];
              return (
                <div
                  key={task.id}
                  onClick={() => setSelectedTask(task)}
                  className={cn(
                    "p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between",
                    selectedTask?.id === task.id
                      ? "bg-white dark:bg-slate-900 border-cyan-500 shadow-md ring-1 ring-cyan-500/40"
                      : "bg-gray-50/70 dark:bg-slate-900/60 border-gray-200 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                        {task.department}
                      </span>
                      {task.auditReport?.pass ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30 text-[10px] font-semibold flex items-center gap-1">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          Certified Pass
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-500/30 text-[10px] font-semibold flex items-center gap-1">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Audit Flagged
                        </span>
                      )}
                    </div>

                    <h4 className="font-bold text-gray-900 dark:text-white text-sm mb-1">{task.title}</h4>
                    <p className="text-xs text-gray-600 dark:text-slate-400 line-clamp-2 mb-3">{task.description}</p>
                  </div>

                  <div className="pt-3 border-t border-gray-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-gray-700 dark:text-slate-300">
                      {renderEmployeeIcon(assignedEmp.avatarIcon, "h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400")}
                      <span className="font-medium text-[11px]">{assignedEmp.name}</span>
                    </div>

                    {task.status !== 'staged_for_approval' ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStageForApproval(task);
                        }}
                        className="px-2 py-1 rounded bg-amber-500/10 dark:bg-amber-500/20 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 text-[10px] font-semibold flex items-center gap-1 transition-colors"
                      >
                        <Send className="h-2.5 w-2.5" />
                        Stage Approval
                      </button>
                    ) : (
                      <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5" />
                        Staged
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
