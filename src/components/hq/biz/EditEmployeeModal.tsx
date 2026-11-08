import React from 'react';
import {
  X,
  FileText,
  ExternalLink,
  Sparkles,
  Trash2
} from 'lucide-react';
import {
  AIEmployee,
  DepartmentType,
  HighStakesAction,
  ModelTier
} from '../../../services/agents/employeeTypes';
import { renderEmployeeIcon } from './bizUtils';

interface EditEmployeeModalProps {
  editingEmployee: AIEmployee;
  setEditingEmployee: (emp: AIEmployee | null) => void;
  updateEmployee: (id: string, emp: Partial<AIEmployee>) => void;
  deleteEmployee: (id: string) => void;
  handleViewSop: (emp: AIEmployee) => void;
  handleGenerateSop: (emp: AIEmployee) => void;
  isGeneratingSop: boolean;
}

export const EditEmployeeModal: React.FC<EditEmployeeModalProps> = ({
  editingEmployee,
  setEditingEmployee,
  updateEmployee,
  deleteEmployee,
  handleViewSop,
  handleGenerateSop,
  isGeneratingSop
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-lg p-6 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-900 dark:text-slate-100 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
              {renderEmployeeIcon(editingEmployee.avatarIcon)}
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-base">Configure AI Employee</h3>
              <p className="text-xs text-gray-500 dark:text-slate-400">Customize display name, model tier, and strict guardrails.</p>
            </div>
          </div>
          <button
            onClick={() => setEditingEmployee(null)}
            className="p-1 rounded text-gray-400 hover:text-gray-700 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-gray-700 dark:text-slate-300 font-semibold mb-1">Employee Display Name</label>
            <input
              type="text"
              value={editingEmployee.name}
              onChange={(e) => setEditingEmployee({ ...editingEmployee, name: e.target.value })}
              placeholder="e.g., Frank Jr, Sentinel, Revenue Hunter"
              className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-gray-700 dark:text-slate-300 font-semibold mb-1">Functional Title</label>
            <input
              type="text"
              value={editingEmployee.title}
              onChange={(e) => setEditingEmployee({ ...editingEmployee, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-700 dark:text-slate-300 font-semibold mb-1">Department</label>
              <select
                value={editingEmployee.department}
                onChange={(e) => setEditingEmployee({ ...editingEmployee, department: e.target.value as DepartmentType })}
                className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="executive">Executive</option>
                <option value="quality">Quality / QA</option>
                <option value="revenue">Revenue / CRO</option>
                <option value="memory">Memory / Scribe</option>
                <option value="legal">Legal</option>
                <option value="finance">Finance</option>
                <option value="custom">Custom</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-700 dark:text-slate-300 font-semibold mb-1">Model Inference Tier</label>
              <select
                value={editingEmployee.modelTier}
                onChange={(e) => setEditingEmployee({ ...editingEmployee, modelTier: e.target.value as ModelTier })}
                className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="frontier_reasoning">Frontier Reasoning (Nemotron 550B)</option>
                <option value="fast_verifier">Fast Verifier (Sub-1s Token Tier)</option>
                <option value="creative_precision">Creative Precision (Copy & Growth)</option>
                <option value="deterministic_math">Deterministic Math (Python Engine)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-gray-700 dark:text-slate-300 font-semibold mb-1">Assigned NVIDIA NIM Model Protocol</label>
            <select
              value={editingEmployee.modelId || 'nvidia/Nemotron-3-Ultra-550b-a55b'}
              onChange={(e) => {
                const id = e.target.value;
                let name = 'NVIDIA Nemotron 3 Ultra 550B';
                if (id === 'nvidia/Nemotron-3_5-Lightning') name = 'NVIDIA Nemotron 3.5 Lightning (Fast QA)';
                if (id === 'nvidia/nemotron-3-super-120b-a12b') name = 'NVIDIA Nemotron 3 Super 120B';
                if (id === 'nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B') name = 'NVIDIA Nemotron 3 Nano 30B';
                setEditingEmployee({ ...editingEmployee, modelId: id, modelName: name });
              }}
              className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 text-cyan-600 dark:text-cyan-400 font-mono text-xs focus:outline-none focus:border-emerald-500"
            >
              <option value="nvidia/Nemotron-3-Ultra-550b-a55b">nvidia/Nemotron-3-Ultra-550b-a55b (Flagship 550B — Deep Legal & Briefs)</option>
              <option value="nvidia/Nemotron-3_5-Lightning">nvidia/Nemotron-3_5-Lightning (Sub-second Lightning — Binary QA & Triage)</option>
              <option value="nvidia/nemotron-3-super-120b-a12b">nvidia/nemotron-3-super-120b-a12b (Balanced 120B — Precision Analysis)</option>
              <option value="nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B">nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B (Fast 30B — Zero-PHI Scrubbing)</option>
            </select>
          </div>

          <div>
            <label className="block text-gray-700 dark:text-slate-300 font-semibold mb-1">System Directives & Core Purpose</label>
            <textarea
              rows={2}
              value={editingEmployee.systemDirectives}
              onChange={(e) => setEditingEmployee({ ...editingEmployee, systemDirectives: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Linked Markdown SOP Spec */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-gray-700 dark:text-slate-300 font-semibold text-xs flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Attached Markdown SOP Spec (AI Drive / Vault)
              </label>
              <div className="flex items-center gap-2">
                {editingEmployee.markdownSpecPath && (
                  <button
                    type="button"
                    onClick={() => handleViewSop(editingEmployee)}
                    className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Preview Spec
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleGenerateSop(editingEmployee)}
                  disabled={isGeneratingSop}
                  className="text-[11px] bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-800 flex items-center gap-1 font-medium transition-colors"
                >
                  <Sparkles className="h-3 w-3" />
                  {isGeneratingSop ? 'Writing...' : 'AI Generate SOP'}
                </button>
              </div>
            </div>

            {/* Preset SOP Quick Selector */}
            <div className="flex items-center gap-2 py-1">
              <span className="text-[10px] text-gray-500 dark:text-slate-400 font-medium">Or choose a preset template:</span>
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    setEditingEmployee({ ...editingEmployee, markdownSpecPath: e.target.value });
                  }
                }}
                className="text-[11px] px-2 py-1 rounded bg-gray-100 dark:bg-slate-900 border border-gray-300 dark:border-slate-800 text-gray-700 dark:text-slate-300 focus:outline-none focus:border-emerald-500 cursor-pointer"
                defaultValue=""
              >
                <option value="" disabled>Select Preset SOP...</option>
                <option value="SOP/PRESETS/MEDICAL_CLINIC_SOP.md">Medical Practice & Clinic</option>
                <option value="SOP/PRESETS/MARKETING_GROWTH_SOP.md">Growth Marketing & Copywriting</option>
                <option value="SOP/PRESETS/ARCHITECTURE_ENGINEERING_SOP.md">Architecture & Permitting</option>
                <option value="SOP/PRESETS/ACCOUNTING_TAX_SOP.md">Accounting, Tax & Audit</option>
                <option value="SOP/PRESETS/GENERAL_OPERATIONS_SOP.md">General Business Operations</option>
                <option value="SOP/LEGAL_COUNSEL_SOP.md">Legal Counsel & Litigation</option>
              </select>
            </div>

            <input
              type="text"
              value={editingEmployee.markdownSpecPath || ''}
              onChange={(e) => setEditingEmployee({ ...editingEmployee, markdownSpecPath: e.target.value })}
              placeholder="e.g., SOP/PRESETS/MEDICAL_CLINIC_SOP.md"
              className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-slate-950 border border-gray-300 dark:border-slate-800 text-gray-900 dark:text-white text-xs focus:outline-none focus:border-emerald-500 font-mono"
            />
            <p className="text-[10px] text-gray-500 dark:text-slate-400">
              Direct markdown file path on your local drive or AI Drive. Edit the markdown file directly anytime to change how this agent operates.
            </p>
          </div>

          {/* Strict Approval Guardrails Checkboxes */}
          <div>
            <label className="block text-gray-700 dark:text-slate-300 font-semibold mb-1.5">Strict Human Approval Required For:</label>
            <div className="grid grid-cols-2 gap-2 bg-gray-50 dark:bg-slate-950 p-2.5 rounded-lg border border-gray-200 dark:border-slate-800">
              {(['external_email', 'financial_transfer', 'court_filing', 'contract_sign', 'calendar_booking'] as HighStakesAction[]).map((action) => {
                const checked = editingEmployee.requiresApprovalFor.includes(action);
                return (
                  <label key={action} className="flex items-center gap-2 cursor-pointer text-gray-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...editingEmployee.requiresApprovalFor, action]
                          : editingEmployee.requiresApprovalFor.filter((a) => a !== action);
                        setEditingEmployee({ ...editingEmployee, requiresApprovalFor: next });
                      }}
                      className="rounded border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-500 focus:ring-0"
                    />
                    <span className="capitalize">{action.replace('_', ' ')}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-gray-200 dark:border-slate-800 flex items-center justify-between">
          {editingEmployee.isCustom ? (
            <button
              onClick={() => {
                deleteEmployee(editingEmployee.id);
                setEditingEmployee(null);
              }}
              className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Employee
            </button>
          ) : <div />}

          <div className="flex items-center gap-2">
            <button
              onClick={() => setEditingEmployee(null)}
              className="px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                updateEmployee(editingEmployee.id, editingEmployee);
                setEditingEmployee(null);
              }}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

