import React, { useState, useEffect, useCallback } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger } from '../ui/Select';
import { Badge } from '../ui/Badge';
import {
  Zap,
  Brain,
  Sparkles,
  Key,
  Check,
  AlertCircle,
  Settings2,
  Server,
  Cpu,
  Layers,
  RefreshCw,
  Briefcase,
  Scale,
  Stethoscope,
} from 'lucide-react';
import { switchAIProvider, getCurrentAIProvider, type AIProvider } from '../../services/ai/aiServiceFactory';
import { checkAgyBridgeHealth } from '../../services/acp/agyAcpService';
import type { BridgeHealth } from '../../services/acp/AgyAcpClient';
import {
  DomainPackRegistry,
  DOMAIN_PACK_CHANGED_EVENT,
  type DomainPackId,
} from '../../services/packs/DomainPackRegistry';
import { useToast } from '../../hooks/useToast';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

export type LayerMode = 'auto' | 'local-first' | 'cloud-first';

const LAYER_MODE_STORAGE_KEY = 'sutraflow_layer_mode';
const LAYER_MODE_EVENT = 'sutraflow:layer-mode-changed';

interface DetectedGpuState {
  gpuName: string;
  vramMb?: number;
  activeDaemon: string;
  activeEndpoint: string;
  installedModels: string[];
}

function formatShortGpuName(rawName: string): string {
  if (!rawName) return '';
  return rawName
    .replace(/^NVIDIA\s+GeForce\s+/i, '')
    .replace(/^NVIDIA\s+/i, '')
    .replace(/^AMD\s+Radeon\s+/i, 'Radeon ')
    .trim();
}

export const AIProviderSwitcher: React.FC = () => {
  const [currentProvider, setCurrentProvider] = useState<AIProvider>('private');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [localGpuOnline, setLocalGpuOnline] = useState(false);
  const [probingGpu, setProbingGpu] = useState(false);
  const [gpuState, setGpuState] = useState<DetectedGpuState>({
    gpuName: '',
    vramMb: undefined,
    activeDaemon: '',
    activeEndpoint: '',
    installedModels: [],
  });
  const [layerMode, setLayerMode] = useState<LayerMode>(() => {
    const saved = localStorage.getItem(LAYER_MODE_STORAGE_KEY);
    if (saved === 'local-first' || saved === 'cloud-first' || saved === 'auto') {
      return saved;
    }
    return 'auto';
  });
  const [domainPack, setDomainPack] = useState<DomainPackId>(() =>
    DomainPackRegistry.getActivePackId()
  );
  const [customGpuUrl, setCustomGpuUrl] = useState(
    () => localStorage.getItem('genieflow_local_gpu_url') || ''
  );
  const [customModel, setCustomModel] = useState(
    () => localStorage.getItem('genieflow_local_model') || ''
  );
  const [agyHealth, setAgyHealth] = useState<BridgeHealth | null>(null);
  const [probingAgy, setProbingAgy] = useState(false);
  const { toast } = useToast();

  const checkAgyBridge = useCallback(async () => {
    setProbingAgy(true);
    try {
      const health = await checkAgyBridgeHealth();
      setAgyHealth(health);
    } catch {
      setAgyHealth(null);
    } finally {
      setProbingAgy(false);
    }
  }, []);

  const checkLocalGpu = useCallback(async () => {
    setProbingGpu(true);
    let detectedName = '';
    let detectedVram: number | undefined;
    let detectedDaemon = '';
    let detectedEndpoint = '';
    const modelSet = new Set<string>();

    try {
      const electronDetect = (window as any).electronBridge?.gpu?.detect;
      if (typeof electronDetect === 'function') {
        const hw = await electronDetect();
        if (hw && hw.success) {
          if (typeof hw.gpuName === 'string') detectedName = hw.gpuName;
          if (typeof hw.vramMb === 'number') detectedVram = hw.vramMb;
          if (typeof hw.activeDaemon === 'string') detectedDaemon = hw.activeDaemon;
          if (typeof hw.activeEndpoint === 'string') detectedEndpoint = hw.activeEndpoint;
          if (Array.isArray(hw.installedModels)) {
            hw.installedModels.forEach((m: unknown) => {
              if (typeof m === 'string' && m.trim()) modelSet.add(m.trim());
            });
          }
        }
      }
    } catch {
      // Continue to browser localhost daemon probes
    }

    // Probe local inference daemons if Electron did not already confirm an active daemon + models
    if (!detectedDaemon || modelSet.size === 0) {
      const probes = [
        {
          daemon: 'Ollama',
          probeUrl: 'http://127.0.0.1:11434/api/tags',
          endpoint: 'http://127.0.0.1:11434/v1',
          parseModels: (data: any): string[] =>
            Array.isArray(data?.models)
              ? data.models.map((m: any) => m?.name || m?.model).filter(Boolean)
              : [],
        },
        {
          daemon: 'vLLM',
          probeUrl: 'http://127.0.0.1:8000/v1/models',
          endpoint: 'http://127.0.0.1:8000/v1',
          parseModels: (data: any): string[] =>
            Array.isArray(data?.data)
              ? data.data.map((m: any) => m?.id).filter(Boolean)
              : [],
        },
        {
          daemon: 'LM Studio',
          probeUrl: 'http://127.0.0.1:1234/v1/models',
          endpoint: 'http://127.0.0.1:1234/v1',
          parseModels: (data: any): string[] =>
            Array.isArray(data?.data)
              ? data.data.map((m: any) => m?.id).filter(Boolean)
              : [],
        },
      ];

      const results = await Promise.allSettled(
        probes.map(async (p) => {
          const res = await fetch(p.probeUrl, {
            method: 'GET',
            signal: AbortSignal.timeout(1500),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const json = await res.json();
          return {
            daemon: p.daemon,
            endpoint: p.endpoint,
            models: p.parseModels(json),
          };
        })
      );

      for (const r of results) {
        if (r.status === 'fulfilled') {
          if (!detectedDaemon) detectedDaemon = r.value.daemon;
          if (!detectedEndpoint) detectedEndpoint = r.value.endpoint;
          r.value.models.forEach((m) => modelSet.add(m));
        }
      }
    }

    const installedModels = Array.from(modelSet);
    const isOnline = Boolean(detectedDaemon || detectedEndpoint || installedModels.length > 0);

    setGpuState({
      gpuName: detectedName,
      vramMb: detectedVram,
      activeDaemon: detectedDaemon,
      activeEndpoint: detectedEndpoint,
      installedModels,
    });
    setLocalGpuOnline(isOnline);
    setProbingGpu(false);
  }, []);

  useEffect(() => {
    const active = getCurrentAIProvider();
    setCurrentProvider(active);
    checkKeyStatus(active);
    checkLocalGpu();
    if (active === 'antigravity') {
      void checkAgyBridge();
    }

    const handlePackChanged = (evt: Event) => {
      const customEvt = evt as CustomEvent<{ packId?: DomainPackId }>;
      if (customEvt.detail?.packId) {
        setDomainPack(customEvt.detail.packId);
      } else {
        setDomainPack(DomainPackRegistry.getActivePackId());
      }
    };

    window.addEventListener(DOMAIN_PACK_CHANGED_EVENT, handlePackChanged);
    return () => {
      window.removeEventListener(DOMAIN_PACK_CHANGED_EVENT, handlePackChanged);
    };
  }, [checkLocalGpu]);

  const checkKeyStatus = (provider: AIProvider) => {
    if (provider === 'gemini') {
      const key =
        localStorage.getItem('gemini_api_key') ||
        localStorage.getItem('VITE_GEMINI_API_KEY') ||
        '';
      setHasKey(!!key);
      setApiKeyInput(key);
    } else if (provider === 'groq') {
      const key =
        localStorage.getItem('groq_api_key') ||
        localStorage.getItem('VITE_GROQ_API_KEY') ||
        '';
      setHasKey(!!key);
      setApiKeyInput(key);
    } else if (provider === 'claude') {
      const key = localStorage.getItem('anthropic_api_key') || '';
      setHasKey(!!key);
      setApiKeyInput(key);
    } else if (provider === 'private') {
      const key = localStorage.getItem('genieflow_api_key') || '';
      setHasKey(!!key);
      setApiKeyInput(key);
      setCustomGpuUrl(localStorage.getItem('genieflow_local_gpu_url') || '');
      setCustomModel(localStorage.getItem('genieflow_local_model') || '');
    } else if (provider === 'antigravity') {
      setHasKey(true);
      void checkAgyBridge();
    } else {
      setHasKey(true);
    }
  };

  const handleSwitchProvider = (provider: AIProvider) => {
    try {
      switchAIProvider(provider);
      setCurrentProvider(provider);
      checkKeyStatus(provider);
      if (provider === 'private') {
        checkLocalGpu();
      } else if (provider === 'antigravity') {
        void checkAgyBridge();
        setShowKeyInput(true);
      }
      toast.success(`Switched to ${provider.toUpperCase()}`);
    } catch {
      toast.error(`Failed to switch to ${provider.toUpperCase()}`);
    }
  };

  const handleLayerModeChange = (mode: string) => {
    const nextMode = (
      mode === 'local-first' || mode === 'cloud-first' ? mode : 'auto'
    ) as LayerMode;
    setLayerMode(nextMode);
    localStorage.setItem(LAYER_MODE_STORAGE_KEY, nextMode);
    window.dispatchEvent(
      new CustomEvent(LAYER_MODE_EVENT, { detail: { layerMode: nextMode } })
    );

    if (nextMode === 'local-first' && localGpuOnline) {
      if (gpuState.activeEndpoint && !localStorage.getItem('genieflow_local_gpu_url')) {
        localStorage.setItem('genieflow_local_gpu_url', gpuState.activeEndpoint);
        setCustomGpuUrl(gpuState.activeEndpoint);
      }
      switchAIProvider('private');
      setCurrentProvider('private');
    } else if (nextMode === 'auto' && localGpuOnline && currentProvider !== 'hybrid') {
      // Keep user's explicit provider intact while broadcasting layered routing preference
    }

    const label =
      nextMode === 'local-first'
        ? 'Local GPU First'
        : nextMode === 'cloud-first'
          ? 'Cloud First'
          : 'Auto-Layered';
    toast.info(`Layering mode: ${label}`);
  };

  const handleDomainPackChange = (nextPack: string) => {
    const packId = nextPack as DomainPackId;
    setDomainPack(packId);
    DomainPackRegistry.setActivePackId(packId);
    const label =
      packId === 'auto'
        ? 'Auto-Detect (Universal)'
        : DomainPackRegistry.getPack(packId)?.name || packId;
    toast.info(`Domain Pack: ${label}`);
  };

  const handleSelectInstalledModel = (modelName: string) => {
    setCustomModel(modelName);
    localStorage.setItem('genieflow_local_model', modelName);
    const endpoint =
      gpuState.activeEndpoint || customGpuUrl || 'http://127.0.0.1:11434/v1';
    if (!customGpuUrl || customGpuUrl.includes('integrate.api.nvidia.com')) {
      setCustomGpuUrl(endpoint);
      localStorage.setItem('genieflow_local_gpu_url', endpoint);
    }
    if (currentProvider !== 'private') {
      switchAIProvider('private');
      setCurrentProvider('private');
    }
    toast.success(`Selected local model: ${modelName}`);
  };

  const handleSaveKey = () => {
    const trimmed = apiKeyInput.trim();
    if (currentProvider === 'gemini') {
      localStorage.setItem('gemini_api_key', trimmed);
      localStorage.setItem('VITE_GEMINI_API_KEY', trimmed);
    } else if (currentProvider === 'groq') {
      localStorage.setItem('groq_api_key', trimmed);
      localStorage.setItem('VITE_GROQ_API_KEY', trimmed);
    } else if (currentProvider === 'claude') {
      localStorage.setItem('anthropic_api_key', trimmed);
    } else if (currentProvider === 'private') {
      if (trimmed) localStorage.setItem('genieflow_api_key', trimmed);
      else localStorage.removeItem('genieflow_api_key');

      if (customGpuUrl.trim()) {
        localStorage.setItem('genieflow_local_gpu_url', customGpuUrl.trim());
      } else {
        localStorage.removeItem('genieflow_local_gpu_url');
      }

      if (customModel.trim()) {
        localStorage.setItem('genieflow_local_model', customModel.trim());
      }
    }
    setHasKey(!!trimmed || currentProvider === 'private');
    setShowKeyInput(false);
    toast.success(`Configuration saved! ${currentProvider.toUpperCase()} active.`);
  };

  const applyPreset = (name: 'nvidia' | 'amd' | 'ollama') => {
    if (name === 'nvidia') {
      setCustomGpuUrl('https://integrate.api.nvidia.com/v1');
      setCustomModel('nvidia/nemotron-3-super-120b-a12b');
      toast.info('Applied NVIDIA Build preset.');
    } else if (name === 'amd') {
      setCustomGpuUrl('http://127.0.0.1:8000/v1');
      setCustomModel(gpuState.installedModels[0] || 'Qwen/Qwen2.5-32B-Instruct');
      toast.info('Applied AMD ROCm / vLLM local preset (port 8000).');
    } else if (name === 'ollama') {
      setCustomGpuUrl('http://127.0.0.1:11434/v1');
      setCustomModel(gpuState.installedModels[0] || 'deepseek-r1:32b');
      toast.info('Applied Local GPU / Ollama preset (port 11434).');
    }
  };

  const getProviderIcon = (provider: AIProvider) => {
    switch (provider) {
      case 'groq':
        return <Zap className="w-4 h-4 text-blue-500" />;
      case 'gemini':
        return <Brain className="w-4 h-4 text-green-500" />;
      case 'private':
        return <Cpu className="w-4 h-4 text-emerald-500" />;
      case 'hybrid':
        return <Layers className="w-4 h-4 text-indigo-500" />;
      case 'claude':
        return <Sparkles className="w-4 h-4 text-orange-500" />;
      case 'nvidia':
        return <Sparkles className="w-4 h-4 text-purple-400" />;
      case 'antigravity':
        return <Brain className="w-4 h-4 text-sky-500" />;
      default:
        return <Sparkles className="w-4 h-4 text-purple-500" />;
    }
  };

  const getProviderLabel = (provider: AIProvider) => {
    const shortGpu = formatShortGpuName(gpuState.gpuName);
    switch (provider) {
      case 'nvidia':
        return 'NVIDIA Build (Cloud NIM)';
      case 'groq':
        return 'Groq (Cloud Fast)';
      case 'gemini':
        return 'Gemini (Cloud)';
      case 'antigravity':
        return 'Google AI Subscription (Antigravity CLI)';
      case 'private':
        return shortGpu ? `Private / Local ${shortGpu}` : 'Private / Local GPU';
      case 'hybrid':
        return 'Hybrid (Smart Layering)';
      case 'claude':
        return 'Claude (Anthropic)';
      default:
        return provider.toUpperCase();
    }
  };

  const shortGpuName = formatShortGpuName(gpuState.gpuName);
  const vramGb = gpuState.vramMb ? `${Math.round(gpuState.vramMb / 1024)}GB` : '';
  const hardwarePillText = localGpuOnline
    ? `🟢 ${shortGpuName || gpuState.activeDaemon || 'Local GPU'}${vramGb ? ` (${vramGb})` : ''} / Local GPU Ready`
    : shortGpuName
      ? `☁️ Cloud Layer Active (${shortGpuName} Idle)`
      : '☁️ Cloud Layer Active';

  return (
    <div className="space-y-2">
      {/* Live Hardware & Layering Status Pill */}
      <div className="flex items-center justify-between gap-1.5 rounded-md border border-border/70 bg-slate-100/80 dark:bg-slate-900/70 px-2 py-1">
        <button
          type="button"
          onClick={() => {
            if (localGpuOnline) {
              handleSwitchProvider('private');
              setShowKeyInput(true);
            } else {
              checkLocalGpu();
            }
          }}
          className="text-[10px] font-medium text-left truncate cursor-pointer hover:opacity-85"
          title={
            localGpuOnline
              ? `Active daemon: ${gpuState.activeDaemon || 'Local'} (${gpuState.installedModels.length} model(s) ready)`
              : 'No local Ollama/vLLM/LM Studio daemon detected — routing via Cloud Layer'
          }
        >
          {hardwarePillText}
        </button>
        <button
          type="button"
          onClick={checkLocalGpu}
          className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-muted-foreground cursor-pointer shrink-0"
          title="Re-scan local GPU hardware & inference daemons (Ollama / vLLM / LM Studio)"
        >
          <RefreshCw className={`w-3 h-3 ${probingGpu ? 'animate-spin text-emerald-500' : ''}`} />
        </button>
      </div>

      {/* AI Provider Header & Config Button */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">AI Model</span>
        <div className="flex items-center gap-1.5">
          <Badge variant="secondary" className="text-xs px-2 py-0.5">
            {currentProvider.toUpperCase()}
          </Badge>
          <button
            onClick={() => setShowKeyInput(!showKeyInput)}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
            title={
              currentProvider === 'private'
                ? 'Configure NVIDIA, AMD, or Local GPU endpoint & models'
                : 'Configure API Key'
            }
          >
            {currentProvider === 'private' ? (
              <Settings2 className="w-3.5 h-3.5 text-purple-400" />
            ) : (
              <Key className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      <Select value={currentProvider} onValueChange={handleSwitchProvider}>
        <SelectTrigger className="w-full h-8 text-xs justify-start">
          <div className="flex items-center gap-2 truncate">
            {getProviderIcon(currentProvider)}
            <span className="truncate">{getProviderLabel(currentProvider)}</span>
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="nvidia">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>NVIDIA Build (Cloud NIM)</span>
            </div>
          </SelectItem>
          <SelectItem value="private">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-500" />
              <span>
                {shortGpuName
                  ? `Private / Local ${shortGpuName} GPU`
                  : 'Private / Local GPU (Ollama / vLLM)'}
              </span>
            </div>
          </SelectItem>
          <SelectItem value="gemini">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-green-500" />
              <span>Gemini (Google Cloud)</span>
            </div>
          </SelectItem>
          <SelectItem value="antigravity">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-sky-500" />
              <span>Google AI Subscription (Local Antigravity CLI — No API Key)</span>
            </div>
          </SelectItem>
          <SelectItem value="groq">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-blue-500" />
              <span>Groq (Llama 3.3 Fast)</span>
            </div>
          </SelectItem>
          <SelectItem value="claude">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <span>Claude (Anthropic)</span>
            </div>
          </SelectItem>
          <SelectItem value="hybrid">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-500" />
              <span>Hybrid (Smart Layering)</span>
            </div>
          </SelectItem>
        </SelectContent>
      </Select>

      {/* Compact Layering Mode + Domain Pack Selectors */}
      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
        <div>
          <span className="text-[10px] font-medium text-muted-foreground block mb-0.5">
            Layering
          </span>
          <Select value={layerMode} onValueChange={handleLayerModeChange}>
            <SelectTrigger className="w-full h-7 text-[11px] px-2">
              <span className="truncate">
                {layerMode === 'local-first'
                  ? 'Local GPU First'
                  : layerMode === 'cloud-first'
                    ? 'Cloud First'
                    : 'Auto-Layered'}
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto-Layered</SelectItem>
              <SelectItem value="local-first">Local GPU First</SelectItem>
              <SelectItem value="cloud-first">Cloud First</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <span className="text-[10px] font-medium text-muted-foreground block mb-0.5">
            Domain Pack
          </span>
          <Select value={domainPack} onValueChange={handleDomainPackChange}>
            <SelectTrigger className="w-full h-7 text-[11px] px-2">
              <span className="truncate">
                {domainPack === 'auto'
                  ? 'Auto-Detect'
                  : domainPack === 'universal-core'
                    ? 'Universal Core'
                    : domainPack === 'business-agentification'
                      ? 'Business Agent'
                      : domainPack === 'legal-sovereign'
                        ? 'Legal Sovereign'
                        : 'Clinical Zero-PHI'}
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Auto-Detect
                </span>
              </SelectItem>
              <SelectItem value="universal-core">
                <span className="flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-sky-400" /> Universal Core
                </span>
              </SelectItem>
              <SelectItem value="business-agentification">
                <span className="flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-amber-400" /> Business Agentification
                </span>
              </SelectItem>
              <SelectItem value="legal-sovereign">
                <span className="flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-purple-400" /> Legal Sovereign
                </span>
              </SelectItem>
              <SelectItem value="healthcare-clinical">
                <span className="flex items-center gap-1.5">
                  <Stethoscope className="w-3.5 h-3.5 text-emerald-400" /> Healthcare Clinical
                </span>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Provider / Local GPU Configuration Drawer */}
      {showKeyInput && (
        <div className="p-2.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-border/80 space-y-2 mt-1 text-xs shadow-sm">
          {currentProvider === 'private' ? (
            <>
              <div className="flex items-center justify-between text-[11px] font-semibold text-foreground">
                <span className="flex items-center gap-1">
                  <Server className="w-3 h-3 text-purple-400" /> Local GPU / Custom Endpoint
                </span>
                {(localGpuOnline || customGpuUrl) && (
                  <span className="text-emerald-500 text-[10px] flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    {gpuState.activeDaemon || 'Configured'}
                  </span>
                )}
              </div>

              {/* Quick Presets */}
              <div className="flex items-center gap-1 flex-wrap pt-0.5">
                <button
                  type="button"
                  onClick={() => applyPreset('nvidia')}
                  className="px-2 py-0.5 rounded text-[10px] bg-indigo-500/10 hover:bg-indigo-500/25 text-indigo-400 border border-indigo-500/30 cursor-pointer font-medium"
                >
                  NVIDIA Build
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('amd')}
                  className="px-2 py-0.5 rounded text-[10px] bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 cursor-pointer font-medium"
                >
                  AMD ROCm/vLLM
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('ollama')}
                  className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/10 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 cursor-pointer font-medium"
                >
                  {shortGpuName ? `Local ${shortGpuName}` : 'Local Ollama'}
                </button>
              </div>

              {/* 1-Click Installed Local Models Chips */}
              {gpuState.installedModels.length > 0 && (
                <div>
                  <label className="text-[10px] text-muted-foreground block mb-1">
                    Installed Local Models ({gpuState.installedModels.length} detected — 1-click select):
                  </label>
                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                    {gpuState.installedModels.map((m) => {
                      const active = customModel === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => handleSelectInstalledModel(m)}
                          className={`px-2 py-0.5 rounded text-[10px] border cursor-pointer transition-colors ${
                            active
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 font-semibold'
                              : 'bg-slate-200/70 dark:bg-slate-800 hover:bg-emerald-500/15 text-foreground border-border'
                          }`}
                        >
                          {m}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="text-[10px] text-muted-foreground block mb-0.5">
                  Endpoint URL (OpenAI Compatible):
                </label>
                <Input
                  type="text"
                  placeholder="http://127.0.0.1:11434/v1 or http://127.0.0.1:8000/v1"
                  value={customGpuUrl}
                  onChange={(e) => setCustomGpuUrl(e.target.value)}
                  className="h-7 text-xs bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="text-[10px] text-muted-foreground block mb-0.5">
                  API Key (Optional for Local GPU):
                </label>
                <Input
                  type="password"
                  placeholder="Leave blank for local Ollama / vLLM / LM Studio..."
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  className="h-7 text-xs bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="text-[10px] text-muted-foreground block mb-0.5">
                  Model Name:
                </label>
                <Input
                  type="text"
                  placeholder="qwen2.5-coder:32b or deepseek-r1:32b"
                  value={customModel}
                  onChange={(e) => setCustomModel(e.target.value)}
                  className="h-7 text-xs bg-white dark:bg-slate-800"
                />
              </div>
            </>
          ) : currentProvider === 'antigravity' ? (
            <>
              <div className="flex items-center justify-between text-[11px] font-semibold text-foreground">
                <span className="flex items-center gap-1.5">
                  <Brain className="w-3.5 h-3.5 text-sky-500" />
                  Google AI Subscription (agy acp)
                </span>
                <button
                  type="button"
                  onClick={() => void checkAgyBridge()}
                  className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-muted-foreground cursor-pointer"
                  title="Re-check SutraFlow Local Bridge (http://127.0.0.1:4789/health)"
                >
                  <RefreshCw className={`w-3 h-3 ${probingAgy ? 'animate-spin text-sky-500' : ''}`} />
                </button>
              </div>

              {!agyHealth || !agyHealth.ok ? (
                <div className="p-2 rounded border border-amber-500/40 bg-amber-500/10 space-y-1.5 text-[11px]">
                  <div className="flex items-center gap-1.5 font-medium text-amber-400">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>SutraFlow Local Bridge is offline (127.0.0.1:4789)</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Run in your SutraFlow repo to connect your Google AI subscription with zero API key:
                  </p>
                  <code className="block px-2 py-1 rounded bg-slate-950 text-sky-300 text-[10px] select-all">
                    cd bridge && npm start
                  </code>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 text-[10px] px-2 cursor-pointer"
                    onClick={() => void checkAgyBridge()}
                  >
                    Re-check Bridge
                  </Button>
                </div>
              ) : !agyHealth.agyInstalled ? (
                <div className="p-2 rounded border border-amber-500/40 bg-amber-500/10 space-y-1.5 text-[11px]">
                  <div className="flex items-center gap-1.5 font-medium text-amber-400">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Bridge online, but Antigravity CLI (`agy`) not found</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Install Google Antigravity CLI and run <code>agy</code> once to sign in with Google.
                  </p>
                  <a
                    href="https://antigravity.google/docs/install/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center px-2 py-1 rounded bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-medium"
                  >
                    Install Antigravity CLI
                  </a>
                </div>
              ) : (
                <div className="p-2 rounded border border-emerald-500/40 bg-emerald-500/10 space-y-1 text-[11px]">
                  <div className="flex items-center gap-1.5 font-medium text-emerald-400">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>Connected to Local Antigravity (`agy acp`)</span>
                  </div>
                  {agyHealth.agyPath && (
                    <div className="text-[10px] text-muted-foreground truncate" title={agyHealth.agyPath}>
                      CLI: {agyHealth.agyPath}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between text-[11px] font-semibold text-foreground">
                <span>{currentProvider.toUpperCase()} API Key</span>
                {hasKey && (
                  <span className="text-emerald-500 text-[10px] flex items-center gap-1">
                    <Check className="w-3 h-3" /> Saved
                  </span>
                )}
              </div>
              <Input
                type="password"
                placeholder={`Paste ${currentProvider} API key...`}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                className="h-7 text-xs bg-white dark:bg-slate-800"
              />
            </>
          )}

          <div className="flex justify-end gap-1.5 pt-1">
            <Button
              size="sm"
              variant="ghost"
              className="h-6 text-[11px] px-2 cursor-pointer"
              onClick={() => setShowKeyInput(false)}
            >
              {currentProvider === 'antigravity' ? 'Close' : 'Cancel'}
            </Button>
            {currentProvider !== 'antigravity' && (
              <Button
                size="sm"
                className="h-6 text-[11px] px-3 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                onClick={handleSaveKey}
              >
                Save Config
              </Button>
            )}
          </div>
        </div>
      )}

      {currentProvider === 'antigravity' && !showKeyInput && (
        <div className="flex items-center justify-between text-xs text-muted-foreground mt-1 px-1">
          <span className="truncate">
            {agyHealth?.ok && agyHealth.agyInstalled
              ? '🟢 Connected to Local Antigravity (agy acp)'
              : agyHealth?.ok
                ? '🟡 Bridge online — install agy CLI'
                : '🟡 Local Bridge offline (127.0.0.1:4789)'}
          </span>
          <button
            type="button"
            onClick={() => setShowKeyInput(true)}
            className="text-[10px] text-sky-400 hover:underline cursor-pointer shrink-0 ml-2"
          >
            Status
          </button>
        </div>
      )}

      {currentProvider === 'private' && (
        <div className="flex items-center justify-between text-xs text-muted-foreground mt-1 px-1">
          <span className="truncate">
            {customGpuUrl && customGpuUrl.includes('nvidia')
              ? '☁️ NVIDIA Build Cloud'
              : gpuState.activeDaemon
                ? `⚡ ${gpuState.activeDaemon}${customModel ? ` · ${customModel}` : ''}`
                : customGpuUrl && customGpuUrl.includes('8000')
                  ? '⚡ AMD ROCm / vLLM'
                  : '🔒 Local Private GPU'}
          </span>
          <span
            className={`text-[10px] font-bold flex items-center gap-1 shrink-0 ${
              localGpuOnline || (customGpuUrl && customGpuUrl.length > 5)
                ? 'text-emerald-500'
                : 'text-amber-500'
            }`}
          >
            {localGpuOnline || (customGpuUrl && customGpuUrl.length > 5) ? (
              <Check className="w-3 h-3" />
            ) : (
              <AlertCircle className="w-3 h-3" />
            )}
            {customGpuUrl && customGpuUrl.includes('nvidia')
              ? 'NVIDIA Active'
              : localGpuOnline
                ? `${shortGpuName || gpuState.activeDaemon || 'Local GPU'} Online`
                : 'Standby'}
          </span>
        </div>
      )}
      {currentProvider === 'gemini' && !hasKey && (
        <button
          onClick={() => setShowKeyInput(true)}
          className="w-full text-left text-[11px] text-amber-500 hover:underline px-1 flex items-center gap-1 mt-1 cursor-pointer"
        >
          <AlertCircle className="w-3 h-3" /> Set Gemini API Key to enable live chat
        </button>
      )}
      {currentProvider === 'groq' && !hasKey && (
        <button
          onClick={() => setShowKeyInput(true)}
          className="w-full text-left text-[11px] text-amber-500 hover:underline px-1 flex items-center gap-1 mt-1 cursor-pointer"
        >
          <AlertCircle className="w-3 h-3" /> Set Groq API Key to enable live chat
        </button>
      )}
    </div>
  );
};

export default AIProviderSwitcher;
