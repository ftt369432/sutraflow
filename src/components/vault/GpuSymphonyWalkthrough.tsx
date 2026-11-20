import React, { useState } from 'react';
import {
  Cpu,
  Download,
  ExternalLink,
  Loader2,
  Search,
  Sparkles,
  CheckCircle2,
  Zap,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import {
  scanLocalHardware,
  recommendSymphonyModels,
  searchHuggingFaceModels,
  pullLocalOllamaModel,
  buildLocalSymphonyMarkdown,
  HardwareScanResult,
  HuggingFaceModelHit
} from '../../services/hardware/hardwareDetector';
import { saveArtifactToMemoryVault } from '../../services/vault/memoryVaultService';

interface GpuSymphonyWalkthroughProps {
  trackId: string;
  onLaunchPrompt?: (prompt: string, title?: string) => void;
}

const PURPOSE_OPTIONS = [
  { id: 'speed', label: 'Fast Daily Co-Pilot' },
  { id: 'context', label: 'Long-Context Books & Docs' },
  { id: 'coding', label: 'Full-Stack Coding & MCPs' },
  { id: 'privacy', label: '100% Offline Zero-PHI Privacy' }
];

export const GpuSymphonyWalkthrough: React.FC<GpuSymphonyWalkthroughProps> = ({
  trackId,
  onLaunchPrompt
}) => {
  const [scan, setScan] = useState<HardwareScanResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [purpose, setPurpose] = useState<string>('Long-Context Books & Docs');
  const [hfQuery, setHfQuery] = useState<string>('Qwen2.5-14B-Instruct GGUF');
  const [hfHits, setHfHits] = useState<HuggingFaceModelHit[]>([]);
  const [isSearchingHf, setIsSearchingHf] = useState(false);
  const [pullingModel, setPullingModel] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const handleScan = async () => {
    setIsScanning(true);
    setStatusNote(null);
    const result = await scanLocalHardware();
    setScan(result);
    setIsScanning(false);
  };

  const handleSearchHf = async (queryOverride?: string) => {
    const q = (queryOverride || hfQuery).trim();
    if (!q) return;
    setHfQuery(q);
    setIsSearchingHf(true);
    const hits = await searchHuggingFaceModels(q);
    setHfHits(hits);
    setIsSearchingHf(false);
  };

  const handlePullModel = async (tag: string) => {
    setPullingModel(tag);
    setStatusNote(`Pulling ${tag} via local Ollama...`);
    const res = await pullLocalOllamaModel(tag);
    setPullingModel(null);
    if (res.success) {
      setStatusNote(`Model "${tag}" downloaded and ready in Ollama.`);
      handleScan();
    } else {
      setStatusNote(res.error || `Could not pull ${tag}. Make sure Ollama is installed.`);
    }
  };

  const handleSaveSymphonyToVault = async () => {
    if (!scan) return;
    const recs = recommendSymphonyModels(scan, trackId);
    const md = buildLocalSymphonyMarkdown(scan, recs, purpose);
    const res = await saveArtifactToMemoryVault({
      title: 'LOCAL_AI_SYMPHONY',
      content: md,
      category: 'playbook'
    });
    if (res.success) {
      setStatusNote(`Saved LOCAL_AI_SYMPHONY.md to AI Drive (${res.savedPath})`);
    } else {
      setStatusNote(res.error || 'Could not save Symphony profile.');
    }
  };

  const recs = scan ? recommendSymphonyModels(scan, trackId) : [];

  return (
    <div className="mt-3 rounded-xl border border-indigo-500/20 bg-slate-950/60 p-3.5 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <div className="font-bold text-slate-100">Private GPU & Symphony of AI Setup</div>
            <div className="text-[11px] text-slate-400">
              Auto-detect your GPU/VRAM, pick models for speed vs. context length, and pull from Ollama or Hugging Face.
            </div>
          </div>
        </div>
        <button
          onClick={handleScan}
          disabled={isScanning}
          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
        >
          {isScanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          <span>{scan ? 'Re-Scan Hardware' : 'Auto-Detect GPU & Models'}</span>
        </button>
      </div>

      {/* Purpose selector */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-400 mr-1">Your Purpose:</span>
        {PURPOSE_OPTIONS.map((p) => (
          <button
            key={p.id}
            onClick={() => setPurpose(p.label)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
              purpose === p.label
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {scan && (
        <div className="space-y-3 pt-1">
          {/* Hardware Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">GPU / Tier</div>
              <div className="font-semibold text-slate-100 mt-0.5 truncate">
                {scan.gpus[0]
                  ? `${scan.gpus[0].name} (${Math.round((scan.gpus[0].vramTotalMb / 1024) * 10) / 10} GB)`
                  : 'CPU / Hybrid Cloud'}
              </div>
              <div className="text-[10px] text-indigo-400 mt-0.5">{scan.tierLabel}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">System Memory</div>
              <div className="font-semibold text-slate-100 mt-0.5">{scan.totalRamGb} GB RAM</div>
              <div className="text-[10px] text-slate-400 mt-0.5">{scan.cpuCores} CPU Threads</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Local AI Engine</div>
              <div className="font-semibold text-slate-100 mt-0.5">
                {scan.ollamaRunning ? `Ollama Active (${scan.ollamaModels.length} models)` : 'Ollama Not Running'}
              </div>
              <div className="text-[10px] text-emerald-400 mt-0.5">
                {scan.localServerUrl ? `Local API: ${scan.localServerUrl}` : 'Ready for 1-click setup'}
              </div>
            </div>
          </div>

          {/* 3-Tier Symphony Recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {recs.map((rec) => {
              const alreadyInstalled = scan.ollamaModels.some((m) =>
                m.name.toLowerCase().startsWith(rec.ollamaTag.split(':')[0].toLowerCase())
              );
              return (
                <div
                  key={rec.role}
                  className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                        {rec.role}
                      </span>
                      <span className="text-[10px] text-slate-400">{rec.contextLength}</span>
                    </div>
                    <div className="font-mono font-bold text-slate-100 mt-1">{rec.ollamaTag}</div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">{rec.whyRecommended}</p>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      onClick={() => handlePullModel(rec.ollamaTag)}
                      disabled={pullingModel === rec.ollamaTag}
                      className={`flex-1 py-1 px-2 rounded text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition ${
                        alreadyInstalled
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-200 border border-indigo-500/30'
                      }`}
                    >
                      {pullingModel === rec.ollamaTag ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : alreadyInstalled ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Download className="w-3 h-3" />
                      )}
                      <span>{alreadyInstalled ? 'Installed' : 'Pull Ollama'}</span>
                    </button>
                    <button
                      onClick={() => handleSearchHf(rec.hfSearchQuery)}
                      className="py-1 px-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                      title="Search Hugging Face GGUF"
                    >
                      HF
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Hugging Face Direct Search */}
          <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800 space-y-2">
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <input
                type="text"
                value={hfQuery}
                onChange={(e) => setHfQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearchHf()}
                placeholder="Search Hugging Face GGUF / Safetensors (e.g. Qwen2.5-14B GGUF)"
                className="flex-1 bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={() => handleSearchHf()}
                disabled={isSearchingHf}
                className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 text-amber-200 font-semibold cursor-pointer"
              >
                {isSearchingHf ? 'Searching...' : 'Search HF'}
              </button>
            </div>
            {hfHits.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
                {hfHits.map((hit) => (
                  <a
                    key={hit.id}
                    href={hit.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 hover:border-indigo-500/40 text-slate-200 transition"
                  >
                    <span className="truncate font-mono text-[11px]">{hit.id}</span>
                    <span className="flex items-center gap-1 text-[10px] text-slate-400 shrink-0 ml-2">
                      {(hit.downloads / 1000).toFixed(1)}k
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleSaveSymphonyToVault}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Save Symphony Profile to AI Drive Vault</span>
            </button>
            {onLaunchPrompt && (
              <button
                onClick={() =>
                  onLaunchPrompt(
                    `My hardware scan shows: ${scan.tierLabel} (${scan.gpus[0]?.name || 'CPU'}, ${scan.totalRamGb}GB RAM, Ollama ${scan.ollamaRunning ? 'running' : 'not running'}). My primary purpose is "${purpose}". Walk me through setting up my Private GPU Vault & Symphony of AI models for speed and context length, and suggest my next 3 steps.`,
                    'Private GPU & Symphony of AI Setup'
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold flex items-center gap-1.5 cursor-pointer transition"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span>Interactive AI Walkthrough</span>
              </button>
            )}
          </div>
        </div>
      )}

      {statusNote && (
        <div className="px-2.5 py-1.5 rounded bg-indigo-500/10 border border-indigo-500/30 text-indigo-200 text-[11px] flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 shrink-0 text-indigo-400" />
          <span>{statusNote}</span>
        </div>
      )}
    </div>
  );
};

