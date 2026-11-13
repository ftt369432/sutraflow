import React, { useRef } from 'react';
import { HardDrive, X, Upload, FolderPlus, RefreshCw } from 'lucide-react';
import { GenieDriveTree } from '../geniedrive/GenieDriveTree';
import { useAttachedDriveStore } from '../../store/attachedDriveStore';
import { toast } from 'sonner';

interface WorkbenchDriveDrawerProps {
  isOpen?: boolean;
  showDrivePanel?: boolean;
  onClose: () => void;
  onSelectDriveFile?: (file: any) => void;
  onSelectFile?: (file: any) => void;
  onPinDriveFile?: (file: any) => void;
  onTriggerFileUpload?: () => void;
}

export const WorkbenchDriveDrawer: React.FC<WorkbenchDriveDrawerProps> = ({
  isOpen,
  showDrivePanel,
  onClose,
  onSelectDriveFile,
  onSelectFile,
  onPinDriveFile,
  onTriggerFileUpload
}) => {
  const isDrawerOpen = isOpen !== undefined ? isOpen : (showDrivePanel !== undefined ? showDrivePanel : false);
  const handleSelect = onSelectDriveFile || onSelectFile;
  const folderInputRef = useRef<HTMLInputElement>(null);

  const { attachDriveFromFolderPath, attachDriveFromHandle, attachDriveFromFiles, autoMountSovereignDrives } = useAttachedDriveStore();

  const handleAttachFolder = async () => {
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
    folderInputRef.current?.click();
  };

  if (!isDrawerOpen) return null;

  return (
    <div className="w-80 shrink-0 flex flex-col min-h-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-10 animate-in slide-in-from-left duration-200">
      <input
        type="file"
        ref={folderInputRef}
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

      {/* Header */}
      <div className="shrink-0 flex items-center justify-between px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
        <div className="flex items-center gap-2">
          <HardDrive className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-tight">SutraDrive</span>
          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            SOVEREIGN
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={async () => {
              await autoMountSovereignDrives();
              toast.success('Rescanned attached drives');
            }}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer"
            title="Scan & Refresh Attached Drives (Lexar, USB, Google Drive)"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleAttachFolder}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 hover:text-blue-600 dark:hover:text-blue-400 transition cursor-pointer"
            title="Attach External Drive / Folder"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
          {onTriggerFileUpload && (
            <button
              onClick={onTriggerFileUpload}
              className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition cursor-pointer"
              title="Upload Local File"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer"
            title="Close Drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Drive Tree Body */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col p-1.5">
        <GenieDriveTree
          onSelect={handleSelect}
          onFileSelect={handleSelect}
          onPin={onPinDriveFile}
          className="h-full bg-transparent border-0 shadow-none text-xs"
        />
      </div>

      {/* Footer Info */}
      <div className="shrink-0 px-3 py-1.5 border-t border-slate-200 dark:border-slate-800/80 text-[10px] text-slate-400 bg-slate-50/50 dark:bg-slate-950/60 flex items-center justify-between">
        <span className="font-medium text-slate-500 dark:text-slate-400">Sovereign Storage Fabric</span>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-mono text-slate-700 dark:text-slate-300 font-semibold text-[10px]">ATTACHED</span>
        </div>
      </div>
    </div>
  );
};
