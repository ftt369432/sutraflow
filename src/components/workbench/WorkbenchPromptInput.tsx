import React, { useState, useRef } from 'react';
import { Paperclip, Mic, MicOff, Send, Square, X, FileText, HardDrive, Upload, Sparkles, Pin, FolderPlus } from 'lucide-react';
import { Button } from '../ui/Button';
import { useAttachedDriveStore } from '../../store/attachedDriveStore';
import { toast } from 'sonner';

interface WorkbenchPromptInputProps {
  chatInput: string;
  setChatInput: (val: string) => void;
  onSubmit?: () => void;
  onSend?: () => void;
  onStop?: () => void;
  isProcessing: boolean;
  // Voice Dictation
  isListening?: boolean;
  toggleListening?: () => void;
  onToggleMic?: () => void;
  // File Attachment
  attachedFileName: string;
  onClearAttachment: () => void;
  showAttachMenu?: boolean;
  setShowAttachMenu?: (show: boolean | ((prev: boolean) => boolean)) => void;
  onTriggerFileUpload?: () => void;
  onOpenGenieDrive?: () => void;
  onLoadDemoCase?: () => void;
  pinnedFiles?: Array<{ id: string; name: string; size?: number }>;
  onUnpinFile?: (id: string) => void;
  onClearAllPinned?: () => void;
}

export const WorkbenchPromptInput: React.FC<WorkbenchPromptInputProps> = ({
  chatInput,
  setChatInput,
  onSubmit,
  onSend,
  onStop,
  isProcessing,
  isListening = false,
  toggleListening,
  onToggleMic,
  attachedFileName,
  onClearAttachment,
  showAttachMenu,
  setShowAttachMenu,
  onTriggerFileUpload,
  onOpenGenieDrive,
  onLoadDemoCase,
  pinnedFiles,
  onUnpinFile,
  onClearAllPinned
}) => {
  const [internalMenuOpen, setInternalMenuOpen] = useState(false);
  const isMenuOpen = showAttachMenu !== undefined ? showAttachMenu : internalMenuOpen;
  const setMenuOpen = setShowAttachMenu || setInternalMenuOpen;

  const folderPickerRef = useRef<HTMLInputElement>(null);
  const { attachDriveFromFolderPath, attachDriveFromHandle, attachDriveFromFiles } = useAttachedDriveStore();

  const handleSend = onSubmit || onSend || (() => {});
  const handleVoice = toggleListening || onToggleMic || (() => {});

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (chatInput.trim() || attachedFileName || (pinnedFiles && pinnedFiles.length > 0)) {
        handleSend();
      }
    }
  };

  const handleAttachFolder = async () => {
    setMenuOpen(false);
    const electronBridge = typeof window !== 'undefined' ? (window as any).electronBridge : null;
    if (electronBridge?.dialog?.openFolder) {
      try {
        const res = await electronBridge.dialog.openFolder();
        if (res?.success && res.paths && res.paths.length > 0) {
          const drive = await attachDriveFromFolderPath(res.paths[0]);
          if (drive) toast.success(`Attached ${drive.name}!`);
        }
        return;
      } catch (err) {
        console.warn('Electron openFolder fallback:', err);
      }
    }
    if ('showDirectoryPicker' in window) {
      try {
        const dirHandle = await (window as any).showDirectoryPicker({ mode: 'read' });
        if (dirHandle) {
          const drive = await attachDriveFromHandle(dirHandle);
          if (drive) toast.success(`Attached ${drive.name}!`);
          return;
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') console.warn('DirectoryPicker failed:', err);
        return;
      }
    }
    folderPickerRef.current?.click();
  };

  // Filter out system files like desktop.ini
  const cleanPinnedFiles = (pinnedFiles || []).filter((p) => {
    const lower = (p.name || '').toLowerCase().trim();
    return (
      lower !== 'desktop.ini' &&
      lower !== 'thumbs.db' &&
      lower !== '.ds_store' &&
      !lower.startsWith('~$') &&
      !lower.startsWith('._')
    );
  });

  return (
    <div className="shrink-0 z-20 p-2 px-3 border-t border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
      <input
        type="file"
        ref={folderPickerRef}
        // @ts-ignore
        webkitdirectory=""
        directory=""
        multiple
        onChange={(e) => {
          const files = e.target.files;
          if (!files || files.length === 0) return;
          const first = (files[0] as any).webkitRelativePath || files[0].name;
          const folderName = first.split('/')[0] || 'Attached Folder';
          attachDriveFromFiles(folderName, files, 'local');
          toast.success(`Attached ${folderName}!`);
          if (e.target) e.target.value = '';
        }}
        className="hidden"
      />

      {/* Attached & Pinned Files Bar (Compact, Single-Line, Never Overflows Screen) */}
      {(attachedFileName || cleanPinnedFiles.length > 0) && (
        <div className="mb-2 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-xs">
          <div className="flex items-center gap-2 min-w-0 overflow-hidden">
            {attachedFileName && (
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20 text-[11px] shrink-0">
                <FileText className="w-3 h-3 text-blue-500" />
                <span className="font-semibold truncate max-w-[160px]">{attachedFileName}</span>
                <button
                  onClick={onClearAttachment}
                  className="hover:text-blue-900 dark:hover:text-white"
                  title="Detach File"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {cleanPinnedFiles.length === 1 && (
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-[11px] truncate">
                <Pin className="w-3 h-3 text-amber-500 shrink-0" />
                <span className="font-semibold truncate max-w-[200px]">{cleanPinnedFiles[0].name}</span>
                {onUnpinFile && (
                  <button
                    onClick={() => onUnpinFile(cleanPinnedFiles[0].id)}
                    className="hover:text-amber-900 dark:hover:text-white"
                    title="Unpin"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}

            {cleanPinnedFiles.length > 1 && (
              <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300 text-[11px] truncate">
                <Pin className="w-3 h-3 text-amber-500 shrink-0" />
                <span className="font-semibold">
                  {cleanPinnedFiles.length} pinned files indexed
                </span>
                <span className="text-slate-400 text-[10px] hidden sm:inline truncate">
                  (Loaded on demand only · Drive readable directly)
                </span>
              </div>
            )}
          </div>

          {cleanPinnedFiles.length > 0 && onClearAllPinned && (
            <button
              onClick={onClearAllPinned}
              className="shrink-0 px-2 py-0.5 rounded text-[10px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 transition cursor-pointer"
              title="Unpin all files from context"
            >
              Clear All Pinned ({cleanPinnedFiles.length})
            </button>
          )}
        </div>
      )}

      {/* Input Box Container */}
      <div className="relative flex flex-col rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xs focus-within:border-slate-400 dark:focus-within:border-slate-500 focus-within:ring-1 focus-within:ring-slate-400/40 transition">
        <textarea
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question, request a brief or outline, or paste raw notes... (Enter to send, Shift+Enter for newline)"
          rows={2}
          className="w-full resize-y min-h-[60px] sm:min-h-[72px] max-h-[260px] p-2.5 px-3 bg-transparent text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none leading-relaxed overflow-y-auto"
        />

        {/* Action Controls Bar */}
        <div className="flex items-center justify-between px-2 py-1 border-t border-slate-100 dark:border-slate-700/60 bg-slate-50/40 dark:bg-slate-900/30 rounded-b-xl">
          {/* Left Actions: Attach, Voice */}
          <div className="flex items-center gap-1 relative">
            {/* Attachment Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev: boolean) => !prev)}
                className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition cursor-pointer"
                title="Attach Document, Drive, or Record"
              >
                <Paperclip className="w-3.5 h-3.5" />
              </button>

              {isMenuOpen && (
                <div className="absolute left-0 bottom-full mb-2 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                  {onTriggerFileUpload && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onTriggerFileUpload();
                      }}
                      className="w-full flex items-center gap-2 p-2 rounded-lg text-left text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-blue-500" />
                      <span>Upload from Computer...</span>
                    </button>
                  )}
                  {onOpenGenieDrive && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenGenieDrive();
                      }}
                      className="w-full flex items-center gap-2 p-2 rounded-lg text-left text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                    >
                      <HardDrive className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Open Drives & Vaults...</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleAttachFolder}
                    className="w-full flex items-center gap-2 p-2 rounded-lg text-left text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-amber-500" />
                    <span>Attach Drive / Folder...</span>
                  </button>
                  {onLoadDemoCase && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onLoadDemoCase();
                      }}
                      className="w-full flex items-center gap-2 p-2 rounded-lg text-left text-xs text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition cursor-pointer font-medium border-t border-slate-100 dark:border-slate-800"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Load Hackathon Demo Case</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Voice Dictation */}
            <button
              type="button"
              onClick={handleVoice}
              className={`p-1 rounded-md transition cursor-pointer ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700'
              }`}
              title={isListening ? 'Stop Voice Input' : 'Voice Dictation'}
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Right Action: Stop (when running) or Execute */}
          {isProcessing && onStop ? (
            <Button
              size="sm"
              type="button"
              onClick={onStop}
              className="h-7 px-3 text-xs bg-rose-600 hover:bg-rose-700 text-white font-semibold flex items-center gap-1.5 shadow-2xs active:scale-95 transition"
              title="Stop active Workbench run"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Stop</span>
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={handleSend}
              disabled={isProcessing || (!chatInput.trim() && !attachedFileName && (!pinnedFiles || pinnedFiles.length === 0))}
              className="h-7 px-3 text-xs sutra-silver-create shimmer-button-energy font-semibold flex items-center gap-1.5 shadow-2xs hover:brightness-105 active:scale-95 transition"
            >
              <span>Execute</span>
              <Send className="w-3 h-3" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
