import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { connectorService, type ConnectorInfo } from '../services/connectorService';
import {
  HardDrive,
  Cloud,
  UploadCloud,
  Folder,
  FolderPlus,
  FolderOpen,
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
  ChevronLeft,
  Grid,
  List,
  X,
  Save,
  CheckCircle2,
  Brain,
  BookOpen,
  Briefcase,
  ArrowUpDown,
  Plus,
  Unplug,
  Trash2,
  Pin,
  CheckSquare,
  Globe,
  Film,
  Music,
  ExternalLink,
} from 'lucide-react';
import { sovereignFs, SovereignFsEntry } from '../services/fs/sovereignFsBridge';
import { localVaultVectorIndex, VaultVectorStats } from '../services/vectordb/localVaultVectorIndex';
import { useAttachedDriveStore } from '../store/attachedDriveStore';
import { savePinnedCommandDashboard } from '../services/dashboard/commandDashboardBuilder';
import { TaskService } from '../services/tasks/taskService';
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
type SearchMode = 'filename' | 'semantic';

const STARRED_STORAGE_KEY = 'sutraflow_drive_starred_paths_v1';
const LOCAL_ROOT = 'AI_GENERATED_DOCS';

const QUICK_LOCATIONS = [
  { id: 'root', label: 'Local Vault Root', path: LOCAL_ROOT, icon: HardDrive },
  { id: 'vault', label: 'My Memory Vault', path: `${LOCAL_ROOT}/My_Memory_Vault`, icon: Brain },
  { id: 'missions', label: 'Missions', path: `${LOCAL_ROOT}/missions`, icon: Zap },
  { id: 'sop', label: 'SOPs & Playbooks', path: `${LOCAL_ROOT}/SOP`, icon: BookOpen },
  { id: 'brains', label: 'Saved Workspaces', path: `${LOCAL_ROOT}/SOVEREIGN_BRAINS`, icon: Briefcase },
];

const DASHBOARD_PILL_CLASS =
  'px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-300/70 dark:border-slate-700/70 shadow-[0_10px_24px_-6px_rgba(15,23,42,0.14),0_4px_10px_-2px_rgba(15,23,42,0.08)] dark:shadow-[0_12px_28px_-6px_rgba(0,0,0,0.65)] text-xs flex items-center gap-2 transition-all';

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileCategory(name: string): 'documents' | 'code' | 'images' | 'other' {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (['md', 'txt', 'pdf', 'doc', 'docx', 'rtf', 'csv'].includes(ext)) return 'documents';
  if (['ts', 'tsx', 'js', 'jsx', 'py', 'json', 'html', 'htm', 'css', 'sql', 'sh', 'yaml', 'yml'].includes(ext))
    return 'code';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) return 'images';
  return 'other';
}

function isHtmlDashboardFile(name: string): boolean {
  return /\.(html|htm)$/i.test(name);
}

function isVideoFile(name: string): boolean {
  return /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(name);
}

function isAudioFile(name: string): boolean {
  return /\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(name);
}

function isImageFile(name: string): boolean {
  return /\.(png|jpg|jpeg|gif|webp|svg)$/i.test(name);
}

function isPdfFile(name: string): boolean {
  return /\.pdf$/i.test(name);
}

function isStreamableBinaryMedia(name: string): boolean {
  return isVideoFile(name) || isAudioFile(name) || isImageFile(name) || isPdfFile(name);
}

function getMediaStreamUrl(filePath: string): string {
  return `/api/fs/read-binary?path=${encodeURIComponent(filePath)}`;
}

function getFileIcon(entry: SovereignFsEntry) {
  if (entry.isDirectory) return <Folder className="h-4 w-4 text-blue-500 dark:text-sky-400 shrink-0" />;
  if (isVideoFile(entry.name)) return <Film className="h-4 w-4 text-violet-500 dark:text-violet-400 shrink-0" />;
  if (isAudioFile(entry.name)) return <Music className="h-4 w-4 text-pink-500 dark:text-pink-400 shrink-0" />;
  if (isHtmlDashboardFile(entry.name)) return <Globe className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
  const cat = getFileCategory(entry.name);
  if (cat === 'documents') return <FileText className="h-4 w-4 text-indigo-500 dark:text-indigo-400 shrink-0" />;
  if (cat === 'code') return <FileCode className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
  if (cat === 'images') return <ImageIcon className="h-4 w-4 text-amber-500 dark:text-amber-400 shrink-0" />;
  return <FileIcon className="h-4 w-4 text-slate-400 shrink-0" />;
}

export const GenieDrivePage: React.FC = () => {
  const navigate = useNavigate();
  const [cloudConnectors, setCloudConnectors] = useState<ConnectorInfo[]>([]);
  const [isVaultRailHidden, setIsVaultRailHidden] = useState<boolean>(() => {
    try { return localStorage.getItem('sutraflow_vault_rail_hidden') === 'true'; } catch { return false; }
  });
  const toggleVaultRail = useCallback(() => {
    setIsVaultRailHidden((prev) => {
      const next = !prev;
      try { localStorage.setItem('sutraflow_vault_rail_hidden', String(next)); } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    const unsub = connectorService.subscribe((list) => {
      setCloudConnectors(
        list.filter((c) => ['drive', 'onedrive', 'dropbox', 'box', 'notion'].includes(c.id))
      );
    });
    return () => unsub();
  }, []);
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [taskService] = useState(() => new TaskService());

  // Attached Drives & Vaults store
  const attachedDrives = useAttachedDriveStore((s) => s.drives);
  const attachDriveFromFolderPath = useAttachedDriveStore((s) => s.attachDriveFromFolderPath);
  const attachDriveFromHandle = useAttachedDriveStore((s) => s.attachDriveFromHandle);

  const browsableAttachedDrives = useMemo(
    () =>
      attachedDrives.filter(
        (d) => d.type !== 'generated' && Boolean(d.rootPath && String(d.rootPath).trim())
      ),
    [attachedDrives]
  );

  const [driveMode, setDriveMode] = useState<DriveMode>(() => {
    if (typeof window !== 'undefined') {
      const isElectron = Boolean((window as any).electronBridge?.fs);
      const isLocalHost =
        window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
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
  const [searchMode, setSearchMode] = useState<SearchMode>('filename');
  const [semanticResults, setSemanticResults] = useState<
    Array<{ path: string; name: string; snippet: string; score: number }>
  >([]);
  const [isSearchingSemantic, setIsSearchingSemantic] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FileFilter>('all');
  const [viewStyle, setViewStyle] = useState<'list' | 'grid'>('list');
  const [sortBy, setSortBy] = useState<'name' | 'size' | 'date'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [isDragOver, setIsDragOver] = useState(false);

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

  // Preview / Quick Edit drawer
  const [selectedFile, setSelectedFile] = useState<SovereignFsEntry | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [lastSavedContent, setLastSavedContent] = useState<string>('');
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'synced'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string>('');

  // Draggable resize bar between file list and preview pane
  const [previewWidth, setPreviewWidth] = useState<number>(() => {
    try {
      const saved = parseInt(localStorage.getItem('sutraflow_drive_preview_width') || '', 10);
      return Number.isFinite(saved) && saved >= 280 && saved <= 780 ? saved : 440;
    } catch {
      return 440;
    }
  });
  const [isResizingPreview, setIsResizingPreview] = useState(false);

  // Auto-Save & Cloud Auto-Sync switches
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

  // Modals: New Folder, New Note, Attach Folder
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewNoteModal, setShowNewNoteModal] = useState(false);
  const [newNoteName, setNewNoteName] = useState('');
  const [showAttachModal, setShowAttachModal] = useState(false);
  const [attachPathInput, setAttachPathInput] = useState('');

  // Supabase Cloud Sync & Vector state
  const [cloudConnected, setCloudConnected] = useState<boolean>(() => isSupabaseConfigured());
  const [vectorStats, setVectorStats] = useState<VaultVectorStats>(() => localVaultVectorIndex.getStats());
  const [isVectorizing, setIsVectorizing] = useState(false);
  const [isSyncingFolder, setIsSyncingFolder] = useState(false);
  const [sbUrl, setSbUrl] = useState<string>(() => getSupabaseConfig().url);
  const [sbKey, setSbKey] = useState<string>(() => getSupabaseConfig().anonKey);
  const [isTestingCloud, setIsTestingCloud] = useState(false);
  const [cloudFiles, setCloudFiles] = useState<any[]>([]);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);

  // Drag-to-resize preview pane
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

  // Semantic search debounce when in Ask Vault mode
  useEffect(() => {
    if (searchMode !== 'semantic') {
      setSemanticResults([]);
      return;
    }
    const q = searchQuery.trim();
    if (!q) {
      setSemanticResults([]);
      return;
    }
    let cancelled = false;
    setIsSearchingSemantic(true);
    const timer = window.setTimeout(async () => {
      try {
        const hits = await localVaultVectorIndex.searchVault(q, 10);
        if (!cancelled) setSemanticResults(hits);
      } catch {
        if (!cancelled) setSemanticResults([]);
      } finally {
        if (!cancelled) setIsSearchingSemantic(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, searchMode, vectorStats.docCount]);

  // Helper to mirror a file into SutraDrive Cloud
  const syncFileToOnlineBrain = useCallback(
    async (filePath: string, name: string, content: string): Promise<boolean> => {
      if (!isSupabaseConfigured()) return false;
      const uid = user?.id || '';
      const isValidUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uid);
      if (!isValidUuid) return false;
      try {
        const client = getSupabaseClient();
        const now = new Date().toISOString();
        const { error } = await client.from('ai_drive_files').upsert(
          {
            user_id: uid,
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
    toast.success(checked ? 'Live Auto-Save enabled' : 'Auto-Save paused (manual Save mode)');
  };

  const handleToggleCloudAutoSync = (checked: boolean) => {
    if (checked && !cloudConnected) {
      setDriveMode('cloud');
      toast.info('Connect SutraDrive Cloud first to enable Cloud Auto-Sync');
      return;
    }
    setCloudAutoSync(checked);
    try {
      localStorage.setItem('sutraflow_drive_cloud_autosync', String(checked));
    } catch {}
    toast.success(
      checked
        ? 'Cloud Auto-Sync ON — edits mirror to Cloud Sync for phone/web access'
        : 'Cloud Auto-Sync OFF — 100% Local Vault only'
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
    const label =
      pathsToDelete.length === 1
        ? `"${pathsToDelete[0].split(/[\\/]/).pop()}"`
        : `${pathsToDelete.length} items`;
    if (!window.confirm(`Delete ${label} from your Local Vault? This cannot be undone.`)) return;

    setIsDeleting(true);
    let deletedCount = 0;
    let lastError = '';
    for (const p of pathsToDelete) {
      const res = await sovereignFs.deleteFile({ path: p });
      if (res.success) {
        deletedCount++;
        localVaultVectorIndex.removeDocument(p);
        if (selectedFile?.path === p) setSelectedFile(null);
      } else {
        lastError = res.error || 'Delete failed';
      }
    }
    setVectorStats(localVaultVectorIndex.getStats());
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
    // Never read large binary media (video/audio/images/PDF) into UTF-8 text — stream them directly!
    if (isStreamableBinaryMedia(entry.name)) {
      setFileContent('');
      setLastSavedContent('');
      setIsLoadingPreview(false);
      return;
    }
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
        setLastSavedContent(fileContent);
        localVaultVectorIndex
          .indexDocument(selectedFile.path, selectedFile.name, fileContent)
          .then(setVectorStats)
          .catch(() => {});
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

  const processUploadedFileList = async (files: File[]) => {
    if (files.length === 0) return;
    let uploaded = 0;
    let cloudSynced = 0;
    const isTextLike = (name: string) =>
      /\.(md|txt|csv|json|ts|tsx|js|jsx|py|html|htm|css|sql|sh|yaml|yml|xml|log)$/i.test(name);

    for (const file of files) {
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
            if ((driveMode === 'cloud' || cloudAutoSync) && isSupabaseConfigured()) {
              const ok = await syncFileToOnlineBrain(targetPath, file.name, text);
              if (ok) cloudSynced++;
            }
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

        if (localOk || cloudSynced > 0) uploaded++;
      } catch {
        // skip failed file
      }
    }

    if (uploaded > 0) {
      toast.success(
        cloudSynced > 0
          ? `Saved ${uploaded} file${uploaded > 1 ? 's' : ''} to Vault & synced ${cloudSynced} to Cloud`
          : `Saved ${uploaded} file${uploaded > 1 ? 's' : ''} to Vault`
      );
      if (driveMode === 'cloud') loadCloudFiles();
      else loadLocalDirectory(currentPath);
    } else {
      toast.error('Could not save selected file(s)');
    }
  };

  const handleUploadLocalFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    await processUploadedFileList(files);
  };

  const handleDropFiles = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length > 0) {
      await processUploadedFileList(files);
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
      toast.success(`Vectorized ${indexedCount} document${indexedCount === 1 ? '' : 's'} into Semantic Index`);
    } finally {
      setIsVectorizing(false);
    }
  };

  const handleSyncFolderToCloud = async () => {
    if (!cloudConnected) {
      setDriveMode('cloud');
      toast.info('Connect SutraDrive Cloud first to mirror this folder for phone/web access');
      return;
    }
    setIsSyncingFolder(true);
    let syncedCount = 0;
    try {
      const files = entries.filter((entry) => !entry.isDirectory);
      for (const entry of files) {
        try {
          const res = await sovereignFs.readFile({ path: entry.path });
          if (res.success && typeof res.content === 'string' && res.content.trim().length > 0) {
            const ok = await syncFileToOnlineBrain(entry.path, entry.name, res.content);
            if (ok) syncedCount++;
          }
        } catch {
          // skip binary/unreadable
        }
      }
      if (syncedCount > 0) {
        toast.success(`Synced ${syncedCount} file${syncedCount === 1 ? '' : 's'} to Cloud Sync (ready on phone/web)`);
      } else {
        toast.info('No readable text/markdown files found in this folder to sync');
      }
    } finally {
      setIsSyncingFolder(false);
    }
  };

  const handleAttachFolderClick = async () => {
    // 1. Try Electron native folder dialog if available
    const dialogBridge = (window as any).electronBridge?.dialog;
    if (dialogBridge?.openDirectory) {
      try {
        const picked = await dialogBridge.openDirectory();
        if (picked) {
          await attachDriveFromFolderPath(picked);
          setDriveMode('local');
          setCurrentPath(String(picked).replace(/\\/g, '/'));
          toast.success(`Attached & opened "${String(picked).split(/[\\/]/).pop()}"`);
          return;
        }
      } catch {
        // fall through to modal
      }
    }
    // 2. Otherwise open clean path/picker modal
    setShowAttachModal(true);
  };

  const handleAttachPathSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = attachPathInput.trim().replace(/^["']|["']$/g, '');
    if (!raw) return;
    try {
      await attachDriveFromFolderPath(raw);
      setDriveMode('local');
      setCurrentPath(raw.replace(/\\/g, '/'));
      setAttachPathInput('');
      setShowAttachModal(false);
      toast.success(`Attached vault: ${raw.split(/[\\/]/).pop()}`);
    } catch {
      toast.error('Could not attach that folder path');
    }
  };

  const handleAttachBrowserPicker = async () => {
    if (typeof (window as any).showDirectoryPicker === 'function') {
      try {
        const handle = await (window as any).showDirectoryPicker();
        await attachDriveFromHandle(handle);
        setShowAttachModal(false);
        toast.success(`Attached "${handle.name}"`);
      } catch {
        // cancelled
      }
    } else {
      toast.info('Paste a local folder path above (e.g. G:\\My Drive\\00 ALLEN)');
    }
  };

  const handleSendToHQ = async (entry: SovereignFsEntry, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const prompt = `Inspect and process the file "${entry.name}" at path "${entry.path}" in my Vault. Summarize key findings and propose concrete next steps.`;
    try {
      sessionStorage.setItem('sutraflow_pending_hq_prompt', prompt);
    } catch {}
    window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
    navigate('/hq');
  };

  const handleCreateWorkProduct = async (entry: SovereignFsEntry, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await taskService.createTask({
        title: `Review & Process — ${entry.name}`,
        description: `Vault file: ${entry.path}`,
        priority: 'medium',
        status: 'todo',
        source: 'custom',
        tags: ['work-product', 'vault'],
        metadata: { source: 'manual' },
      });
      toast.success(`Added "${entry.name}" to Work Products`, {
        action: { label: 'Open Tasks', onClick: () => navigate('/tasks') },
      });
    } catch {
      toast.error('Could not create Work Product');
    }
  };

  const handlePinHtmlToDashboard = async (entry: SovereignFsEntry, e?: React.MouseEvent) => {
    e?.stopPropagation();
    let html = selectedFile?.path === entry.path ? fileContent : '';
    if (!html) {
      const res = await sovereignFs.readFile({ path: entry.path });
      html = res.content || '';
    }
    if (!html.trim()) {
      toast.error('Could not read HTML content to pin');
      return;
    }
    const cleanTitle = entry.name.replace(/\.(html|htm)$/i, '').replace(/[_-]+/g, ' ').trim();
    savePinnedCommandDashboard({
      id: `vault_${entry.path.replace(/[^a-z0-9]/gi, '_').slice(-32)}`,
      title: cleanTitle || 'Command Dashboard',
      subtitle: `Pinned from Vault · ${entry.path}`,
      filePath: entry.path,
      updatedAt: new Date().toISOString(),
      autoOpenOnLaunch: true,
      html,
    });
    toast.success(`Pinned "${cleanTitle}" as your Startup Command Dashboard`, {
      action: { label: 'View Dashboard', onClick: () => navigate('/dashboard') },
    });
  };

  const handleConnectSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsTestingCloud(true);
    try {
      const result = await testSupabaseConnection(sbUrl, sbKey);
      if (result.ok) {
        saveSupabaseConfig(sbUrl, sbKey);
        setCloudConnected(true);
        toast.success('SutraDrive Cloud connected live!');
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
    const q = searchMode === 'filename' ? searchQuery.trim().toLowerCase() : '';
    return entries
      .filter((entry) => {
        if (q && !entry.name.toLowerCase().includes(q)) return false;
        if (activeFilter === 'starred') return starredPaths.includes(entry.path);
        if (activeFilter === 'all') return true;
        if (entry.isDirectory) return false;
        return getFileCategory(entry.name) === activeFilter;
      })
      .sort((a, b) => {
        if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
        let cmp = 0;
        if (sortBy === 'name') cmp = a.name.localeCompare(b.name);
        else if (sortBy === 'size') cmp = (a.size || 0) - (b.size || 0);
        else cmp = (a.lastModified || '').localeCompare(b.lastModified || '');
        return sortAsc ? cmp : -cmp;
      });
  }, [entries, searchQuery, searchMode, activeFilter, starredPaths, sortBy, sortAsc]);

  const totalSize = useMemo(
    () => entries.reduce((acc, e) => acc + (e.isDirectory ? 0 : e.size || 0), 0),
    [entries]
  );

  // Adaptive breadcrumbs for both AI_GENERATED_DOCS and external attached drives (e.g. G:/My Drive/.GENIEFLOW_MASTER)
  const breadcrumbs = useMemo(() => {
    const norm = currentPath.replace(/\\/g, '/').replace(/\/+$/, '');
    const idx = norm.indexOf(LOCAL_ROOT);
    if (idx >= 0) {
      const rel = norm.slice(idx);
      const parts = rel.split('/').filter(Boolean);
      return parts.map((label, i) => ({
        label: i === 0 && label === LOCAL_ROOT ? 'Local Vault' : label,
        path: parts.slice(0, i + 1).join('/'),
      }));
    }
    // External drive path (Windows e.g. G:/My Drive/...)
    const parts = norm.split('/').filter(Boolean);
    return parts.map((label, i) => ({
      label,
      path: parts.slice(0, i + 1).join('/'),
    }));
  }, [currentPath]);

  return (
    <div
      className="h-full flex flex-col bg-slate-100/60 dark:bg-transparent text-slate-900 dark:text-slate-100 overflow-hidden relative"
      onDragOver={(e) => {
        if (driveMode === 'local') {
          e.preventDefault();
          if (!isDragOver) setIsDragOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragOver(false);
      }}
      onDrop={handleDropFiles}
    >
      {/* Hidden native file uploader */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleUploadLocalFiles}
        className="hidden"
      />

      {/* Drag-and-Drop Overlay */}
      {isDragOver && (
        <div
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDropFiles}
          className="absolute inset-3 z-50 rounded-2xl border-2 border-dashed border-indigo-500 bg-indigo-50/90 dark:bg-indigo-950/85 backdrop-blur-xs flex flex-col items-center justify-center gap-2 pointer-events-auto"
        >
          <Upload className="h-10 w-10 text-indigo-600 dark:text-indigo-400 animate-bounce" />
          <p className="text-sm font-bold text-indigo-900 dark:text-white">
            Drop files to save into Vault &amp; auto-vectorize
          </p>
          <p className="text-xs text-indigo-700/80 dark:text-indigo-200/80">
            Destination: {breadcrumbs.map((b) => b.label).join(' / ')}
          </p>
        </div>
      )}

      {/* ── Executive Header Bar (Matches Dashboard & Work Products) ── */}
      <div className="px-5 pt-5 pb-3.5 border-b border-slate-200/80 dark:border-slate-800/80 shrink-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Vault &amp; Drive
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {driveMode === 'local' ? 'Local Vault Active' : 'SutraDrive Active'}
              </span>
            </div>

            {/* Interactive Breadcrumbs */}
            <div className="flex items-center gap-1 flex-wrap mt-1 text-xs">
              {driveMode === 'local' ? (
                breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={`${crumb.path}-${idx}`}>
                    {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setCurrentPath(crumb.path);
                      }}
                      className={cn(
                        'truncate max-w-[180px] transition-colors cursor-pointer',
                        idx === breadcrumbs.length - 1
                          ? 'font-semibold text-slate-800 dark:text-slate-200'
                          : 'text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400'
                      )}
                    >
                      {crumb.label}
                    </button>
                  </React.Fragment>
                ))
              ) : (
                <span className="text-slate-500 dark:text-slate-400">
                  SutraDrive Cloud Mirror · Encrypted sync across desktop, phone &amp; web
                </span>
              )}
            </div>
          </div>

          {/* Right Telemetry Pills & Primary Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Telemetry Pills */}
            <div className={DASHBOARD_PILL_CLASS}>
              <HardDrive className="w-3.5 h-3.5 text-indigo-500" />
              <span className="font-bold text-slate-800 dark:text-slate-200">{entries.length}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Items</span>
            </div>

            <button
              type="button"
              onClick={handleVectorizeCurrentFolder}
              disabled={isVectorizing}
              title="Click to vectorize all readable documents in this folder for Ask Vault semantic search"
              className={cn(DASHBOARD_PILL_CLASS, 'cursor-pointer hover:border-emerald-400/70')}
            >
              <Sparkles className={cn('w-3.5 h-3.5 text-emerald-500', isVectorizing && 'animate-spin')} />
              <span className="font-bold text-slate-800 dark:text-slate-200">{vectorStats.docCount}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {isVectorizing ? 'Indexing...' : 'Indexed'}
              </span>
            </button>

            {/* Local vs Cloud Switcher */}
            <div className="flex items-center p-0.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-300/70 dark:border-slate-700/70 shadow-xs">
              <button
                type="button"
                onClick={() => setDriveMode('local')}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer',
                  driveMode === 'local'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                <HardDrive className="h-3 w-3" />
                <span>Local</span>
              </button>
              <button
                type="button"
                onClick={() => setDriveMode('cloud')}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer',
                  driveMode === 'cloud'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                <span
                  className={cn(
                    'w-1.5 h-1.5 rounded-full',
                    cloudConnected ? 'bg-emerald-500' : 'bg-amber-400'
                  )}
                />
                <span>Cloud</span>
              </button>
            </div>

            {driveMode === 'local' && (
              <>
                <button
                  type="button"
                  onClick={() => setShowNewNoteModal(true)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Note</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300/80 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowNewFolderModal(true)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  <span>Folder</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Main Body ── */}
      <div className="flex-1 flex min-h-0 overflow-hidden p-4 relative gap-4">
        {/* Floating Edge Chevron Toggle (matches Agent HQ auto-hide) */}
        <button
          type="button"
          onClick={toggleVaultRail}
          title={isVaultRailHidden ? 'Open Vault Sidebar' : 'Hide Vault Sidebar'}
          aria-label={isVaultRailHidden ? 'Open Vault Sidebar' : 'Hide Vault Sidebar'}
          className={cn(
            'absolute z-30 top-12 flex items-center justify-center bg-white/95 dark:bg-slate-800/95 backdrop-blur-md border border-slate-300/90 dark:border-slate-700 shadow-lg text-slate-500 hover:text-blue-600 dark:hover:text-white cursor-pointer transition-all hover:scale-110',
            isVaultRailHidden
              ? 'left-1.5 h-8 w-6 rounded-r-full rounded-l-md'
              : 'left-[228px] h-6 w-6 rounded-full'
          )}
        >
          {isVaultRailHidden ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>

        {/* Compact Sculpted Left Vault Rail (collapses to 0px) */}
        {!isVaultRailHidden && (
        <aside className="w-56 shrink-0 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-[0_10px_24px_-6px_rgba(15,23,42,0.08),0_4px_10px_-2px_rgba(15,23,42,0.04)] dark:shadow-[0_12px_28px_-6px_rgba(0,0,0,0.5)] flex flex-col justify-between p-3 overflow-y-auto transition-all duration-300">
          <div className="space-y-4">
            {/* Local Vault Quick Locations */}
            <div>
              <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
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
                        setSearchMode('filename');
                        setSelectedFile(null);
                        setCurrentPath(loc.path);
                      }}
                      className={cn(
                        'w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer',
                        active
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 opacity-85" />
                      <span className="truncate">{loc.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Attached Drives & External Vaults (Wired to useAttachedDriveStore!) */}
            <div>
              <div className="flex items-center justify-between px-2 mb-1.5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Attached Vaults
                </p>
                <button
                  type="button"
                  onClick={handleAttachFolderClick}
                  title="Attach a local or Google Drive folder"
                  className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  Attach
                </button>
              </div>
              {browsableAttachedDrives.length === 0 ? (
                <button
                  type="button"
                  onClick={handleAttachFolderClick}
                  className="w-full px-2.5 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span>Attach Drive / Folder</span>
                </button>
              ) : (
                <div className="space-y-0.5">
                  {browsableAttachedDrives.map((drive) => {
                    const normalizedRoot = String(drive.rootPath || '').replace(/\\/g, '/');
                    const active =
                      driveMode === 'local' &&
                      currentPath.replace(/\\/g, '/').toLowerCase().startsWith(normalizedRoot.toLowerCase());
                    return (
                      <button
                        key={drive.id}
                        type="button"
                        onClick={() => {
                          setDriveMode('local');
                          setActiveFilter('all');
                          setSearchMode('filename');
                          setSelectedFile(null);
                          setCurrentPath(normalizedRoot);
                        }}
                        title={drive.rootPath}
                        className={cn(
                          'w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer',
                          active
                            ? 'bg-indigo-600 text-white font-semibold'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                        )}
                      >
                        <FolderOpen className="h-3.5 w-3.5 shrink-0 opacity-85" />
                        <span className="truncate">{drive.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Filters */}
            <div>
              <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Filter
              </p>
              <div className="space-y-0.5">
                {[
                  { id: 'all' as FileFilter, label: 'All Items', icon: HardDrive },
                  { id: 'starred' as FileFilter, label: 'Starred', icon: Star },
                  { id: 'documents' as FileFilter, label: 'Documents', icon: FileText },
                  { id: 'code' as FileFilter, label: 'Code & Dashboards', icon: FileCode },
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
                        'w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer',
                        active
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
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

          {/* Bottom Sync & Storage Controls */}
          <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-slate-700 dark:text-slate-200">Folder Size</span>
              <span className="font-mono text-slate-500 dark:text-slate-400">{formatBytes(totalSize)}</span>
            </div>

            <button
              type="button"
              disabled={isSyncingFolder}
              onClick={handleSyncFolderToCloud}
              className="w-full py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <UploadCloud className={cn('h-3.5 w-3.5', isSyncingFolder && 'animate-pulse')} />
              <span>{isSyncingFolder ? 'Syncing...' : 'Sync Folder to Cloud'}</span>
            </button>

            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">Live Auto-Save</span>
                <Switch checked={autoSaveEnabled} onCheckedChange={handleToggleAutoSave} className="scale-75 origin-right" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">Cloud Auto-Sync</span>
                <Switch checked={cloudAutoSync} onCheckedChange={handleToggleCloudAutoSync} className="scale-75 origin-right" />
              </div>
            </div>
          </div>
        </aside>
        )}

        {/* Center Sculpted Workspace Card */}
        {driveMode === 'cloud' ? (
          <div className="flex-1 overflow-y-auto rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-[0_10px_24px_-6px_rgba(15,23,42,0.08)] dark:shadow-[0_12px_28px_-6px_rgba(0,0,0,0.5)] p-6">
            {!cloudConnected ? (
              <div className="max-w-xl mx-auto mt-4 rounded-2xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Cloud className="h-5 w-5 text-emerald-400" />
                    <div>
                      <h2 className="text-sm font-bold">Connect SutraDrive Cloud</h2>
                      <p className="text-[11px] text-slate-300">
                        Encrypted mirror across desktop, phone &amp; sutraflow.us
                      </p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleConnectSupabase} className="p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      SutraDrive Cloud Endpoint
                    </label>
                    <input
                      type="url"
                      required
                      value={sbUrl}
                      onChange={(e) => setSbUrl(e.target.value)}
                      placeholder="https://your-vault-endpoint"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      SutraDrive Access Key
                    </label>
                    <input
                      type="password"
                      required
                      value={sbKey}
                      onChange={(e) => setSbKey(e.target.value)}
                      placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                    />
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
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{isTestingCloud ? 'Testing connection...' : 'Test & Connect SutraDrive'}</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-indigo-500/10 dark:from-emerald-500/15 dark:via-slate-900/90 dark:to-indigo-500/15 border border-emerald-500/25 dark:border-emerald-500/30 shadow-sm">
                  <div className="flex items-center gap-3.5">
                    <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
                      <Cloud className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">SutraDrive Cloud Active</p>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Live Sync
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        Encrypted private mirror · Ready across desktop, phone &amp; sutraflow.us
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={loadCloudFiles}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-800 shadow-xs flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <RefreshCw className={cn('h-3.5 w-3.5', isLoadingCloud && 'animate-spin')} />
                      <span>Refresh</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnectSupabase}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 bg-white/80 dark:bg-slate-900/60 border border-rose-200 dark:border-rose-500/30 flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <Unplug className="h-3.5 w-3.5" />
                      <span>Disconnect</span>
                    </button>
                  </div>
                </div>

                {/* Cloud Drives & Workspace Plugins */}
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">Connected Drives &amp; Workspace Plugins</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Mount local sync folders (Google Drive, OneDrive, Dropbox) or connect private API keys.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/settings')}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
                    >
                      Manage All Plugins
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {cloudConnectors.map((c) => {
                      const isConnected = c.status === 'connected';
                      const badgeStyle =
                        c.id === 'drive'
                          ? 'from-sky-500/15 to-emerald-500/15 text-sky-600 dark:text-sky-400 border-sky-500/20'
                          : c.id === 'onedrive'
                          ? 'from-blue-500/15 to-indigo-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20'
                          : c.id === 'dropbox'
                          ? 'from-indigo-500/15 to-violet-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
                          : c.id === 'notion'
                          ? 'from-slate-500/15 to-zinc-500/15 text-slate-800 dark:text-slate-200 border-slate-400/25'
                          : 'from-amber-500/15 to-orange-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20';

                      const PluginIcon =
                        c.id === 'drive'
                          ? Cloud
                          : c.id === 'onedrive'
                          ? HardDrive
                          : c.id === 'dropbox'
                          ? FolderOpen
                          : c.id === 'notion'
                          ? BookOpen
                          : Briefcase;

                      return (
                        <div
                          key={c.id}
                          className="group p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-b from-slate-50/80 to-white dark:from-slate-950/60 dark:to-slate-900/40 hover:border-emerald-500/40 dark:hover:border-emerald-500/40 hover:shadow-md hover:shadow-emerald-500/5 transition-all flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className={cn('h-9 w-9 rounded-xl bg-gradient-to-br border flex items-center justify-center shrink-0', badgeStyle)}>
                                <PluginIcon className="h-4 w-4" />
                              </div>
                              <span
                                className={cn(
                                  'shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold border',
                                  isConnected
                                    ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                                )}
                              >
                                {isConnected ? 'Connected' : 'Ready'}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{c.name}</p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5 leading-relaxed">{c.description}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 pt-1">
                            {c.localFolderHint && (
                              <button
                                type="button"
                                onClick={handleAttachFolderClick}
                                className="flex-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                              >
                                + Attach Folder
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => navigate('/settings')}
                              className={cn(
                                'px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer',
                                !c.localFolderHint && 'flex-1',
                                isConnected
                                  ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/20'
                                  : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 border-emerald-600/80 text-white shadow-xs'
                              )}
                            >
                              {isConnected ? 'Configure' : 'Connect'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {cloudFiles.length === 0 ? (
                  <div className="text-center py-16 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                    <Cloud className="h-10 w-10 text-emerald-500/70 mx-auto mb-3" />
                    <p className="text-sm font-semibold">Cloud Sync Connected</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                      Switch to <strong>Local</strong> and click <strong>Sync Folder to Cloud</strong> in the sidebar to mirror any folder to your phone &amp; web workspace.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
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
                              setFileContent('(No text preview synced for this cloud file yet)');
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
                            <FileText className="h-4 w-4 text-indigo-500 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{f.name}</p>
                            {f.folder_path && (
                              <p className="text-[10px] text-slate-400 truncate">{f.folder_path}</p>
                            )}
                          </div>
                        </div>
                        <span className="text-slate-400 shrink-0 ml-2 font-mono text-[11px]">
                          {formatBytes(f.size)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Local Vault File Browser */
          <div className="flex-1 flex flex-col min-w-0 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-[0_10px_24px_-6px_rgba(15,23,42,0.08),0_4px_10px_-2px_rgba(15,23,42,0.04)] dark:shadow-[0_12px_28px_-6px_rgba(0,0,0,0.5)] overflow-hidden">
            {/* Search (Filename vs Semantic Ask Vault) & Sort Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 shrink-0">
              <div className="flex items-center gap-2 flex-1 min-w-[240px] max-w-xl">
                <div className="flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSearchMode('filename')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer',
                      searchMode === 'filename'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-500 dark:text-slate-400'
                    )}
                  >
                    Filename
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchMode('semantic')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer',
                      searchMode === 'semantic'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-500 dark:text-slate-400'
                    )}
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Ask Vault</span>
                  </button>
                </div>

                <div className="relative flex-1">
                  <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      searchMode === 'semantic'
                        ? 'Semantic search inside indexed docs (e.g. Pinnacle billing, Escobar MSC)...'
                        : 'Filter files & folders in this directory...'
                    }
                    className="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-950/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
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
                  <span>{sortBy === 'name' ? (sortAsc ? 'A–Z' : 'Z–A') : 'Sort'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => loadLocalDirectory(currentPath)}
                  title="Refresh folder"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
                </button>

                <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setViewStyle('list')}
                    className={cn(
                      'p-1 rounded-md cursor-pointer',
                      viewStyle === 'list'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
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
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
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
              <div className="flex items-center justify-between gap-3 px-4 py-2 bg-indigo-50/90 dark:bg-indigo-950/40 border-b border-indigo-200/80 dark:border-indigo-800/60 shrink-0">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="font-bold text-indigo-700 dark:text-indigo-300">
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
            )}

            {/* Main Content: Semantic Results OR Folder List/Grid */}
            <div className="flex-1 overflow-y-auto p-4">
              {searchMode === 'semantic' ? (
                <div className="space-y-3">
                  {vectorStats.docCount === 0 ? (
                    <div className="text-center py-14 space-y-3">
                      <Sparkles className="h-9 w-9 mx-auto text-indigo-500/70" />
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        Semantic Vector Index is empty
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        Click below to index the readable files in this folder so you can search inside documents by meaning.
                      </p>
                      <button
                        type="button"
                        disabled={isVectorizing}
                        onClick={handleVectorizeCurrentFolder}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className={cn('h-3.5 w-3.5', isVectorizing && 'animate-spin')} />
                        <span>{isVectorizing ? 'Indexing...' : 'Vectorize Current Folder'}</span>
                      </button>
                    </div>
                  ) : !searchQuery.trim() ? (
                    <div className="text-center py-14 space-y-2">
                      <Sparkles className="h-8 w-8 mx-auto text-emerald-500/70" />
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Ask Vault across {vectorStats.docCount} indexed document{vectorStats.docCount === 1 ? '' : 's'}
                      </p>
                      <p className="text-xs text-slate-400">
                        Type any concept, client name, invoice number, or clause above to search inside file contents.
                      </p>
                    </div>
                  ) : isSearchingSemantic ? (
                    <div className="flex items-center justify-center py-12 text-xs text-slate-400 gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>Searching semantic vault...</span>
                    </div>
                  ) : semanticResults.length === 0 ? (
                    <div className="text-center py-12 text-xs text-slate-500">
                      No semantic matches for &ldquo;{searchQuery}&rdquo;. Try another phrase or vectorize more folders.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {semanticResults.map((hit) => (
                        <button
                          key={hit.path}
                          type="button"
                          onClick={() =>
                            handleOpenEntry({
                              name: hit.name,
                              path: hit.path,
                              isDirectory: false,
                            })
                          }
                          className="w-full text-left p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400/70 bg-slate-50/50 dark:bg-slate-950/40 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 transition-all cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText className="h-4 w-4 text-indigo-500 shrink-0" />
                              <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {hit.name}
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 shrink-0">
                              {Math.round(hit.score * 100)}% match
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {hit.snippet}
                          </p>
                          <p className="text-[10px] font-mono text-slate-400 mt-1.5 truncate">{hit.path}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : isLoading ? (
                <div className="flex items-center justify-center h-48 text-xs text-slate-400 gap-2">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Loading Vault...</span>
                </div>
              ) : filteredEntries.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                  <Folder className="h-11 w-11 text-slate-300 dark:text-slate-700 mb-3" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {searchQuery ? `No matches for "${searchQuery}"` : 'This folder is empty'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    Drag &amp; drop files here, create a note, or add a subfolder.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewNoteModal(true)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
                    >
                      + New Note
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewFolderModal(true)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-slate-800 text-white cursor-pointer"
                    >
                      + New Folder
                    </button>
                  </div>
                </div>
              ) : viewStyle === 'list' ? (
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
                  <div
                    className={cn(
                      'grid gap-2 items-center px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/90 dark:bg-slate-950/60 border-b border-slate-200/70 dark:border-slate-800',
                      selectedFile
                        ? 'grid-cols-[24px_minmax(140px,1fr)_72px]'
                        : 'grid-cols-[28px_minmax(160px,1fr)_84px_106px_156px]'
                    )}
                  >
                    <input
                      type="checkbox"
                      aria-label="Select all items"
                      checked={
                        filteredEntries.length > 0 &&
                        filteredEntries.every((e) => selectedPaths.includes(e.path))
                      }
                      onChange={(e) => {
                        if (e.target.checked) setSelectedPaths(filteredEntries.map((x) => x.path));
                        else setSelectedPaths([]);
                      }}
                      className="h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-600 text-indigo-600 cursor-pointer"
                    />
                    <span>Name</span>
                    <span className="text-right">Size</span>
                    {!selectedFile && <span className="text-right">Modified</span>}
                    {!selectedFile && <span className="text-right">Actions</span>}
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {filteredEntries.map((entry) => {
                      const isStarred = starredPaths.includes(entry.path);
                      const isSelected = selectedFile?.path === entry.path;
                      const isChecked = selectedPaths.includes(entry.path);
                      const isHtml = !entry.isDirectory && isHtmlDashboardFile(entry.name);
                      return (
                        <div
                          key={entry.path}
                          onClick={() => handleOpenEntry(entry)}
                          className={cn(
                            'group grid gap-2 items-center px-3.5 py-2.5 text-xs cursor-pointer transition-colors',
                            selectedFile
                              ? 'grid-cols-[24px_minmax(140px,1fr)_72px]'
                              : 'grid-cols-[28px_minmax(160px,1fr)_84px_106px_156px]',
                            isChecked || isSelected
                              ? 'bg-indigo-50/70 dark:bg-indigo-500/15'
                              : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                          )}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Select ${entry.name}`}
                            checked={isChecked}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => toggleSelectPath(entry.path, e)}
                            className="h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-600 text-indigo-600 cursor-pointer"
                          />
                          <div className="flex items-center gap-2 min-w-0">
                            {getFileIcon(entry)}
                            <span className="font-medium truncate text-slate-800 dark:text-slate-100">
                              {entry.name}
                            </span>
                            {isHtml && (
                              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 shrink-0">
                                HTML
                              </span>
                            )}
                          </div>
                          <span className="text-right text-[11px] text-slate-400 tabular-nums">
                            {entry.isDirectory ? 'Folder' : formatBytes(entry.size)}
                          </span>
                          {!selectedFile && (
                            <span className="text-right text-[11px] text-slate-400 tabular-nums">
                              {entry.lastModified
                                ? new Date(entry.lastModified).toLocaleDateString()
                                : '—'}
                            </span>
                          )}
                          {!selectedFile && (
                            <div className="flex items-center justify-end gap-1">
                              {isHtml && (
                                <button
                                  type="button"
                                  onClick={(e) => handlePinHtmlToDashboard(entry, e)}
                                  title="Pin HTML Dashboard to Home Dashboard"
                                  className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 transition cursor-pointer"
                                >
                                  <Pin className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {!entry.isDirectory && (
                                <>
                                  <button
                                    type="button"
                                    onClick={(e) => handleCreateWorkProduct(entry, e)}
                                    title="Create Work Product Task"
                                    className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition cursor-pointer"
                                  >
                                    <CheckSquare className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleSendToHQ(entry, e)}
                                    title="Ask Agent HQ"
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
                          )}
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
                          'group p-3.5 rounded-2xl border bg-white dark:bg-slate-950/50 cursor-pointer transition-all hover:shadow-md',
                          isSelected
                            ? 'border-indigo-500 ring-1 ring-indigo-500/30'
                            : 'border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-slate-700'
                        )}
                      >
                        <div className="flex items-center justify-between mb-2.5">
                          <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                            {getFileIcon(entry)}
                          </div>
                          {!entry.isDirectory && (
                            <button
                              type="button"
                              onClick={(e) => handleSendToHQ(entry, e)}
                              title="Ask Agent HQ"
                              className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition cursor-pointer"
                            >
                              <Zap className="h-3.5 w-3.5" />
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

        {/* Draggable Resize Handle + Right Preview & Quick-Edit Panel */}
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
                'w-1.5 hover:w-2 cursor-col-resize shrink-0 flex items-center justify-center transition-all group select-none z-20 rounded-full',
                isResizingPreview
                  ? 'bg-indigo-500/35 w-2'
                  : 'bg-transparent hover:bg-indigo-500/20'
              )}
            >
              <div
                className={cn(
                  'w-0.5 h-10 rounded-full transition-all',
                  isResizingPreview
                    ? 'bg-indigo-500 h-16'
                    : 'bg-slate-300 dark:bg-slate-700 group-hover:bg-indigo-500 group-hover:h-14'
                )}
              />
            </div>

            <div
              style={{ width: `${previewWidth}px` }}
              className="shrink-0 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-[0_10px_24px_-6px_rgba(15,23,42,0.10)] dark:shadow-[0_12px_28px_-6px_rgba(0,0,0,0.55)] flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  {getFileIcon(selectedFile)}
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{selectedFile.name}</p>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400">
                      <span>{formatBytes(selectedFile.size)}</span>
                      {saveStatus === 'saving' && (
                        <span className="text-indigo-500 font-medium">· Saving…</span>
                      )}
                      {saveStatus === 'saved' && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                          · Saved {lastSavedAt}
                        </span>
                      )}
                      {saveStatus === 'synced' && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                          · Synced to Cloud {lastSavedAt}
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

              {/* Streamlined Smart Action Bar */}
              <div className="flex items-center gap-1.5 px-3.5 py-2 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/40 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleSendToHQ(selectedFile)}
                  className="flex-1 min-w-[100px] px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-slate-900 hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white flex items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  <Zap className="h-3 w-3" />
                  <span>Ask Agent HQ</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCreateWorkProduct(selectedFile)}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer transition-colors"
                  title="Add to Work Products queue"
                >
                  <CheckSquare className="h-3 w-3 text-indigo-500" />
                  <span>Task</span>
                </button>

                {isHtmlDashboardFile(selectedFile.name) && (
                  <button
                    type="button"
                    onClick={() => handlePinHtmlToDashboard(selectedFile)}
                    className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 cursor-pointer transition-colors"
                    title="Pin as live Startup Command Dashboard"
                  >
                    <Pin className="h-3 w-3" />
                    <span>Pin Dashboard</span>
                  </button>
                )}

                {isEditing ? (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleSaveEditedFile}
                    className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Save className="h-3 w-3" />
                    <span>{isSaving ? 'Saving...' : 'Save'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Edit
                  </button>
                )}
              </div>

              {/* File Content Viewer / Built-in Media Player / Editor */}
              <div className="flex-1 overflow-y-auto p-4">
                {isVideoFile(selectedFile.name) ? (
                  <div className="space-y-3">
                    <div className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-lg">
                      <video
                        key={selectedFile.path}
                        src={getMediaStreamUrl(selectedFile.path)}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full max-h-[62vh] object-contain bg-black"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="truncate font-mono">{selectedFile.path}</span>
                      <a
                        href={getMediaStreamUrl(selectedFile.path)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Pop Out
                      </a>
                    </div>
                  </div>
                ) : isAudioFile(selectedFile.name) ? (
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center">
                        <Music className="h-5 w-5 text-pink-500" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{selectedFile.name}</p>
                        <p className="text-[11px] text-slate-400">{formatBytes(selectedFile.size)} · Local Audio Stream</p>
                      </div>
                    </div>
                    <audio
                      key={selectedFile.path}
                      src={getMediaStreamUrl(selectedFile.path)}
                      controls
                      preload="metadata"
                      className="w-full"
                    />
                  </div>
                ) : isImageFile(selectedFile.name) ? (
                  <div className="space-y-3">
                    <div className="rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 flex items-center justify-center p-2">
                      <img
                        key={selectedFile.path}
                        src={getMediaStreamUrl(selectedFile.path)}
                        alt={selectedFile.name}
                        className="max-w-full max-h-[65vh] object-contain rounded-xl"
                      />
                    </div>
                  </div>
                ) : isPdfFile(selectedFile.name) ? (
                  <iframe
                    key={selectedFile.path}
                    src={getMediaStreamUrl(selectedFile.path)}
                    title={selectedFile.name}
                    className="w-full h-[68vh] rounded-xl border border-slate-200 dark:border-slate-800 bg-white"
                  />
                ) : isLoadingPreview ? (
                  <div className="flex items-center justify-center h-32 text-xs text-slate-400 gap-2">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Reading file...</span>
                  </div>
                ) : isEditing ? (
                  <textarea
                    value={fileContent}
                    onChange={(e) => setFileContent(e.target.value)}
                    className="w-full h-full min-h-[400px] p-3 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 resize-none"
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
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4"
          >
            <h3 className="text-sm font-bold">New Folder</h3>
            <input
              autoFocus
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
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
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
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
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4"
          >
            <h3 className="text-sm font-bold">New Note (.md)</h3>
            <input
              autoFocus
              type="text"
              value={newNoteName}
              onChange={(e) => setNewNoteName(e.target.value)}
              placeholder="e.g. Case_Strategy.md"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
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
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
              >
                Create &amp; Edit
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Attach External Vault / Folder Modal */}
      {showAttachModal && (
        <div
          className="fixed inset-0 z-[9999] bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAttachModal(false)}
        >
          <form
            onSubmit={handleAttachPathSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4"
          >
            <div>
              <h3 className="text-sm font-bold">Attach External Drive or Vault</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Paste any local or Google Drive folder path to browse it directly inside Vault &amp; Drive.
              </p>
            </div>
            <input
              autoFocus
              type="text"
              value={attachPathInput}
              onChange={(e) => setAttachPathInput(e.target.value)}
              placeholder="e.g. G:\My Drive\00 ALLEN"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleAttachBrowserPicker}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Browse Folder...
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAttachModal(false)}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!attachPathInput.trim()}
                  className="px-4 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer disabled:opacity-50"
                >
                  Attach Vault
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default GenieDrivePage;
