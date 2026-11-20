import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  X,
  Plus,
  MoreVertical,
  Download,
  Copy,
  Check,
  FileCode,
  Printer,
  Trash2,
  Layers,
  Database
} from 'lucide-react';
import { saveArtifactToMemoryVault } from '../../services/vault/memoryVaultService';

export interface ArtifactItem {
  id: string;
  title: string;
  content: string;
  timestamp: string;
  diskPath?: string;
}

interface WorkbenchArtifactSubtabsProps {
  artifacts: ArtifactItem[];
  activeArtifactId: string;
  onSelectArtifact: (id: string) => void;
  onCloseArtifact: (e: React.MouseEvent, id: string) => void;
  onAddNewArtifact: () => void;
  onCloseOtherArtifacts: () => void;
  onResetArtifacts: () => void;
  // Export & Action Handlers
  onExportDocx?: () => void;
  onCopyOutput?: () => void;
  onDownloadMd?: () => void;
  onPrint?: () => void;
  copied?: boolean;
  hasContent?: boolean;
}

export const WorkbenchArtifactSubtabs: React.FC<WorkbenchArtifactSubtabsProps> = ({
  artifacts,
  activeArtifactId,
  onSelectArtifact,
  onCloseArtifact,
  onAddNewArtifact,
  onCloseOtherArtifacts,
  onResetArtifacts,
  onExportDocx,
  onCopyOutput,
  onDownloadMd,
  onPrint,
  copied = false,
  hasContent = false
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [vaultSavedMsg, setVaultSavedMsg] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const activeArtifact = artifacts.find((a) => a.id === activeArtifactId) || artifacts[0];

  const handleSaveToVault = async () => {
    if (!activeArtifact || !activeArtifact.content) return;
    const res = await saveArtifactToMemoryVault({
      title: activeArtifact.title || 'Vault_Deliverable',
      content: activeArtifact.content,
      category: 'output'
    });
    if (res.success) {
      setVaultSavedMsg('Saved to Vault!');
      setTimeout(() => setVaultSavedMsg(null), 2500);
    }
  };

  // Close menu on click outside
  useEffect(() => {
    if (!showMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [showMenu]);

  return (
    <div className="shrink-0 flex items-center justify-between px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-xs select-none">
      {/* Left: Tab items + Add button */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-1 mr-2">
        {artifacts.map((art) => {
          const isActive = activeArtifactId === art.id;
          return (
            <div
              key={art.id}
              onClick={() => onSelectArtifact(art.id)}
              className={`group/tab px-2.5 py-1 rounded-md text-[11px] flex items-center gap-1.5 transition cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs font-semibold border border-slate-200 dark:border-slate-700'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 font-medium hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
              }`}
              title={art.diskPath ? `${art.title} (Saved: ${art.diskPath})` : art.title}
            >
              <FileText className={`w-3 h-3 shrink-0 ${isActive ? 'text-blue-500 dark:text-blue-400' : 'text-slate-400'}`} />
              <span className="truncate max-w-[140px]">{art.title}</span>
              {isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" title="Active Viewport" />
              )}
              {artifacts.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => onCloseArtifact(e, art.id)}
                  className="p-0.5 rounded text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-700 opacity-60 group-hover/tab:opacity-100 transition cursor-pointer ml-0.5"
                  title="Close tab"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          );
        })}

        <button
          onClick={onAddNewArtifact}
          className="px-2 py-1 rounded-md text-[11px] font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 transition flex items-center gap-1 cursor-pointer shrink-0"
          title="Add another deliverable draft"
        >
          <Plus className="w-3 h-3" />
          <span className="hidden sm:inline">New Artifact</span>
        </button>
      </div>

      {/* Right: Counter & 3-dot overflow menu */}
      <div className="flex items-center gap-2 shrink-0 relative" ref={menuRef}>
        {hasContent && (
          <button
            type="button"
            onClick={handleSaveToVault}
            className="px-2 py-1 rounded-md text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 transition inline-flex items-center gap-1 cursor-pointer"
            title="Save this deliverable (.md) to your active Memory Vault and index in VAULT_MANIFEST.md"
          >
            <Database className="w-3 h-3 text-emerald-500" />
            <span>{vaultSavedMsg || 'Save to Vault'}</span>
          </button>
        )}
        <span className="text-[10px] text-slate-400 font-mono hidden md:inline">
          Artifacts ({artifacts.length})
        </span>

        {/* 3-Dot Overflow Menu Button */}
        <button
          onClick={() => setShowMenu((prev) => !prev)}
          className={`p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition cursor-pointer ${
            showMenu ? 'bg-slate-200/70 dark:bg-slate-800 text-slate-900 dark:text-white' : ''
          }`}
          title="Deliverable & Export Actions"
          aria-label="More actions"
        >
          <MoreVertical className="w-3.5 h-3.5" />
        </button>

        {/* Dropdown Menu */}
        {showMenu && (
          <div className="absolute right-0 top-full mt-1.5 w-52 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-1 z-50 animate-in fade-in zoom-in-95 duration-100">
            {/* Export Actions */}
            <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Export & Share
            </div>

            <button
              onClick={() => {
                setShowMenu(false);
                onExportDocx?.();
              }}
              disabled={!hasContent}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer text-left ${
                hasContent
                  ? 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  : 'text-slate-400 dark:text-slate-600 cursor-not-allowed'
              }`}
            >
              <Download className="w-3.5 h-3.5 text-blue-500" />
              <span>Export Word (.docx)</span>
            </button>

            <button
              onClick={() => {
                setShowMenu(false);
                onCopyOutput?.();
              }}
              disabled={!hasContent}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer text-left ${
                hasContent
                  ? 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  : 'text-slate-400 dark:text-slate-600 cursor-not-allowed'
              }`}
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>{copied ? 'Copied Markdown!' : 'Copy Markdown'}</span>
            </button>

            <button
              onClick={() => {
                setShowMenu(false);
                onDownloadMd?.();
              }}
              disabled={!hasContent}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer text-left ${
                hasContent
                  ? 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  : 'text-slate-400 dark:text-slate-600 cursor-not-allowed'
              }`}
            >
              <FileCode className="w-3.5 h-3.5 text-amber-500" />
              <span>Download Markdown (.md)</span>
            </button>

            <button
              onClick={() => {
                setShowMenu(false);
                onPrint?.();
              }}
              disabled={!hasContent}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer text-left ${
                hasContent
                  ? 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  : 'text-slate-400 dark:text-slate-600 cursor-not-allowed'
              }`}
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Print Document</span>
            </button>

            {/* Viewport & Tab Management */}
            <div className="border-t border-slate-100 dark:border-slate-800 my-1" />
            <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Tabs & Viewport
            </div>

            {artifacts.length > 1 && (
              <button
                onClick={() => {
                  setShowMenu(false);
                  onCloseOtherArtifacts();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer text-left"
              >
                <Layers className="w-3.5 h-3.5 text-slate-500" />
                <span>Close Other Tabs</span>
              </button>
            )}

            <button
              onClick={() => {
                setShowMenu(false);
                onResetArtifacts();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer text-left"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              <span>Reset Viewport</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
