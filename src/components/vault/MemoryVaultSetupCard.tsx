import React, { useState, useEffect } from 'react';
import {
  FolderPlus,
  FolderOpen,
  Sparkles,
  CheckCircle2,
  BookOpen,
  Code2,
  Scale,
  Stethoscope,
  Briefcase,
  ArrowRight,
  RefreshCw,
  FileText,
  Layers,
  Cpu
} from 'lucide-react';
import { GpuSymphonyWalkthrough } from './GpuSymphonyWalkthrough';
import {
  MEMORY_VAULT_TRACKS,
  MemoryVaultTrackId,
  ActiveMemoryVault,
  getActiveMemoryVault,
  clearActiveMemoryVault,
  pickVaultDirectory,
  unpackMemoryVault,
  connectExistingMemoryVault
} from '../../services/vault/memoryVaultService';
import { sovereignFs } from '../../services/fs/sovereignFsBridge';

interface MemoryVaultSetupCardProps {
  onLaunchPrompt?: (prompt: string, title?: string) => void;
  onOpenManifest?: (title: string, content: string, path: string) => void;
  compactWhenActive?: boolean;
}

const TRACK_ICONS: Record<MemoryVaultTrackId, any> = {
  coding: Code2,
  student: BookOpen,
  legal: Scale,
  medical: Stethoscope,
  business: Briefcase
};

export const MemoryVaultSetupCard: React.FC<MemoryVaultSetupCardProps> = ({
  onLaunchPrompt,
  onOpenManifest,
  compactWhenActive = true
}) => {
  const [activeVault, setActiveVault] = useState<ActiveMemoryVault | null>(() => getActiveMemoryVault());
  const [isWizardOpen, setIsWizardOpen] = useState<boolean>(() => !getActiveMemoryVault());
  const [mode, setMode] = useState<'create' | 'connect'>('create');
  const [selectedTrack, setSelectedTrack] = useState<MemoryVaultTrackId>('coding');
  const [vaultName, setVaultName] = useState<string>('My_Memory_Vault');
  const [userName, setUserName] = useState<string>('');
  const [primaryGoal, setPrimaryGoal] = useState<string>('');
  const [parentFolder, setParentFolder] = useState<string>('');
  const [connectPath, setConnectPath] = useState<string>('');
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [showGpuSetup, setShowGpuSetup] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const syncVault = () => {
      const current = getActiveMemoryVault();
      setActiveVault(current);
      if (!current) setIsWizardOpen(true);
    };
    window.addEventListener('sutraflow:memory-vault-updated', syncVault);
    return () => window.removeEventListener('sutraflow:memory-vault-updated', syncVault);
  }, []);

  const currentTrackObj = MEMORY_VAULT_TRACKS.find((t) => t.id === selectedTrack) || MEMORY_VAULT_TRACKS[0];

  const handleBrowseParent = async () => {
    const picked = await pickVaultDirectory();
    if (picked) {
      setParentFolder(picked);
      setStatusMsg(null);
    }
  };

  const handleBrowseExisting = async () => {
    const picked = await pickVaultDirectory();
    if (picked) {
      setConnectPath(picked);
      setStatusMsg(null);
    }
  };

  const computeTargetVaultPath = (): string => {
    const safeName = (vaultName || 'My_Memory_Vault').trim().replace(/[^a-zA-Z0-9_ -]/g, '_');
    if (!parentFolder.trim()) {
      const activeEmail = typeof localStorage !== 'undefined'
        ? localStorage.getItem('sutraflow_active_account_email')
        : null;
      if (activeEmail && activeEmail !== 'operator@sutraflow.local') {
        const safeEmail = activeEmail.replace(/[^a-zA-Z0-9_.-]/g, '_');
        return `AI_GENERATED_DOCS/users/${safeEmail}/${safeName.replace(/\s+/g, '_')}`;
      }
      return `AI_GENERATED_DOCS/${safeName.replace(/\s+/g, '_')}`;
    }
    const cleanParent = parentFolder.trim().replace(/[\\/]+$/, '');
    const sep = cleanParent.includes('\\') ? '\\' : '/';
    if (cleanParent.toLowerCase().endsWith(safeName.toLowerCase())) {
      return cleanParent;
    }
    return `${cleanParent}${sep}${safeName}`;
  };

  const handleUnpackVault = async () => {
    setIsBusy(true);
    setStatusMsg(null);
    const targetPath = computeTargetVaultPath();
    const res = await unpackMemoryVault({
      rootPath: targetPath,
      vaultName: vaultName.trim() || 'My Memory Vault',
      userName: userName.trim() || 'Sovereign Operator',
      trackId: selectedTrack,
      primaryGoal: primaryGoal.trim() || currentTrackObj.tagline
    });
    setIsBusy(false);

    if (res.success && res.vault) {
      setActiveVault(res.vault);
      setIsWizardOpen(false);
      setStatusMsg({
        type: 'ok',
        text: `Unpacked "${res.vault.vaultName}" at ${res.vault.rootPath}`
      });
      if (onOpenManifest && res.manifestContent) {
        onOpenManifest('VAULT_MANIFEST.md', res.manifestContent, res.vault.manifestPath);
      }
    } else {
      setStatusMsg({
        type: 'err',
        text: res.error || 'Could not unpack Memory Vault.'
      });
    }
  };

  const handleConnectExisting = async () => {
    if (!connectPath.trim()) {
      setStatusMsg({ type: 'err', text: 'Please select or enter an existing folder path.' });
      return;
    }
    setIsBusy(true);
    setStatusMsg(null);
    const res = await connectExistingMemoryVault(connectPath.trim());
    setIsBusy(false);

    if (res.success && res.vault) {
      setActiveVault(res.vault);
      setIsWizardOpen(false);
      if (onOpenManifest && res.manifestContent) {
        onOpenManifest('VAULT_MANIFEST.md', res.manifestContent, res.vault.manifestPath);
      }
    } else {
      setStatusMsg({ type: 'err', text: res.error || 'Could not connect folder.' });
    }
  };

  const handleOpenActiveManifest = async () => {
    if (!activeVault) return;
    const res = await sovereignFs.readFile({ path: activeVault.manifestPath });
    if (res.success && res.content && onOpenManifest) {
      onOpenManifest('VAULT_MANIFEST.md', res.content, activeVault.manifestPath);
    } else if (onLaunchPrompt) {
      onLaunchPrompt(
        `Read and summarize my Memory Vault manifest at ${activeVault.manifestPath} and suggest our next action.`,
        'Open Vault Manifest'
      );
    }
  };

  if (activeVault && !isWizardOpen && compactWhenActive) {
    const activeTrack = MEMORY_VAULT_TRACKS.find((t) => t.id === activeVault.trackId) || MEMORY_VAULT_TRACKS[0];
    return (
      <div className="p-3.5 sm:p-4 rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-blue-500/5 to-transparent dark:from-emerald-950/40 dark:via-slate-900/80 dark:to-slate-900/60 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  🧠 {activeVault.vaultName}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-500/30">
                  {activeTrack.badge}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                {activeVault.rootPath}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={handleOpenActiveManifest}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-blue-500 transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-blue-500" />
              VAULT_MANIFEST.md
            </button>

            {onLaunchPrompt && (
              <button
                type="button"
                onClick={() =>
                  onLaunchPrompt(
                    activeTrack.kickoffPrompt,
                    `Build ${activeVault.vaultName}`
                  )
                }
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Guided Brain Builder
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowGpuSetup((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30 transition inline-flex items-center gap-1.5 cursor-pointer"
              title="Auto-detect GPU, Ollama, and Hugging Face models"
            >
              <Cpu className="w-3.5 h-3.5" />
              GPU & AI Symphony
            </button>

            <button
              type="button"
              onClick={() => {
                setIsWizardOpen(true);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition inline-flex items-center gap-1 cursor-pointer"
              title="Create or switch to another Memory Vault"
            >
              <RefreshCw className="w-3 h-3" />
              New / Switch Vault
            </button>
          </div>
        </div>
        {showGpuSetup && (
          <GpuSymphonyWalkthrough
            trackId={activeVault.trackId}
            onLaunchPrompt={onLaunchPrompt}
          />
        )}
      </div>
    );
  }

  return (
    <div className="w-full rounded-2xl border border-blue-500/30 dark:border-blue-500/25 bg-gradient-to-br from-slate-50 via-white to-blue-50/30 dark:from-[#0f1424] dark:via-[#0c101d] dark:to-[#090d16] p-4 sm:p-6 shadow-md space-y-5 text-left">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 dark:border-white/10 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30">
            <Layers className="w-3 h-3" />
            Sovereign Memory Vault • Second Brain Unpacker
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Initialize Your Personal Memory Vault
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            Pick a local folder and unpack your own clean, self-indexing Markdown vault (
            <code className="text-xs px-1 py-0.5 rounded bg-slate-200/70 dark:bg-white/10">VAULT_MANIFEST.md</code>,{' '}
            <code className="text-xs px-1 py-0.5 rounded bg-slate-200/70 dark:bg-white/10">CONSTANTPROMPT.md</code>,
            playbooks, local RAG &amp; interactive HTML dashboards). 100% private on your drive.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200 dark:border-white/10">
          <button
            type="button"
            onClick={() => setMode('create')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
              mode === 'create'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FolderPlus className="w-3.5 h-3.5" />
            Create New Vault
          </button>
          <button
            type="button"
            onClick={() => setMode('connect')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
              mode === 'connect'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            Attach Existing
          </button>
          {activeVault && (
            <button
              type="button"
              onClick={() => setIsWizardOpen(false)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {mode === 'create' ? (
        <div className="space-y-4">
          {/* Step 1: Choose Track */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Choose Your Memory Vault Architecture Track
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {MEMORY_VAULT_TRACKS.map((t) => {
                const Icon = TRACK_ICONS[t.id] || Sparkles;
                const isSelected = selectedTrack === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTrack(t.id)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-blue-500 bg-blue-500/10 dark:bg-blue-500/15 shadow-xs'
                        : 'border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/[0.02] hover:border-blue-400/50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <Icon className={`w-4 h-4 ${isSelected ? 'text-blue-500' : 'text-slate-400'}`} />
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                          {t.badge}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                        {t.title}
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2">
                      {t.tagline}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Name & Goal */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                2. Vault Folder Name
              </label>
              <input
                type="text"
                value={vaultName}
                onChange={(e) => setVaultName(e.target.value)}
                placeholder="My_Memory_Vault"
                className="w-full px-3 py-2 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Your Name / Organization
              </label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="e.g. Alex Rivera / Apex Labs"
                className="w-full px-3 py-2 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Primary Focus / First Project
              </label>
              <input
                type="text"
                value={primaryGoal}
                onChange={(e) => setPrimaryGoal(e.target.value)}
                placeholder={currentTrackObj.tagline}
                className="w-full px-3 py-2 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Step 3: Pick Destination Path & Unpack */}
          <div className="p-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                3. Select Where to Unpack Your Vault on Disk
              </span>
              <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400 truncate max-w-md">
                Target: {computeTargetVaultPath()}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                value={parentFolder}
                onChange={(e) => setParentFolder(e.target.value)}
                placeholder="Click 'Pick Folder...' or type path (e.g. C:\Vaults or E:\My_Brain)"
                className="flex-1 px-3 py-2 rounded-lg text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={handleBrowseParent}
                className="px-3.5 py-2 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-blue-500 transition inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <FolderOpen className="w-3.5 h-3.5 text-blue-500" />
                Pick Folder...
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={handleUnpackVault}
                className="px-4 py-2 rounded-lg text-xs font-extrabold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white shadow-sm transition inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isBusy ? 'Unpacking Vault...' : 'Unpack Memory Vault & Start'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2 pt-1">
              <span>
                Unpacks: <code className="font-mono">VAULT_MANIFEST.md</code>,{' '}
                <code className="font-mono">CONSTANTPROMPT.md</code>,{' '}
                <code className="font-mono">PROFILE.md</code>,{' '}
                {currentTrackObj.folders.map((f) => `${f}/`).join(', ')}
              </span>
              {activeVault && (
                <button
                  type="button"
                  onClick={() => {
                    clearActiveMemoryVault();
                    setActiveVault(null);
                    setStatusMsg({ type: 'ok', text: 'Cleared active vault state for fresh testing.' });
                  }}
                  className="text-rose-500 hover:underline font-semibold cursor-pointer"
                >
                  Reset Active Vault
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-slate-100/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
            Select an Existing Local Memory Vault or Project Folder
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={connectPath}
              onChange={(e) => setConnectPath(e.target.value)}
              placeholder="Click 'Browse Folder...' or paste folder path"
              className="flex-1 px-3 py-2 rounded-lg text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={handleBrowseExisting}
              className="px-3.5 py-2 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-blue-500 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-blue-500" />
              Browse Folder...
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={handleConnectExisting}
              className="px-4 py-2 rounded-lg text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isBusy ? 'Connecting...' : 'Mount Vault'}
            </button>
          </div>
        </div>
      )}

      {statusMsg && (
        <div
          className={`p-3 rounded-lg text-xs font-medium ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
          }`}
        >
          {statusMsg.text}
        </div>
      )}
    </div>
  );
};

