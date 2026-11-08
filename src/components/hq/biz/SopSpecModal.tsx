import React from 'react';
import {
  FileText,
  X,
  RefreshCw,
  HardDrive
} from 'lucide-react';

interface SopSpecModalProps {
  sopModal: {
    isOpen: boolean;
    title: string;
    path: string;
    content: string;
    isLoading: boolean;
  } | null;
  setSopModal: (modal: any) => void;
}

export const SopSpecModal: React.FC<SopSpecModalProps> = ({
  sopModal,
  setSopModal
}) => {
  if (!sopModal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between bg-gray-50 dark:bg-slate-950">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-sm">{sopModal.title}</h3>
              <p className="text-[10px] text-gray-500 dark:text-slate-400 font-mono truncate max-w-md">{sopModal.path}</p>
            </div>
          </div>
          <button
            onClick={() => setSopModal(null)}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-white p-1 rounded-lg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 font-mono text-xs bg-gray-50/50 dark:bg-slate-950/50 text-gray-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
          {sopModal.isLoading ? (
            <div className="flex items-center justify-center py-12 text-gray-400">
              <RefreshCw className="h-5 w-5 animate-spin mr-2" />
              Reading SOP spec from disk...
            </div>
          ) : (
            sopModal.content
          )}
        </div>

        <div className="p-3 border-t border-gray-200 dark:border-slate-800 flex items-center justify-between bg-gray-50 dark:bg-slate-950 text-xs">
          <span className="text-[11px] text-gray-500 dark:text-slate-400 flex items-center gap-1.5">
            <HardDrive className="h-3.5 w-3.5 text-gray-400" />
            Linked to Sovereign Vault & AI Drive
          </span>
          <button
            onClick={() => setSopModal(null)}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

