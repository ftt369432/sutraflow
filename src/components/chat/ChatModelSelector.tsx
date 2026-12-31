import React, { useState, useEffect } from 'react';
import { ChevronUp, Cpu, Zap, Brain, Sparkles, Music } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/Popover';
import { switchAIProvider, getCurrentAIProvider, type AIProvider } from '../../services/ai/aiServiceFactory';
import { checkAgyBridgeHealth } from '../../services/acp/agyAcpService';
import type { BridgeHealth } from '../../services/acp/AgyAcpClient';
import { nvidiaBuild, NVIDIA_CURATED_MODELS, type NvidiaModelInfo } from '../../services/ai/NvidiaBuildService';
import { cn } from '../../lib/utils';
import { toast } from 'sonner';
import {
  GEMINI_MODELS,
  CLAUDE_MODELS,
  hasEnvOrStoredKey,
  getLocalThinkingLevel,
  LOCAL_THINKING_STORAGE_KEY,
  type LocalModel,
  type ThinkingLevel,
} from './model-selector/modelCatalog';
import {
  SovereignTabPanel,
  NvidiaTabPanel,
  GeminiTabPanel,
  ClaudeTabPanel,
  AmdCloudTabPanel,
  type SelectorTab,
} from './model-selector/ModelSelectorSections';

let cachedProbe: { isOnline: boolean; models: LocalModel[]; timestamp: number } | null = null;
let probeInFlight: Promise<{ isOnline: boolean; models: LocalModel[] }> | null = null;

async function probeLocalGpuOnce(): Promise<{ isOnline: boolean; models: LocalModel[] }> {
  if (cachedProbe && Date.now() - cachedProbe.timestamp < 30000) return cachedProbe;
  if (probeInFlight) return probeInFlight;

  probeInFlight = (async () => {
    try {
      const res = await fetch('http://127.0.0.1:11434/api/tags', { signal: AbortSignal.timeout(1500) });
      if (res.ok) {
        const data = await res.json();
        const models = Array.isArray(data.models) ? data.models.map((m: any) => ({ name: m.name, size: m.size })) : [];
        cachedProbe = { isOnline: true, models, timestamp: Date.now() };
        return cachedProbe;
      }
    } catch {
      // Local GPU daemon offline
    }
    cachedProbe = { isOnline: false, models: [], timestamp: Date.now() };
    return cachedProbe;
  })().finally(() => {
    probeInFlight = null;
  });

  return probeInFlight;
}

function getInitialTab(provider: AIProvider): SelectorTab {
  if (provider === 'nvidia') return 'nvidia';
  if (provider === 'gemini' || provider === 'google' || provider === 'antigravity') return 'gemini';
  if (provider === 'claude' || (provider as string) === 'anthropic') return 'claude';
  if (provider === 'groq') return 'amd';
  return 'sovereign';
}

function sanitizeLocalModelId(raw?: string | null): string {
  const v = (raw || '').trim();
  if (
    !v ||
    /^(amd|nvidia|gemini|claude|anthropic|groq|openai)\//i.test(v) ||
    /^(gemini-|claude-)/i.test(v) ||
    v === 'qwen3.8:27b' ||
    v === 'genieflow-expert:14b' ||
    v === 'llama3.2:3b'
  ) {
    return 'qwen4-fable:35b-a3b';
  }
  return v;
}

export const ChatModelSelector: React.FC = () => {
  const [currentProvider, setCurrentProvider] = useState<AIProvider>(() => getCurrentAIProvider());
  const [activeTab, setActiveTab] = useState<SelectorTab>(() => getInitialTab(getCurrentAIProvider()));
  const [activeLocalModel, setActiveLocalModel] = useState<string>(() => {
    try {
      const cleaned = sanitizeLocalModelId(localStorage.getItem('genieflow_local_model'));
      if (localStorage.getItem('genieflow_local_model') !== cleaned) {
        localStorage.setItem('genieflow_local_model', cleaned);
      }
      return cleaned;
    } catch { return 'qwen4-fable:35b-a3b'; }
  });
  const [selectedGeminiModel, setSelectedGeminiModel] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('genieflow_gemini_model');
      if (saved === 'gemini-2.5-pro') return 'gemini-3.1-pro-preview';
      if (!saved || saved === 'gemini-3-pro-preview' || saved === 'gemini-3.8-flash') return 'gemini-3-flash-preview';
      return saved;
    } catch { return 'gemini-3-flash-preview'; }
  });
  const [selectedClaudeModel, setSelectedClaudeModel] = useState<string>(() => {
    try { return localStorage.getItem('genieflow_claude_model') || 'claude-sonnet-4-20250514'; } catch { return 'claude-sonnet-4-20250514'; }
  });
  const [selectedNvidiaModel, setSelectedNvidiaModel] = useState<string>(() => {
    try { return nvidiaBuild.getSelectedModel(); } catch { return 'nvidia/nemotron-3.5-lightning-30b-a3b'; }
  });

  const [localModels, setLocalModels] = useState<LocalModel[]>([]);
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevel>(() => getLocalThinkingLevel());
  const handleChangeThinkingLevel = (level: ThinkingLevel) => {
    setThinkingLevel(level);
    try {
      localStorage.setItem(LOCAL_THINKING_STORAGE_KEY, level);
    } catch {}
    toast.success(`Qwen thinking set to ${level.toUpperCase()}`);
  };
  const [isLocalGpuOnline, setIsLocalGpuOnline] = useState<boolean>(false);
  const [nvidiaModels, setNvidiaModels] = useState<NvidiaModelInfo[]>(NVIDIA_CURATED_MODELS);
  const [hasNvidiaKey, setHasNvidiaKey] = useState<boolean>(() => !!nvidiaBuild.getApiKey());
  const [hasGeminiKey, setHasGeminiKey] = useState<boolean>(() =>
    hasEnvOrStoredKey(import.meta.env.VITE_GEMINI_API_KEY, ['gemini_api_key', 'VITE_GEMINI_API_KEY'])
  );
  const [hasClaudeKey, setHasClaudeKey] = useState<boolean>(() =>
    hasEnvOrStoredKey(import.meta.env.VITE_ANTHROPIC_API_KEY, ['anthropic_api_key', 'VITE_ANTHROPIC_API_KEY', 'claude_api_key'])
  );
  const [hasAmdKey, setHasAmdKey] = useState<boolean>(() =>
    hasEnvOrStoredKey(import.meta.env.VITE_AMD_API_KEY, ['amd_api_key', 'VITE_AMD_API_KEY'])
  );

  const [open, setOpen] = useState(false);
  const [editingKeyFor, setEditingKeyFor] = useState<'nvidia' | 'gemini' | 'claude' | 'groq' | 'amd' | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [showPullInput, setShowPullInput] = useState(false);
  const [pullModelName, setPullModelName] = useState('');
  const [isPulling, setIsPulling] = useState(false);
  const [agyHealth, setAgyHealth] = useState<BridgeHealth | null>(null);
  const [probingAgy, setProbingAgy] = useState(false);

  const checkAgyBridge = async () => {
    setProbingAgy(true);
    try {
      const h = await checkAgyBridgeHealth();
      setAgyHealth(h);
    } catch {
      setAgyHealth(null);
    } finally {
      setProbingAgy(false);
    }
  };

  const checkLocalGpu = async () => {
    const p = getCurrentAIProvider();
    if (!open && p !== 'private') return;
    const probe = await probeLocalGpuOnce();
    setIsLocalGpuOnline(probe.isOnline);
    if (probe.isOnline && probe.models.length > 0) setLocalModels(probe.models);
  };

  useEffect(() => {
    const handleSync = () => {
      const p = getCurrentAIProvider();
      setCurrentProvider(p);
      setSelectedNvidiaModel(nvidiaBuild.getSelectedModel());
      setActiveLocalModel(sanitizeLocalModelId(localStorage.getItem('genieflow_local_model')));
      const gSaved = localStorage.getItem('genieflow_gemini_model');
      setSelectedGeminiModel(
        gSaved === 'gemini-2.5-pro'
          ? 'gemini-3.1-pro-preview'
          : (!gSaved || gSaved === 'gemini-3-pro-preview' || gSaved === 'gemini-3.8-flash' ? 'gemini-3-flash-preview' : gSaved)
      );
    };
    handleSync();
    window.addEventListener('genieflow_model_changed', handleSync);
    nvidiaBuild.listModels().then((list) => { if (list && list.length > 0) setNvidiaModels(list); });
    setHasNvidiaKey(!!nvidiaBuild.getApiKey());
    if (currentProvider === 'private') checkLocalGpu();
    return () => window.removeEventListener('genieflow_model_changed', handleSync);
  }, []);

  useEffect(() => {
    if (open || currentProvider === 'private') {
      checkLocalGpu();
      const interval = setInterval(checkLocalGpu, 30000);
      return () => clearInterval(interval);
    }
  }, [open, currentProvider]);

  useEffect(() => {
    if (open || currentProvider === 'antigravity') {
      void checkAgyBridge();
    }
  }, [open, currentProvider]);

  const handleSelectNvidiaModel = (modelId: string) => {
    nvidiaBuild.setSelectedModel(modelId);
    setSelectedNvidiaModel(modelId);
    switchAIProvider('nvidia');
    setCurrentProvider('nvidia');
    localStorage.setItem('genieflow_ai_provider', 'nvidia');
    window.dispatchEvent(new CustomEvent('genieflow_model_changed', { detail: { provider: 'nvidia', model: modelId } }));
    toast.success(`Switched model to NVIDIA ${modelId.split('/').pop() || modelId}`);
    setOpen(false);
  };

  const handleSelectAntigravity = () => {
    switchAIProvider('antigravity');
    setCurrentProvider('antigravity');
    localStorage.setItem('genieflow_ai_provider', 'antigravity');
    window.dispatchEvent(new CustomEvent('genieflow_model_changed', { detail: { provider: 'antigravity', model: 'agy-acp' } }));
    toast.success('Switched to Google AI Subscription (Local Antigravity CLI)');
    setOpen(false);
  };

  const handleSelectGeminiModel = (modelId: string) => {
    localStorage.setItem('genieflow_gemini_model', modelId);
    setSelectedGeminiModel(modelId);
    switchAIProvider('gemini');
    setCurrentProvider('gemini');
    localStorage.setItem('genieflow_ai_provider', 'gemini');
    window.dispatchEvent(new CustomEvent('genieflow_model_changed', { detail: { provider: 'gemini', model: modelId } }));
    const label = GEMINI_MODELS.find((m) => m.id === modelId)?.label || modelId;
    toast.success(`Switched model to ${label}`);
    setOpen(false);
  };

  const handleSelectClaudeModel = (modelId: string) => {
    localStorage.setItem('genieflow_claude_model', modelId);
    setSelectedClaudeModel(modelId);
    switchAIProvider('claude');
    setCurrentProvider('claude');
    localStorage.setItem('genieflow_ai_provider', 'claude');
    window.dispatchEvent(new CustomEvent('genieflow_model_changed', { detail: { provider: 'claude', model: modelId } }));
    const label = CLAUDE_MODELS.find((m) => m.id === modelId)?.label || modelId;
    toast.success(`Switched model to ${label}`);
    setOpen(false);
  };

  const handleSelectProvider = (provider: AIProvider, localModelName?: string) => {
    if (provider === 'nvidia') {
      handleSelectNvidiaModel(selectedNvidiaModel);
      return;
    }
    switchAIProvider(provider);
    setCurrentProvider(provider);
    localStorage.setItem('genieflow_ai_provider', provider);
    if (localModelName) {
      // Map cloud AMD aliases cleanly to installed local Ollama models so Ollama never 404s
      const resolvedLocal = localModelName.startsWith('amd/')
        ? (localModelName.toLowerCase().includes('deepseek') ? 'deepseek-r1:32b' : sanitizeLocalModelId(localModelName))
        : localModelName;
      setActiveLocalModel(resolvedLocal);
      localStorage.setItem('genieflow_local_model', resolvedLocal);
      window.dispatchEvent(new CustomEvent('genieflow_model_changed', { detail: { provider, localModelName: resolvedLocal } }));
      toast.success(`Switched model to ${resolvedLocal}`);
      setOpen(false);
      return;
    }
    window.dispatchEvent(new CustomEvent('genieflow_model_changed', { detail: { provider, localModelName } }));
    toast.success(`Switched model to ${provider.toUpperCase()}`);
    setOpen(false);
  };

  const handleSaveKey = (target: 'nvidia' | 'gemini' | 'claude' | 'groq' | 'amd') => {
    const trimmed = keyInput.trim();
    if (!trimmed) return;
    if (target === 'nvidia') {
      nvidiaBuild.setApiKey(trimmed);
      setHasNvidiaKey(true);
      setEditingKeyFor(null);
      setKeyInput('');
      toast.success('NVIDIA API key saved');
      handleSelectNvidiaModel(selectedNvidiaModel);
      return;
    }
    if (target === 'gemini') {
      localStorage.setItem('gemini_api_key', trimmed);
      localStorage.setItem('VITE_GEMINI_API_KEY', trimmed);
      setHasGeminiKey(true);
      setEditingKeyFor(null);
      setKeyInput('');
      toast.success('Gemini API key saved');
      handleSelectGeminiModel(selectedGeminiModel);
      return;
    }
    if (target === 'claude') {
      localStorage.setItem('anthropic_api_key', trimmed);
      localStorage.setItem('VITE_ANTHROPIC_API_KEY', trimmed);
      localStorage.setItem('claude_api_key', trimmed);
      setHasClaudeKey(true);
      setEditingKeyFor(null);
      setKeyInput('');
      toast.success('Anthropic Claude API key saved');
      handleSelectClaudeModel(selectedClaudeModel);
      return;
    }
    if (target === 'amd') {
      localStorage.setItem('amd_api_key', trimmed);
      localStorage.setItem('VITE_AMD_API_KEY', trimmed);
      setHasAmdKey(true);
      setEditingKeyFor(null);
      setKeyInput('');
      toast.success('AMD API key saved');
      return;
    }
    localStorage.setItem('groq_api_key', trimmed);
    localStorage.setItem('VITE_GROQ_API_KEY', trimmed);
    setEditingKeyFor(null);
    setKeyInput('');
    toast.success('GROQ API key saved');
    handleSelectProvider('groq');
  };

  const handlePullModel = async (modelToPull: string) => {
    const target = modelToPull.trim();
    if (!target) return;
    setIsPulling(true);
    toast.info(`Connecting to Ollama to pull ${target}...`);
    const host = typeof window !== 'undefined' ? window.location.hostname : '127.0.0.1';
    for (const ep of [`http://${host}:11434/api/pull`, 'http://127.0.0.1:11434/api/pull', '/api/ollama/api/pull']) {
      try {
        const res = await fetch(ep, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: target, stream: true }),
        });
        if (res.ok) {
          toast.success(`Model ${target} pull initiated on RTX 4090!`);
          setPullModelName('');
          setShowPullInput(false);
          await checkLocalGpu();
          handleSelectProvider('private', target);
          setIsPulling(false);
          return;
        }
      } catch {
        // Try next endpoint
      }
    }
    toast.error(`Could not pull ${target} via browser. Run "ollama pull ${target}" in PowerShell.`);
    setIsPulling(false);
  };

  const getPillLabel = () => {
    if (currentProvider === 'nvidia') return `NVIDIA: ${selectedNvidiaModel.split('/').pop() || selectedNvidiaModel}`;
    if (currentProvider === 'antigravity') return 'Antigravity · agy acp';
    if (currentProvider === 'gemini' || currentProvider === 'google') {
      return GEMINI_MODELS.find((m) => m.id === selectedGeminiModel)?.label || selectedGeminiModel;
    }
    if (currentProvider === 'claude' || (currentProvider as string) === 'anthropic') {
      return CLAUDE_MODELS.find((m) => m.id === selectedClaudeModel)?.label || selectedClaudeModel;
    }
    if (currentProvider === 'private') return isLocalGpuOnline ? `Local · ${activeLocalModel}` : 'Local GPU (Standby)';
    if (currentProvider === 'groq') return 'Groq Llama 3.3';
    if (currentProvider === 'hybrid') return 'Symphony Swarm';
    return currentProvider.toUpperCase();
  };

  const tabs: { id: SelectorTab; label: string }[] = [
    { id: 'sovereign', label: 'Local' },
    { id: 'nvidia', label: 'NVIDIA' },
    { id: 'gemini', label: 'Gemini' },
    { id: 'claude', label: 'Claude' },
    { id: 'amd', label: 'Cloud' },
  ];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground border border-border/30 transition-colors"
          title="Switch active LLM or view GPU status"
        >
          {currentProvider === 'nvidia' ? (
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
          ) : currentProvider === 'private' ? (
            <Cpu className={cn('w-3.5 h-3.5', isLocalGpuOnline ? 'text-emerald-500' : 'text-amber-500')} />
          ) : currentProvider === 'antigravity' ? (
            <Brain className="w-3.5 h-3.5 text-sky-500" />
          ) : currentProvider === 'gemini' || currentProvider === 'google' ? (
            <Brain className="w-3.5 h-3.5 text-blue-500" />
          ) : currentProvider === 'claude' || (currentProvider as string) === 'anthropic' ? (
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          ) : currentProvider === 'groq' ? (
            <Zap className="w-3.5 h-3.5 text-amber-500" />
          ) : (
            <Music className="w-3.5 h-3.5 text-purple-500" />
          )}
          <span className="truncate max-w-[150px]">{getPillLabel()}</span>
          <span className={cn('w-1.5 h-1.5 rounded-full', (currentProvider === 'nvidia' && hasNvidiaKey) || (currentProvider === 'antigravity' && agyHealth?.ok && agyHealth.agyInstalled) || ((currentProvider === 'gemini' || currentProvider === 'google') && hasGeminiKey) || ((currentProvider === 'claude' || (currentProvider as string) === 'anthropic') && hasClaudeKey) || (isLocalGpuOnline && currentProvider === 'private') ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/50')} />
          <ChevronUp className="w-3 h-3 opacity-60" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        side="top"
        align="start"
        collisionPadding={{ top: 16, bottom: 16, left: 16, right: 76 }}
        className="w-96 max-w-[calc(100vw-5rem)] max-h-[80vh] overflow-y-auto p-3 bg-background/95 backdrop-blur-md border border-border shadow-2xl rounded-xl z-[150]"
      >
        <div className="space-y-2.5">
          {/* Header */}
          <div className="flex items-center justify-between pb-2 border-b border-border/40">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-primary" /> Active Model & Inference
            </span>
            <span className={cn('text-[10px] px-1.5 py-0.5 rounded font-mono font-medium', isLocalGpuOnline ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500')}>
              {isLocalGpuOnline ? '● RTX 4090' : '○ GPU Standby'}
            </span>
          </div>

          {/* 5-Tab Bar */}
          <div className="grid grid-cols-5 gap-1 p-1 bg-muted/50 rounded-lg border border-border/40">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => { setActiveTab(t.id); setEditingKeyFor(null); }}
                className={cn(
                  'py-1.5 px-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer truncate',
                  activeTab === t.id
                    ? 'bg-background text-foreground shadow-sm border border-border/50'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Active Tab Body */}
          {activeTab === 'sovereign' && (
            <SovereignTabPanel
              currentProvider={currentProvider}
              activeLocalModel={activeLocalModel}
              localModels={localModels}
              thinkingLevel={thinkingLevel}
              onChangeThinkingLevel={handleChangeThinkingLevel}
              showPullInput={showPullInput}
              setShowPullInput={setShowPullInput}
              pullModelName={pullModelName}
              setPullModelName={setPullModelName}
              isPulling={isPulling}
              onSelectProvider={handleSelectProvider}
              onPullModel={handlePullModel}
            />
          )}

          {activeTab === 'nvidia' && (
            <NvidiaTabPanel
              currentProvider={currentProvider}
              selectedNvidiaModel={selectedNvidiaModel}
              nvidiaModels={nvidiaModels}
              hasNvidiaKey={hasNvidiaKey}
              editingKey={editingKeyFor === 'nvidia'}
              setEditingKey={(v) => setEditingKeyFor(v ? 'nvidia' : null)}
              keyInput={keyInput}
              setKeyInput={setKeyInput}
              onSelectNvidiaModel={handleSelectNvidiaModel}
              onSaveKey={() => handleSaveKey('nvidia')}
            />
          )}

          {activeTab === 'gemini' && (
            <GeminiTabPanel
              currentProvider={currentProvider}
              selectedGeminiModel={selectedGeminiModel}
              hasGeminiKey={hasGeminiKey}
              editingKey={editingKeyFor === 'gemini'}
              setEditingKey={(v) => setEditingKeyFor(v ? 'gemini' : null)}
              keyInput={keyInput}
              setKeyInput={setKeyInput}
              onSelectGeminiModel={handleSelectGeminiModel}
              onSaveKey={() => handleSaveKey('gemini')}
              agyHealth={agyHealth}
              probingAgy={probingAgy}
              onCheckAgyBridge={() => void checkAgyBridge()}
              onSelectAntigravity={handleSelectAntigravity}
            />
          )}

          {activeTab === 'claude' && (
            <ClaudeTabPanel
              currentProvider={currentProvider}
              selectedClaudeModel={selectedClaudeModel}
              hasClaudeKey={hasClaudeKey}
              editingKey={editingKeyFor === 'claude'}
              setEditingKey={(v) => setEditingKeyFor(v ? 'claude' : null)}
              keyInput={keyInput}
              setKeyInput={setKeyInput}
              onSelectClaudeModel={handleSelectClaudeModel}
              onSaveKey={() => handleSaveKey('claude')}
            />
          )}

          {activeTab === 'amd' && (
            <AmdCloudTabPanel
              currentProvider={currentProvider}
              hasAmdKey={hasAmdKey}
              editingAmdKey={editingKeyFor === 'amd'}
              setEditingAmdKey={(v) => setEditingKeyFor(v ? 'amd' : null)}
              editingGroqKey={editingKeyFor === 'groq'}
              setEditingGroqKey={(v) => setEditingKeyFor(v ? 'groq' : null)}
              keyInput={keyInput}
              setKeyInput={setKeyInput}
              onSaveAmdKey={() => handleSaveKey('amd')}
              onSaveGroqKey={() => handleSaveKey('groq')}
              onSelectProvider={handleSelectProvider}
            />
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
