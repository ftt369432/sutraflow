import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HardDrive,
  Cloud,
  Folder,
  FolderPlus,
  FileText,
  FileCode,
  Image as ImageIcon,
  File as FileIcon,
  Search,
  Upload,
  Sparkles,
  Zap,
  Star,
  RefreshCw,
  ChevronRight,
  Grid,
  List,
  X,
  Save,
  Download,
  CheckCircle2,
  AlertCircle,
  Brain,
  BookOpen,
  Briefcase,
  ArrowUpDown,
  Plus,
  Unplug,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { sovereignFs, SovereignFsEntry } from '../services/fs/sovereignFsBridge';
import { localVaultVectorIndex, VaultVectorStats } from '../services/vectordb/localVaultVectorIndex';
import {
  isSupabaseConfigured,
  getSupabaseConfig,
  saveSupabaseConfig,
  clearSupabaseConfig,
  testSupabaseConnection,
  getSupabaseClient,
} from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Switch } from '../components/ui/Switch';
import { cn } from '../lib/utils';
import { toast } from 'sonner';

type DriveMode = 'local' | 'cloud';
type FileFilter = 'all' | 'documents' | 'code' | 'images' | 'starred';

const STARRED_STORAGE_KEY = 'sutraflow_drive_starred_paths_v1';
const LOCAL_ROOT = 'AI_GENERATED_DOCS';

const QUICK_LOCATIONS = [
  { id: 'root', label: 'Local Vault Root', path: LOCAL_ROOT, icon: HardDrive },
  { id: 'vault', label: 'My Memory Vault', path: `${LOCAL_ROOT}/My_Memory_Vault`, icon: Brain },
  { id: 'missions', label: 'Missions', path: `${LOCAL_ROOT}/missions`, icon: Zap },
  { id: 'sop', label: 'SOPs & Playbooks', path: `${LOCAL_ROOT}/SOP`, icon: BookOpen },
  { id: 'brains', label: 'Saved Workspaces', path: `${LOCAL_ROOT}/SOVEREIGN_BRAINS`, icon: Briefcase },
];

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileCategory(name: string): 'documents' | 'code' | 'images' | 'other' {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (['md', 'txt', 'pdf', 'doc', 'docx', 'rtf', 'csv'].includes(ext)) return 'documents';
  if (['ts', 'tsx', 'js', 'jsx', 'py', 'json', 'html', 'css', 'sql', 'sh', 'yaml', 'yml'].includes(ext)) return 'code';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) return 'images';
  return 'other';
}

function getFileIcon(entry: SovereignFsEntry) {
  if (entry.isDirectory) return <Folder className="h-4 w-4 text-blue-500 dark:text-sky-400 shrink-0" />;
  const cat = getFileCategory(entry.name);
  if (cat === 'documents') return <FileText className="h-4 w-4 text-indigo-500 dark:text-indigo-400 shrink-0" />;
  if (cat === 'code') return <FileCode className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
  if (cat === 'images') return <ImageIcon className="h-4 w-4 text-amber-500 dark:text-amber-400 shrink-0" />;
  return <FileIcon className="h-4 w-4 text-slate-400 shrink-0" />;
}

export const GenieDrivePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [driveMode, setDriveMode] = useState<DriveMode>(() => {
    if (typeof window !== 'undefined') {
      const isElectron = Boolean((window as any).electronBridge?.fs);
      const isLocalHost =
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1';
      if (!isElectron && !isLocalHost && isSupabaseConfigured()) {
        return 'cloud';
      }
    }
    return 'local';
  });
  const [currentPath, setCurrentPath] = useState<string>(LOCAL_ROOT);
  const [entries, setEntries] = useState<SovereignFsEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FileFilter>('all');
  const [viewStyle, setViewStyle] = useState<'list' | 'grid'>('list');
  const [sortBy, setSortBy] = useState<'name' | 'size' | 'date'>('name');
  const [sortAsc, setSortAsc] = useState(true);

  // Starred local paths & multi-select
  const [selectedPaths, setSelectedPaths] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [starredPaths, setStarredPaths] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STARRED_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Preview / Quick Edit drawer (only opens when a file is selected!)
  const [selectedFile, setSelectedFile] = useState<SovereignFsEntry | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [lastSavedContent, setLastSavedContent] = useState<string>('');
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'synced'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string>('');

  // Draggable resize bar between middle file list and right preview pane
  const [previewWidth, setPreviewWidth] = useState<number>(() => {
    try {
      const saved = parseInt(localStorage.getItem('sutraflow_drive_preview_width') || '', 10);
      return Number.isFinite(saved) && saved >= 280 && saved <= 780 ? saved : 440;
    } catch {
      return 440;
    }
  });
  const [isResizingPreview, setIsResizingPreview] = useState(false);

  // Google Docs-style Auto-Save & Cloud Auto-Sync switches
  const [autoSaveEnabled, setAutoSaveEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sutraflow_drive_autosave') !== 'false';
    } catch {
      return true;
    }
  });
  const [cloudAutoSync, setCloudAutoSync] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sutraflow_drive_cloud_autosync') === 'true';
    } catch {
      return false;
    }
  });

  // Create Folder / New Note inline modals
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewNoteModal, setShowNewNoteModal] = useState(false);
  const [newNoteName, setNewNoteName] = useState('');

  // Supabase Online Brain state
  const [cloudConnected, setCloudConnected] = useState<boolean>(() => isSupabaseConfigured());
  const [vectorStats, setVectorStats] = useState<VaultVectorStats>(() => localVaultVectorIndex.getStats());
  const [isVectorizing, setIsVectorizing] = useState(false);
  const [sbUrl, setSbUrl] = useState<string>(() => getSupabaseConfig().url);
  const [sbKey, setSbKey] = useState<string>(() => getSupabaseConfig().anonKey);
  const [isTestingCloud, setIsTestingCloud] = useState(false);
  const [cloudFiles, setCloudFiles] = useState<any[]>([]);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);

  // Drag-to-resize preview pane mouse listeners
  useEffect(() => {
    if (!isResizingPreview) return;
    const handleMouseMove = (e: MouseEvent) => {
      const zoom = parseFloat(getComputedStyle(document.documentElement).zoom || '1') || 1;
      const rightEdge = window.innerWidth / zoom;
      const nextWidth = Math.max(280, Math.min(780, Math.round(rightEdge - e.clientX / zoom - 44)));
      setPreviewWidth(nextWidth);
    };
    const handleMouseUp = () => {
      setIsResizingPreview(false);
      try {
        localStorage.setItem('sutraflow_drive_preview_width', String(previewWidth));
      } catch {}
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingPreview, previewWidth]);

  // Helper to mirror a file into Supabase Online Brain when Cloud Auto-Sync is ON
  const syncFileToOnlineBrain = useCallback(
    async (filePath: string, name: string, content: string): Promise<boolean> => {
      if (!isSupabaseConfigured()) return false;
      try {
        const client = getSupabaseClient();
        const now = new Date().toISOString();
        const { error } = await client.from('ai_drive_files').upsert(
          {
            user_id: user?.id || 'sovereign-local-user',
            name,
            folder_path: filePath,
            is_folder: false,
            is_trashed: false,
            size: content.length,
            content_preview: content.slice(0, 8000),
            updated_at: now,
          },
          { onConflict: 'folder_path' }
        );
        return !error;
      } catch {
        return false;
      }
    },
    [user?.id]
  );

  // Google Docs-style debounced live Auto-Save (800ms after typing pauses)
  useEffect(() => {
    if (!isEditing || !autoSaveEnabled || !selectedFile) return;
    if (fileContent === lastSavedContent) return;

    setSaveStatus('saving');
    const timer = window.setTimeout(async () => {
      try {
        const res = await sovereignFs.writeFile({ path: selectedFile.path, content: fileContent });
        if (res.success) {
          setLastSavedContent(fileContent);
          setLastSavedAt(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
          // Auto-vectorize updated file into Local Vault Vector Index in background
          localVaultVectorIndex
            .indexDocument(selectedFile.path, selectedFile.name, fileContent)
            .then(setVectorStats)
            .catch(() => {});
          if (cloudAutoSync && isSupabaseConfigured()) {
            const ok = await syncFileToOnlineBrain(selectedFile.path, selectedFile.name, fileContent);
            setSaveStatus(ok ? 'synced' : 'saved');
          } else {
            setSaveStatus('saved');
          }
        }
      } catch {
        setSaveStatus('idle');
      }
    }, 800);

    return () => window.clearTimeout(timer);
  }, [fileContent, lastSavedContent, isEditing, autoSaveEnabled, selectedFile, cloudAutoSync, syncFileToOnlineBrain]);

  const handleToggleAutoSave = (checked: boolean) => {
    setAutoSaveEnabled(checked);
    try {
      localStorage.setItem('sutraflow_drive_autosave', String(checked));
    } catch {}
    toast.success(checked ? 'Live Auto-Save enabled (saves as you type)' : 'Auto-Save paused (manual Save mode)');
  };

  const handleToggleCloudAutoSync = (checked: boolean) => {
    if (checked && !cloudConnected) {
      setDriveMode('cloud');
      toast.info('Connect your Supabase Cloud Sync first to enable Cloud Auto-Sync');
      return;
    }
    setCloudAutoSync(checked);
    try {
      localStorage.setItem('sutraflow_drive_cloud_autosync', String(checked));
    } catch {}
    toast.success(
      checked
        ? 'Cloud Auto-Sync ON — edits automatically mirror to Cloud Sync'
        : 'Cloud Auto-Sync OFF — staying 100% Local Vault only'
    );
  };

  const loadLocalDirectory = useCallback(async (dirPath: string) => {
    setIsLoading(true);
    try {
      const res = await sovereignFs.listFiles({ path: dirPath });
      if (res.success && Array.isArray(res.files)) {
        setEntries(res.files);
      } else {
        setEntries([]);
      }
    } catch (err) {
      console.error('[Drive] Failed to list local directory:', err);
      setEntries([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadCloudFiles = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setCloudFiles([]);
      return;
    }
    setIsLoadingCloud(true);
    try {
      const client = getSupabaseClient();
      const { data, error } = await client
        .from('ai_drive_files')
        .select('*')
        .eq('is_trashed', false)
        .order('updated_at', { ascending: false })
        .limit(100);
      if (error) {
        console.warn('[Drive] Supabase ai_drive_files query:', error.message);
        setCloudFiles([]);
      } else {
        setCloudFiles(data || []);
      }
    } catch {
      setCloudFiles([]);
    } finally {
      setIsLoadingCloud(false);
    }
  }, []);

  useEffect(() => {
    if (driveMode === 'local') {
      loadLocalDirectory(currentPath);
    } else if (cloudConnected) {
      loadCloudFiles();
    }
  }, [driveMode, currentPath, cloudConnected, loadLocalDirectory, loadCloudFiles]);

  const toggleStar = (filePath: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setStarredPaths((prev) => {
      const next = prev.includes(filePath) ? prev.filter((p) => p !== filePath) : [...prev, filePath];
      try {
        localStorage.setItem(STARRED_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const toggleSelectPath = (filePath: string, e?: React.MouseEvent | React.ChangeEvent) => {
    e?.stopPropagation();
    setSelectedPaths((prev) =>
      prev.includes(filePath) ? prev.filter((p) => p !== filePath) : [...prev, filePath]
    );
  };

  const handleDeletePaths = async (pathsToDelete: string[]) => {
    if (pathsToDelete.length === 0) return;
    const label = pathsToDelete.length === 1 ? `"${pathsToDelete[0].split(/[\\/]/).pop()}"` : `${pathsToDelete.length} items`;
    if (!window.confirm(`Delete ${label} from your Local Vault? This cannot be undone.`)) return;

    setIsDeleting(true);
    let deletedCount = 0;
    let lastError = '';
    for (const p of pathsToDelete) {
      const res = await sovereignFs.deleteFile({ path: p });
      if (res.success) {
        deletedCount++;
        if (selectedFile?.path === p) setSelectedFile(null);
      } else {
        lastError = res.error || 'Delete failed';
      }
    }
    setIsDeleting(false);
    setSelectedPaths((prev) => prev.filter((p) => !pathsToDelete.includes(p)));
    if (deletedCount > 0) {
      toast.success(`Deleted ${deletedCount} item${deletedCount > 1 ? 's' : ''}`);
      loadLocalDirectory(currentPath);
    } else {
      toast.error(lastError || 'Could not delete selected item(s)');
    }
  };

  const handleOpenEntry = async (entry: SovereignFsEntry) => {
    if (entry.isDirectory) {
      setSelectedFile(null);
      setCurrentPath(entry.path.replace(/\\/g, '/'));
      return;
    }
    setSelectedFile(entry);
    setIsEditing(false);
    setSaveStatus('idle');
    setIsLoadingPreview(true);
    try {
      const res = await sovereignFs.readFile({ path: entry.path });
      if (res.success && res.content !== undefined) {
        setFileContent(res.content);
        setLastSavedContent(res.content);
      } else {
        setFileContent('(Binary or unreadable file preview)');
        setLastSavedContent('');
      }
    } catch {
      setFileContent('(Could not read file content)');
      setLastSavedContent('');
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleSaveEditedFile = async () => {
    if (!selectedFile) return;
    setIsSaving(true);
    try {
      const res = await sovereignFs.writeFile({ path: selectedFile.path, content: fileContent });
      if (res.success) {
        toast.success(`Saved "${selectedFile.name}"`);
        setIsEditing(false);
        loadLocalDirectory(currentPath);
      } else {
        toast.error(res.error || 'Failed to save file');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFolderName.trim().replace(/[<>:"/\\|?*]/g, '-');
    if (!clean) return;
    const targetPath = `${currentPath}/${clean}`;
    const res = await sovereignFs.mkdir({ path: targetPath });
    if (res.success) {
      toast.success(`Created folder "${clean}"`);
      setNewFolderName('');
      setShowNewFolderModal(false);
      loadLocalDirectory(currentPath);
    } else {
      toast.error(res.error || 'Could not create folder');
    }
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = newNoteName.trim();
    if (!raw) return;
    const fileName = raw.includes('.') ? raw : `${raw}.md`;
    const targetPath = `${currentPath}/${fileName}`;
    const starter = `# ${raw.replace(/\.md$/i, '')}\n\nCreated ${new Date().toLocaleDateString()}\n\n`;
    const res = await sovereignFs.writeFile({ path: targetPath, content: starter });
    if (res.success) {
      toast.success(`Created "${fileName}"`);
      setNewNoteName('');
      setShowNewNoteModal(false);
      await loadLocalDirectory(currentPath);
      handleOpenEntry({ name: fileName, path: targetPath, isDirectory: false, size: starter.length });
      setIsEditing(true);
    } else {
      toast.error(res.error || 'Could not create note');
    }
  };

  const handleUploadLocalFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    let uploaded = 0;
    let cloudSynced = 0;
    const isTextLike = (name: string) =>
      /\.(md|txt|csv|json|ts|tsx|js|jsx|py|html|css|sql|sh|yaml|yml|xml|log)$/i.test(name);

    for (const file of Array.from(files)) {
      try {
        const targetPath = `${currentPath}/${file.name}`;
        let localOk = false;

        if (isTextLike(file.name)) {
          const text = await file.text();
          const res = await sovereignFs.writeFile({ path: targetPath, content: text });
          if (res.success) {
            localOk = true;
            localVaultVectorIndex
              .indexDocument(targetPath, file.name, text)
              .then(setVectorStats)
              .catch(() => {});
          }
        } else {
          const arrBuf = await file.arrayBuffer();
          const bytes = new Uint8Array(arrBuf);
          let binary = '';
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const res = await fetch('/api/fs/write-binary', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: targetPath, base64: btoa(binary) }),
          });
          if (res.ok) localOk = true;
        }

        // Mirror to Cloud AI Drive when Cloud mode or Cloud Auto-Sync is active
        if ((driveMode === 'cloud' || cloudAutoSync) && isSupabaseConfigured()) {
          try {
            const client = getSupabaseClient();
            const { data: authData } = await client.auth.getUser();
            if (authData?.user) {
              const { AIDriveService } = await import('../services/drive/aiDriveService');
              const driveSvc = new AIDriveService(client);
              await driveSvc.uploadFile(file, null);
              cloudSynced++;
            }
          } catch (cloudErr) {
            console.warn('[GenieDrivePage] Cloud upload failed:', cloudErr);
          }
        }

        if (localOk || cloudSynced > 0) uploaded++;
      } catch {
        // skip failed file
      }
    }
    e.target.value = '';
    if (uploaded > 0) {
      toast.success(
        cloudSynced > 0
          ? `Saved ${uploaded} file${uploaded > 1 ? 's' : ''} to Vault & synced ${cloudSynced} to Cloud AI Drive`
          : `Saved ${uploaded} file${uploaded > 1 ? 's' : ''} in Vault`
      );
      if (driveMode === 'cloud') {
        loadCloudFiles();
      } else {
        loadLocalDirectory(currentPath);
      }
    } else {
      toast.error('Could not save selected file(s)');
    }
  };

  const handleVectorizeCurrentFolder = async () => {
    setIsVectorizing(true);
    let indexedCount = 0;
    try {
      const files = entries.filter((entry) => !entry.isDirectory);
      for (const entry of files) {
        try {
          const res = await sovereignFs.readFile({ path: entry.path });
          if (res.success && typeof res.content === 'string' && res.content.trim().length > 0) {
            const stats = await localVaultVectorIndex.indexDocument(entry.path, entry.name, res.content);
            setVectorStats(stats);
            indexedCount++;
          }
        } catch {
          // skip unreadable binary files
        }
      }
      toast.success(`Vectorized ${indexedCount} document${indexedCount === 1 ? '' : 's'} into Knowledge Index`);
    } finally {
      setIsVectorizing(false);
    }
  };

  const handleSendToWorkbench = async (entry: SovereignFsEntry, e?: React.MouseEvent) => {
    e?.stopPropagation();
    let content = selectedFile?.path === entry.path ? fileContent : '';
    if (!content) {
      const res = await sovereignFs.readFile({ path: entry.path });
      content = res.content || '';
    }
    const snippet = content.slice(0, 6000);
    const prompt = `Review and work with this file from my Drive:\n\n**File:** ${entry.name}\n**Path:** \`${entry.path}\`\n\n\`\`\`\n${snippet}\n\`\`\`\n\nSummarize the key points and suggest next actions.`;
    try {
      sessionStorage.setItem('sutraflow_pending_workbench_prompt', prompt);
    } catch {}
    window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
    navigate('/workbench');
  };

  const handleSendToHQ = async (entry: SovereignFsEntry, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const prompt = `Inspect and process the file "${entry.name}" at path "${entry.path}" in my Local Vault. Summarize findings and propose concrete next steps.`;
    try {
      sessionStorage.setItem('sutraflow_pending_hq_prompt', prompt);
    } catch {}
    window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
    navigate('/hq');
  };

  const handleConnectSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsTestingCloud(true);
    try {
      const result = await testSupabaseConnection(sbUrl, sbKey);
      if (result.ok) {
        saveSupabaseConfig(sbUrl, sbKey);
        setCloudConnected(true);
        toast.success('Cloud Sync (Supabase) connected live!');
        loadCloudFiles();
      } else {
        toast.error(result.message);
      }
    } finally {
      setIsTestingCloud(false);
    }
  };

  const handleDisconnectSupabase = () => {
    clearSupabaseConfig();
    setCloudConnected(false);
    setCloudFiles([]);
    toast.info('Disconnected Cloud Sync (Local Vault remains active)');
  };

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries
      .filter((entry) => {
        if (q && !entry.name.toLowerCase().includes(q)) return false;
        if (activeFilter === 'starred') return starredPaths.includes(entry.path);
        if (activeFilter === 'all') return true;
        if (entry.isDirectory) return false;
        return getFileCategory(entry.name) === activeFilter;
      })
      .sort((a, b) => {
        // Folders always first
        if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
        let cmp = 0;
        if (sortBy === 'name') cmp = a.name.localeCompare(b.name);
        else if (sortBy === 'size') cmp = (a.size || 0) - (b.size || 0);
        else cmp = (a.lastModified || '').localeCompare(b.lastModified || '');
        return sortAsc ? cmp : -cmp;
      });
  }, [entries, searchQuery, activeFilter, starredPaths, sortBy, sortAsc]);

  const totalSize = useMemo(
    () => entries.reduce((acc, e) => acc + (e.isDirectory ? 0 : e.size || 0), 0),
    [entries]
  );

  // Breadcrumbs relative to AI_GENERATED_DOCS
  const breadcrumbs = useMemo(() => {
    const norm = currentPath.replace(/\\/g, '/');
    const idx = norm.indexOf(LOCAL_ROOT);
    const rel = idx >= 0 ? norm.slice(idx) : norm;
    const parts = rel.split('/').filter(Boolean);
    return parts.map((label, i) => ({
      label: i === 0 && label === LOCAL_ROOT ? 'Local Vault' : label,
      path: parts.slice(0, i + 1).join('/'),
    }));
  }, [currentPath]);

  return (
    <div className="h-full flex flex-col bg-slate-50 dark:bg-[#090d1a] text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Hidden native file uploader */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleUploadLocalFiles}
        className="hidden"
      />

      {/* ── Top Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-white dark:bg-[#0d1224] border-b border-slate-200/80 dark:border-slate-800 shrink-0">
        {/* Left: Title + Breadcrumbs */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-500/25 shrink-0">
            {driveMode === 'local' ? (
              <HardDrive className="h-4 w-4 text-blue-600 dark:text-sky-400" />
            ) : (
              <Cloud className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-sm tracking-tight">Drive</span>
              {driveMode === 'local' &&
                breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={crumb.path}>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setCurrentPath(crumb.path);
                      }}
                      className={cn(
                        'text-xs truncate max-w-[160px] transition-colors cursor-pointer',
                        idx === breadcrumbs.length - 1
                          ? 'font-semibold text-slate-900 dark:text-white'
                          : 'text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-sky-400'
                      )}
                    >
                      {crumb.label}
                    </button>
                  </React.Fragment>
                ))}
            </div>
          </div>
        </div>

        {/* Center/Right: Local Vault vs Online Brain Switcher + Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Dual-Brain Mode Toggle */}
          <div className="flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setDriveMode('local')}
              className={cn(
                'px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer',
                driveMode === 'local'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              )}
            >
              <HardDrive className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
              <span>Local Vault</span>
            </button>
            <button
              type="button"
              onClick={() => setDriveMode('cloud')}
              className={cn(
                'px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer',
                driveMode === 'cloud'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              )}
            >
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full',
                  cloudConnected ? 'bg-emerald-500' : 'bg-amber-400'
                )}
              />
              <span>Cloud Sync</span>
            </button>
          </div>

          {driveMode === 'local' && (
            <>
              <button
                type="button"
                onClick={() => setShowNewNoteModal(true)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold sutra-silver-create shimmer-button-energy flex items-center gap-1.5 shadow-2xs hover:brightness-105 transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-blue-600" />
                <span>New Note</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload</span>
              </button>

              <button
                type="button"
                onClick={() => setShowNewFolderModal(true)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0f172a] via-[#132557] to-[#1e3a8a] hover:brightness-110 text-white flex items-center gap-1.5 shadow-sm transition cursor-pointer"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>New Folder</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Main Body ── */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-56 shrink-0 border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0b1020] flex flex-col justify-between p-3 overflow-y-auto">
          <div className="space-y-5">
            {/* Quick Vault Locations */}
            <div>
              <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Local Vault
              </p>
              <div className="space-y-0.5">
                {QUICK_LOCATIONS.map((loc) => {
                  const Icon = loc.icon;
                  const active = driveMode === 'local' && currentPath.replace(/\\/g, '/') === loc.path;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        setDriveMode('local');
                        setActiveFilter('all');
                        setSelectedFile(null);
                        setCurrentPath(loc.path);
                      }}
                      className={cn(
                        'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer',
                        active
                          ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-sky-300 font-semibold'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                      <span className="truncate">{loc.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vector & Knowledge Index Card */}
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Sparkles className="h-3 w-3 text-emerald-500" />
                  Vector Index
                </span>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                  {vectorStats.docCount} docs
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                Auto-vectorizes on save &amp; upload ({vectorStats.backend === 'ollama-local' ? `RTX GPU • ${vectorStats.ollamaEmbedModel}` : 'Local Semantic'}).
              </p>
              <button
                type="button"
                disabled={isVectorizing}
                onClick={handleVectorizeCurrentFolder}
                className="w-full py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className={cn('h-3 w-3', isVectorizing && 'animate-spin')} />
                {isVectorizing ? 'Vectorizing...' : 'Vectorize Folder'}
              </button>
            </div>

            {/* Filters */}
            <div>
              <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Filter
              </p>
              <div className="space-y-0.5">
                {[
                  { id: 'all' as FileFilter, label: 'All Items', icon: HardDrive },
                  { id: 'starred' as FileFilter, label: 'Starred', icon: Star },
                  { id: 'documents' as FileFilter, label: 'Documents', icon: FileText },
                  { id: 'code' as FileFilter, label: 'Code & Data', icon: FileCode },
                  { id: 'images' as FileFilter, label: 'Images', icon: ImageIcon },
                ].map((f) => {
                  const Icon = f.icon;
                  const active = driveMode === 'local' && activeFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setDriveMode('local');
                        setActiveFilter(f.id);
                      }}
                      className={cn(
                        'w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer',
                        active
                          ? 'bg-slate-900 text-white dark:bg-white/15 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                      <span>{f.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Clean Storage, Auto-Save & Online Brain Sync Card */}
          <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-slate-700 dark:text-slate-200">Local Vault</span>
              <span className="text-blue-600 dark:text-sky-400">{entries.length} items</span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Folder size: {formatBytes(totalSize)} · Private on disk
            </p>
            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">Live Auto-Save</span>
                <Switch checked={autoSaveEnabled} onCheckedChange={handleToggleAutoSave} className="scale-75 origin-right" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">Cloud Auto-Sync</span>
                <Switch checked={cloudAutoSync} onCheckedChange={handleToggleCloudAutoSync} className="scale-75 origin-right" />
              </div>
              <div className="flex items-center justify-between text-[10px] pt-0.5">
                <span className="text-slate-500 dark:text-slate-400">Cloud Sync</span>
                <button
                  type="button"
                  onClick={() => setDriveMode('cloud')}
                  className={cn(
                    'font-semibold cursor-pointer hover:underline',
                    cloudConnected ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                  )}
                >
                  {cloudConnected ? 'Connected' : 'Connect →'}
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Center Content Area */}
        {driveMode === 'cloud' ? (
          <div className="flex-1 overflow-y-auto p-6">
            {!cloudConnected ? (
              <div className="max-w-xl mx-auto mt-6 rounded-2xl bg-white dark:bg-[#0e1428] border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden">
                <div className="px-6 py-4 bg-gradient-to-r from-[#0f172a] via-[#132557] to-[#1e3a8a] text-white flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Cloud className="h-5 w-5 text-sky-300" />
                    <div>
                      <h2 className="text-sm font-bold">Connect Cloud Sync (Supabase)</h2>
                      <p className="text-[11px] text-sky-200/80">
                        Sync your Drive, Knowledge Base, and Team Channels across devices
                      </p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleConnectSupabase} className="p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Supabase Project URL
                    </label>
                    <input
                      type="url"
                      required
                      value={sbUrl}
                      onChange={(e) => setSbUrl(e.target.value)}
                      placeholder="https://your-project-id.supabase.co"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Supabase Anon / Publishable Key
                    </label>
                    <input
                      type="password"
                      required
                      value={sbKey}
                      onChange={(e) => setSbKey(e.target.value)}
                      placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3 text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">Where to find these (30 seconds):</p>
                    <ol className="list-decimal pl-4 space-y-0.5">
                      <li>Open your project at <strong>supabase.com/dashboard</strong></li>
                      <li>Go to <strong>Project Settings → API</strong></li>
                      <li>Copy <strong>Project URL</strong> and <strong>anon public</strong> key and paste above</li>
                    </ol>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setDriveMode('local')}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      ← Back to Local Vault
                    </button>
                    <button
                      type="submit"
                      disabled={isTestingCloud}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0f172a] to-[#1e3a8a] hover:brightness-110 text-white shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{isTestingCloud ? 'Testing connection...' : 'Test & Connect Cloud Sync'}</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto space-y-4">
                <div className="flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-[#0e1428] border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <div>
                      <p className="text-sm font-bold">Cloud Sync Active (Supabase)</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{getSupabaseConfig().url}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={loadCloudFiles}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={cn('h-3.5 w-3.5', isLoadingCloud && 'animate-spin')} />
                      <span>Refresh</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnectSupabase}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Unplug className="h-3.5 w-3.5" />
                      <span>Disconnect</span>
                    </button>
                  </div>
                </div>

                {cloudFiles.length === 0 ? (
                  <div className="text-center py-16 rounded-2xl bg-white dark:bg-[#0e1428] border border-slate-200 dark:border-slate-800">
                    <Cloud className="h-10 w-10 text-emerald-500/70 mx-auto mb-3" />
                    <p className="text-sm font-semibold">Cloud Sync Connected</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                      No cloud files synced in <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">ai_drive_files</code> yet. Switch to Local Vault anytime to work with your local files.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-white dark:bg-[#0e1428] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                    {cloudFiles.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={async () => {
                          if (f.is_folder) {
                            if (f.folder_path) {
                              setDriveMode('local');
                              setCurrentPath(String(f.folder_path).replace(/\\/g, '/'));
                            }
                            return;
                          }
                          const targetPath = f.folder_path || f.name;
                          setSelectedFile({
                            name: f.name,
                            path: targetPath,
                            isDirectory: false,
                            size: f.size || 0,
                          });
                          setIsEditing(false);
                          setSaveStatus('idle');
                          const inlineText = f.content || f.content_preview;
                          if (inlineText) {
                            setFileContent(inlineText);
                            setLastSavedContent(inlineText);
                            return;
                          }
                          setIsLoadingPreview(true);
                          try {
                            const res = await sovereignFs.readFile({ path: targetPath });
                            if (res.success && res.content !== undefined) {
                              setFileContent(res.content);
                              setLastSavedContent(res.content);
                            } else {
                              setFileContent('(No text preview synced for this cloud file yet — open in Local Vault to read full file)');
                              setLastSavedContent('');
                            }
                          } catch {
                            setFileContent('(No text preview synced for this cloud file yet)');
                            setLastSavedContent('');
                          } finally {
                            setIsLoadingPreview(false);
                          }
                        }}
                        className="w-full flex items-center justify-between px-4 py-3 text-xs text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {f.is_folder ? (
                            <Folder className="h-4 w-4 text-amber-500 shrink-0" />
                          ) : (
                            <FileText className="h-4 w-4 text-blue-500 shrink-0" />
                          )}
                          <span className="font-semibold truncate">{f.name}</span>
                        </div>
                        <span className="text-slate-400 shrink-0 ml-2">{formatBytes(f.size)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Local Vault File Browser */
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {/* Search & Sort Sub-bar */}
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white/80 dark:bg-[#0d1224]/80 border-b border-slate-200/70 dark:border-slate-800 shrink-0">
              <div className="relative flex-1 max-w-md">
                <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search files & folders..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (sortBy === 'name') setSortAsc(!sortAsc);
                    else {
                      setSortBy('name');
                      setSortAsc(true);
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
                >
                  <ArrowUpDown className="h-3 w-3" />
                  <span>{sortBy === 'name' ? (sortAsc ? 'Name A–Z' : 'Name Z–A') : 'Sort'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => loadLocalDirectory(currentPath)}
                  title="Refresh folder"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
                </button>

                <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setViewStyle('list')}
                    className={cn(
                      'p-1 rounded-md cursor-pointer',
                      viewStyle === 'list'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-400'
                    )}
                    title="List view"
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewStyle('grid')}
                    className={cn(
                      'p-1 rounded-md cursor-pointer',
                      viewStyle === 'grid'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-400'
                    )}
                    title="Grid view"
                  >
                    <Grid className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Selection Bulk Action Bar */}
            {selectedPaths.length > 0 && (
              <div className="flex items-center justify-between gap-3 px-4 py-2 bg-blue-50/90 dark:bg-blue-950/40 border-b border-blue-200/80 dark:border-blue-800/60 shrink-0">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="font-bold text-blue-700 dark:text-sky-300">
                    {selectedPaths.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedPaths([])}
                    className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => handleDeletePaths(selectedPaths)}
                    className="px-3 py-1 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-700 text-white shadow-xs flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{isDeleting ? 'Deleting...' : `Delete (${selectedPaths.length})`}</span>
                  </button>
                </div>
              </div>
            )}

            {/* File List / Grid */}
            <div className="flex-1 overflow-y-auto p-4">
              {isLoading ? (
                <div className="flex items-center justify-center h-48 text-xs text-slate-400 gap-2">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Loading Local Vault...</span>
                </div>
              ) : filteredEntries.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                  <Folder className="h-12 w-12 text-slate-300 dark:text-slate-700 mb-3" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {searchQuery ? `No matches for "${searchQuery}"` : 'This folder is empty'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    Create a note, upload files, or add a subfolder to organize your Local Vault.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewNoteModal(true)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold sutra-silver-create shimmer-button-energy cursor-pointer"
                    >
                      + New Note
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewFolderModal(true)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-white cursor-pointer"
                    >
                      + New Folder
                    </button>
                  </div>
                </div>
              ) : viewStyle === 'list' ? (
                <div className="rounded-2xl bg-white dark:bg-[#0d1224] border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-2xs">
                  <div className="grid grid-cols-[28px_1fr_90px_120px_145px] gap-2 items-center px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200/70 dark:border-slate-800">
                    <input
                      type="checkbox"
                      aria-label="Select all items"
                      checked={filteredEntries.length > 0 && filteredEntries.every((e) => selectedPaths.includes(e.path))}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedPaths(filteredEntries.map((x) => x.path));
                        } else {
                          setSelectedPaths([]);
                        }
                      }}
                      className="h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-600 text-blue-600 cursor-pointer"
                    />
                    <span>Name</span>
                    <span className="text-right">Size</span>
                    <span className="text-right">Modified</span>
                    <span className="text-right">Actions</span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {filteredEntries.map((entry) => {
                      const isStarred = starredPaths.includes(entry.path);
                      const isSelected = selectedFile?.path === entry.path;
                      const isChecked = selectedPaths.includes(entry.path);
                      return (
                        <div
                          key={entry.path}
                          onClick={() => handleOpenEntry(entry)}
                          className={cn(
                            'group grid grid-cols-[28px_1fr_90px_120px_145px] gap-2 items-center px-4 py-2.5 text-xs cursor-pointer transition-colors',
                            isChecked || isSelected
                              ? 'bg-blue-50/80 dark:bg-blue-500/15'
                              : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                          )}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Select ${entry.name}`}
                            checked={isChecked}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => toggleSelectPath(entry.path, e)}
                            className="h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-600 text-blue-600 cursor-pointer"
                          />
                          <div className="flex items-center gap-2.5 min-w-0">
                            {getFileIcon(entry)}
                            <span className="font-medium truncate text-slate-800 dark:text-slate-100">
                              {entry.name}
                            </span>
                          </div>
                          <span className="text-right text-[11px] text-slate-400 tabular-nums">
                            {entry.isDirectory ? 'Folder' : formatBytes(entry.size)}
                          </span>
                          <span className="text-right text-[11px] text-slate-400 tabular-nums">
                            {entry.lastModified
                              ? new Date(entry.lastModified).toLocaleDateString()
                              : '—'}
                          </span>
                          <div className="flex items-center justify-end gap-1">
                            {!entry.isDirectory && (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => handleSendToWorkbench(entry, e)}
                                  title="Open in Workbench"
                                  className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition cursor-pointer"
                                >
                                  <Sparkles className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleSendToHQ(entry, e)}
                                  title="Send to Agent HQ"
                                  className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/15 transition cursor-pointer"
                                >
                                  <Zap className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={(e) => toggleStar(entry.path, e)}
                              title={isStarred ? 'Unstar' : 'Star'}
                              className={cn(
                                'p-1 rounded-md transition cursor-pointer',
                                isStarred
                                  ? 'text-amber-500 opacity-100'
                                  : 'opacity-0 group-hover:opacity-100 text-slate-400 hover:text-amber-500'
                              )}
                            >
                              <Star className={cn('h-3.5 w-3.5', isStarred && 'fill-amber-400')} />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeletePaths([entry.path]);
                              }}
                              title={`Delete ${entry.name}`}
                              className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/15 transition cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                  {filteredEntries.map((entry) => {
                    const isSelected = selectedFile?.path === entry.path;
                    return (
                      <div
                        key={entry.path}
                        onClick={() => handleOpenEntry(entry)}
                        className={cn(
                          'group p-3.5 rounded-2xl border bg-white dark:bg-[#0d1224] cursor-pointer transition-all hover:shadow-md',
                          isSelected
                            ? 'border-blue-500 ring-1 ring-blue-500/30'
                            : 'border-slate-200/80 dark:border-slate-800 hover:border-blue-300 dark:hover:border-slate-700'
                        )}
                      >
                        <div className="flex items-center justify-between mb-2.5">
                          <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                            {getFileIcon(entry)}
                          </div>
                          {!entry.isDirectory && (
                            <button
                              type="button"
                              onClick={(e) => handleSendToWorkbench(entry, e)}
                              title="Open in Workbench"
                              className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition cursor-pointer"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <p className="text-xs font-semibold truncate text-slate-800 dark:text-slate-100">
                          {entry.name}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {entry.isDirectory ? 'Folder' : formatBytes(entry.size)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Draggable Resize Handle + Right Preview & Quick-Edit Panel — ONLY mounted when a file is selected! */}
        {selectedFile && (
          <>
            <div
              onMouseDown={(e) => {
                e.preventDefault();
                setIsResizingPreview(true);
              }}
              onDoubleClick={() => {
                setPreviewWidth(440);
                try {
                  localStorage.setItem('sutraflow_drive_preview_width', '440');
                } catch {}
              }}
              title="Drag to resize preview pane (double-click to reset)"
              className={cn(
                'w-1.5 hover:w-2 cursor-col-resize shrink-0 flex items-center justify-center transition-all group select-none z-20',
                isResizingPreview
                  ? 'bg-blue-500/35 w-2'
                  : 'bg-slate-200/50 dark:bg-slate-800/70 hover:bg-blue-500/25'
              )}
            >
              <div
                className={cn(
                  'w-0.5 h-10 rounded-full transition-all',
                  isResizingPreview
                    ? 'bg-blue-500 h-16'
                    : 'bg-slate-400/60 dark:bg-slate-600 group-hover:bg-blue-500 group-hover:h-14'
                )}
              />
            </div>

            <div
              style={{ width: `${previewWidth}px` }}
              className="shrink-0 bg-white dark:bg-[#0b1020] flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  {getFileIcon(selectedFile)}
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{selectedFile.name}</p>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400">
                      <span>{formatBytes(selectedFile.size)}</span>
                      {saveStatus === 'saving' && (
                        <span className="text-blue-500 font-medium">· Saving…</span>
                      )}
                      {saveStatus === 'saved' && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                          · ✓ Saved to Vault {lastSavedAt}
                        </span>
                      )}
                      {saveStatus === 'synced' && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                          · ✓ Synced to Cloud {lastSavedAt}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDeletePaths([selectedFile.path])}
                    className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/15 cursor-pointer"
                    title={`Delete ${selectedFile.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    title="Close preview"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

            {/* Quick Action Bar */}
            <div className="flex items-center gap-1.5 px-4 py-2 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 shrink-0">
              <button
                type="button"
                onClick={() => handleSendToWorkbench(selectedFile)}
                className="flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold sutra-silver-create shimmer-button-energy flex items-center justify-center gap-1 cursor-pointer"
              >
                <Sparkles className="h-3 w-3 text-blue-600" />
                <span>Workbench</span>
              </button>
              <button
                type="button"
                onClick={() => handleSendToHQ(selectedFile)}
                className="flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-gradient-to-r from-[#0f172a] to-[#1e3a8a] text-white flex items-center justify-center gap-1 cursor-pointer"
              >
                <Zap className="h-3 w-3 text-sky-400" />
                <span>Agent HQ</span>
              </button>
              {isEditing ? (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveEditedFile}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 cursor-pointer"
                >
                  <Save className="h-3 w-3" />
                  <span>{isSaving ? 'Saving...' : 'Save'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                >
                  Edit
                </button>
              )}
            </div>

            {/* File Content Viewer / Editor */}
            <div className="flex-1 overflow-y-auto p-4">
              {isLoadingPreview ? (
                <div className="flex items-center justify-center h-32 text-xs text-slate-400 gap-2">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Reading file...</span>
                </div>
              ) : isEditing ? (
                <textarea
                  value={fileContent}
                  onChange={(e) => setFileContent(e.target.value)}
                  className="w-full h-full min-h-[400px] p-3 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none"
                />
              ) : (
                <pre className="text-xs font-mono whitespace-pre-wrap break-words leading-relaxed text-slate-700 dark:text-slate-300">
                  {fileContent}
                </pre>
              )}
            </div>
            </div>
          </>
        )}
      </div>

      {/* Create Folder Modal */}
      {showNewFolderModal && (
        <div
          className="fixed inset-0 z-[9999] bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowNewFolderModal(false)}
        >
          <form
            onSubmit={handleCreateFolder}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4"
          >
            <h3 className="text-sm font-bold">New Folder</h3>
            <input
              autoFocus
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewFolderModal(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0f172a] to-[#1e3a8a] text-white cursor-pointer"
              >
                Create Folder
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create New Note Modal */}
      {showNewNoteModal && (
        <div
          className="fixed inset-0 z-[9999] bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowNewNoteModal(false)}
        >
          <form
            onSubmit={handleCreateNote}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4"
          >
            <h3 className="text-sm font-bold">New Note (.md)</h3>
            <input
              autoFocus
              type="text"
              value={newNoteName}
              onChange={(e) => setNewNoteName(e.target.value)}
              placeholder="e.g. Project_Ideas.md"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewNoteModal(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0f172a] to-[#1e3a8a] text-white cursor-pointer"
              >
                Create &amp; Edit
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default GenieDrivePage;
