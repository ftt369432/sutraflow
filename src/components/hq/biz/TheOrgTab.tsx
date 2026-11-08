import React from 'react';
import {
  Edit3,
  FileText,
  Plus,
  TrendingUp,
  Scale,
  DollarSign
} from 'lucide-react';
import { AIEmployee } from '../../../services/agents/employeeTypes';
import { renderEmployeeIcon } from './bizUtils';

interface TheOrgTabProps {
  employees: AIEmployee[];
  executiveTeam: AIEmployee[];
  revenueTeam: AIEmployee[];
  legalTeam: AIEmployee[];
  financeTeam: AIEmployee[];
  setEditingEmployee: (emp: AIEmployee) => void;
  handleViewSop: (emp: AIEmployee) => void;
  addEmployee: (emp: any) => void;
}

export const TheOrgTab: React.FC<TheOrgTabProps> = ({
  employees,
  executiveTeam,
  revenueTeam,
  legalTeam,
  financeTeam,
  setEditingEmployee,
  handleViewSop,
  addEmployee
}) => {
  return (
    <div className="space-y-8">
      {/* Top Apex Node: The Human Principal */}
      <div className="flex flex-col items-center justify-center">
        <div className="p-4 px-8 rounded-2xl bg-gradient-to-r from-orange-50 via-orange-100/50 to-orange-50 dark:from-orange-500/20 dark:via-orange-500/30 dark:to-orange-500/20 border-2 border-orange-300 dark:border-orange-500/60 shadow-lg flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-orange-500 text-white font-black text-lg flex items-center justify-center shadow-md">
            F
          </div>
          <div>
            <h3 className="font-black text-gray-900 dark:text-white text-base">You (The Principal)</h3>
            <p className="text-xs text-orange-700 dark:text-orange-200">The Human • Final Decisions & Direct Authorizations</p>
          </div>
        </div>
        <div className="h-6 w-0.5 bg-gray-300 dark:bg-slate-700" />
      </div>

      {/* Level 2: Executive Management Hub */}
      <div className="p-5 rounded-2xl bg-gray-50/80 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-lg space-y-4">
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-800 pb-3">
          <div>
            <h4 className="font-bold text-gray-900 dark:text-white text-sm uppercase tracking-wider">Executive Management Desk</h4>
            <p className="text-xs text-gray-500 dark:text-slate-400">Led by your Chief of Staff • Central hub for all department directives</p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-semibold border border-emerald-300 dark:border-emerald-500/30">
            Core Leadership Hub
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {executiveTeam.map((emp) => (
            <div
              key={emp.id}
              className="p-3.5 rounded-xl bg-white dark:bg-slate-950/70 border border-gray-200 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-gray-100 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-emerald-600 dark:text-emerald-400">
                      {renderEmployeeIcon(emp.avatarIcon)}
                    </div>
                    <div>
                      <h5 className="font-bold text-gray-900 dark:text-white text-xs">{emp.name}</h5>
                      <span className="text-[10px] text-gray-500 dark:text-slate-400 capitalize">{emp.role}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setEditingEmployee(emp)}
                    className="text-gray-400 dark:text-slate-500 hover:text-gray-700 dark:hover:text-slate-200 p-1"
                    title="Rename or configure"
                  >
                    <Edit3 className="h-3 w-3" />
                  </button>
                </div>
                <p className="text-[11px] text-gray-600 dark:text-slate-400 line-clamp-2">{emp.title}</p>
                {emp.markdownSpecPath && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewSop(emp);
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-[10px] font-medium border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                    title={`View attached SOP: ${emp.markdownSpecPath}`}
                  >
                    <FileText className="h-2.5 w-2.5" />
                    <span className="truncate max-w-[130px]">{emp.markdownSpecPath.split(/[/\\]/).pop()}</span>
                  </button>
                )}
              </div>

              <div className="pt-2.5 mt-2 border-t border-gray-100 dark:border-slate-850 flex flex-col gap-1 text-[10px] text-gray-400 dark:text-slate-500">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-cyan-600 dark:text-cyan-400 truncate max-w-[170px]" title={emp.modelId || 'nvidia/Nemotron-3-Ultra-550b-a55b'}>
                    {emp.modelName || emp.modelId || 'NVIDIA Nemotron'}
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">{emp.metrics.passRate}% pass</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Level 3: Departments & Specialists Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-bold text-gray-900 dark:text-white text-sm uppercase tracking-wider">Departments & Specialists</h4>
            <p className="text-xs text-gray-500 dark:text-slate-400">Autonomous departmental sub-agents managed by the Executive Conductor</p>
          </div>

          <button
            onClick={() => {
              const newId = `custom_emp_${Date.now()}`;
              addEmployee({
                id: newId,
                name: 'New Specialist',
                title: 'Autonomous Research Specialist',
                role: 'worker',
                department: 'custom',
                avatarIcon: 'Bot',
                modelTier: 'creative_precision',
                reportsTo: 'chief-of-staff',
                status: 'idle',
                allowedTools: ['search_web', 'view_file'],
                requiresApprovalFor: ['external_email'],
                systemDirectives: 'Execute assigned research tasks with zero placeholders.',
                isCustom: true
              });
            }}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            Hire New AI Employee
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Revenue & CRO Team Card */}
          <div className="p-4 rounded-xl bg-gray-50/80 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400 font-bold text-xs uppercase tracking-wider">
                <TrendingUp className="h-4 w-4" />
                Revenue & Growth (CRO)
              </div>
              <span className="text-[10px] text-gray-400 dark:text-slate-500">{revenueTeam.length} Agent(s)</span>
            </div>
            {revenueTeam.map((emp) => (
              <div key={emp.id} className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-gray-200 dark:border-slate-800 flex items-center justify-between shadow-sm">
                <div>
                  <h5 className="font-bold text-gray-900 dark:text-white text-xs">{emp.name}</h5>
                  <p className="text-[10px] text-gray-500 dark:text-slate-400">{emp.title}</p>
                  <span className="text-[9px] font-mono text-cyan-600 dark:text-cyan-400 block truncate max-w-[150px]">
                    {emp.modelName || emp.modelId || 'NVIDIA Nemotron'}
                  </span>
                  {emp.markdownSpecPath && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewSop(emp);
                      }}
                      className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-[9px] font-medium border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                      title={`View linked SOP: ${emp.markdownSpecPath}`}
                    >
                      <FileText className="h-2.5 w-2.5" />
                      <span className="truncate max-w-[110px]">{emp.markdownSpecPath.split(/[/\\]/).pop()}</span>
                    </button>
                  )}
                </div>
                <button onClick={() => setEditingEmployee(emp)} className="text-gray-400 dark:text-slate-500 hover:text-gray-700 dark:hover:text-slate-200">
                  <Edit3 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          {/* Workers' Comp Litigation Team Card */}
          <div className="p-4 rounded-xl bg-gray-50/80 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400 font-bold text-xs uppercase tracking-wider">
                <Scale className="h-4 w-4" />
                Litigation & Pleadings
              </div>
              <span className="text-[10px] text-gray-400 dark:text-slate-500">{legalTeam.length} Agent(s)</span>
            </div>
            {legalTeam.map((emp) => (
              <div key={emp.id} className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-gray-200 dark:border-slate-800 flex items-center justify-between shadow-sm">
                <div>
                  <h5 className="font-bold text-gray-900 dark:text-white text-xs">{emp.name}</h5>
                  <p className="text-[10px] text-gray-500 dark:text-slate-400">{emp.title}</p>
                  <span className="text-[9px] font-mono text-cyan-600 dark:text-cyan-400 block truncate max-w-[150px]">
                    {emp.modelName || emp.modelId || 'NVIDIA Nemotron'}
                  </span>
                  {emp.markdownSpecPath && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewSop(emp);
                      }}
                      className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-[9px] font-medium border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                      title={`View linked SOP: ${emp.markdownSpecPath}`}
                    >
                      <FileText className="h-2.5 w-2.5" />
                      <span className="truncate max-w-[110px]">{emp.markdownSpecPath.split(/[/\\]/).pop()}</span>
                    </button>
                  )}
                </div>
                <button onClick={() => setEditingEmployee(emp)} className="text-gray-400 dark:text-slate-500 hover:text-gray-700 dark:hover:text-slate-200">
                  <Edit3 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          {/* Finance & Statutory Billing Team Card */}
          <div className="p-4 rounded-xl bg-gray-50/80 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-800 pb-2">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs uppercase tracking-wider">
                <DollarSign className="h-4 w-4" />
                Finance & Penalties
              </div>
              <span className="text-[10px] text-gray-400 dark:text-slate-500">{financeTeam.length} Agent(s)</span>
            </div>
            {financeTeam.map((emp) => (
              <div key={emp.id} className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-gray-200 dark:border-slate-800 flex items-center justify-between shadow-sm">
                <div>
                  <h5 className="font-bold text-gray-900 dark:text-white text-xs">{emp.name}</h5>
                  <p className="text-[10px] text-gray-500 dark:text-slate-400">{emp.title}</p>
                  <span className="text-[9px] font-mono text-cyan-600 dark:text-cyan-400 block truncate max-w-[150px]">
                    {emp.modelName || emp.modelId || 'NVIDIA Nemotron'}
                  </span>
                  {emp.markdownSpecPath && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewSop(emp);
                      }}
                      className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-[9px] font-medium border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                      title={`View linked SOP: ${emp.markdownSpecPath}`}
                    >
                      <FileText className="h-2.5 w-2.5" />
                      <span className="truncate max-w-[110px]">{emp.markdownSpecPath.split(/[/\\]/).pop()}</span>
                    </button>
                  )}
                </div>
                <button onClick={() => setEditingEmployee(emp)} className="text-gray-400 dark:text-slate-500 hover:text-gray-700 dark:hover:text-slate-200">
                  <Edit3 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

