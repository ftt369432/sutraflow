import React from 'react';
import { Cpu, Zap, Brain, Sparkles, Key, Check, HardDrive, Music, Download, Plus, Loader2 } from 'lucide-react';
import { type AIProvider } from '../../../services/ai/aiServiceFactory';
import { type NvidiaModelInfo } from '../../../services/ai/NvidiaBuildService';
import { cn } from '../../../lib/utils';
import {
  NVIDIA_FEATURED_MODELS,
  GEMINI_MODELS,
  CLAUDE_MODELS,
  SOVEREIGN_LOCAL_MODELS,
  AMD_CURATED_MODELS,
  type LocalModel,
  type ThinkingLevel,
} from './modelCatalog';

import type { BridgeHealth } from '../../../services/acp/AgyAcpClient';

export type SelectorTab = 'sovereign' | 'nvidia' | 'gemini' | 'claude' | 'amd';

interface KeyEditorProps {
  placeholder: string;
  keyInput: string;
  setKeyInput: (v: string) => void;
  onSave: () => void;
  accentClass?: string;
}

const InlineKeyEditor: React.FC<KeyEditorProps> = ({
  placeholder,
  keyInput,
  setKeyInput,
  onSave,
  accentClass = 'bg-primary text-primary-foreground hover:bg-primary/90',
}) => (
  <div className="flex gap-1.5 px-1 py-1.5 bg-muted/40 rounded-lg border border-border/50">
    <input
      type="password"
      placeholder={placeholder}
      value={keyInput}
      onChange={(e) => setKeyInput(e.target.value)}
      className="flex-1 px-2 py-1 text-xs rounded border border-border bg-background"
    />
    <button
      type="button"
      onClick={onSave}
      className={cn('px-2.5 py-1 text-xs font-medium rounded cursor-pointer', accentClass)}
    >
      Save
    </button>
  </div>
);

interface SovereignTabProps {
  currentProvider: AIProvider;
  activeLocalModel: string;
  localModels: LocalModel[];
  thinkingLevel: ThinkingLevel;
  onChangeThinkingLevel: (level: ThinkingLevel) => void;
  showPullInput: boolean;
  setShowPullInput: (v: boolean) => void;
  pullModelName: string;
  setPullModelName: (v: string) => void;
  isPulling: boolean;
  onSelectProvider: (provider: AIProvider, localModelName?: string) => void;
  onPullModel: (name: string) => void;
}

export const SovereignTabPanel: React.FC<SovereignTabProps> = ({
  currentProvider,
  activeLocalModel,
  localModels,
  thinkingLevel,
  onChangeThinkingLevel,
  showPullInput,
  setShowPullInput,
  pullModelName,
  setPullModelName,
  isPulling,
  onSelectProvider,
  onPullModel,
}) => {
  const curatedIds = new Set([...SOVEREIGN_LOCAL_MODELS.map((m) => m.id), 'llama3.2:latest']);
  const extraLocal = localModels.filter((m) => !curatedIds.has(m.name));

  return (
    <div className="space-y-2.5">
      {/* Symphony Auto-Pilot Swarm */}
      <button
        type="button"
        onClick={() => onSelectProvider('hybrid')}
        className={cn(
          'w-full text-left p-2.5 rounded-xl text-xs transition-all border',
          currentProvider === 'hybrid'
            ? 'bg-purple-500/10 border-purple-500/40 text-foreground ring-1 ring-purple-500/30'
            : 'hover:bg-muted/60 border-border/40 text-muted-foreground hover:text-foreground'
        )}
      >
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2 font-semibold">
            <Music className="w-4 h-4 text-purple-500 shrink-0" />
            <span className="text-foreground">Symphony (Auto-Pilot Swarm)</span>
          </div>
          {currentProvider === 'hybrid' && <Check className="w-4 h-4 text-purple-500 shrink-0" />}
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed pl-6">
          Auto-orchestrates Sovereign Deep Reasoning Core (local), 27B/32B pleadings, Nebius 550B Ultra, and Tavily live California case law.
        </p>
      </button>

      {/* Sovereign Deep Reasoning Core */}
      <div className="space-y-1 pt-1 border-t border-border/30">
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <span>Sovereign Deep Reasoning Core</span>
            <span className="px-1 py-0.2 rounded text-[8px] font-bold bg-blue-500/10 text-blue-500 uppercase">Air-Gapped</span>
          </span>
          <button
            type="button"
            onClick={() => setShowPullInput(!showPullInput)}
            className="text-[10px] text-primary hover:underline flex items-center gap-0.5 cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Pull Model
          </button>
        </div>

        <div className="max-h-56 overflow-y-auto space-y-1 pr-0.5">
          {SOVEREIGN_LOCAL_MODELS.map((m) => {
            const isSelected =
              currentProvider === 'private' &&
              (activeLocalModel === m.id || (m.id === 'llama3.2:3b' && activeLocalModel === 'llama3.2:latest'));
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectProvider('private', m.id)}
                className={cn(
                  'w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors border',
                  isSelected
                    ? 'bg-primary/10 text-primary font-medium border-primary/30'
                    : 'hover:bg-muted/60 border-transparent text-muted-foreground hover:text-foreground'
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <HardDrive className={cn('w-3.5 h-3.5 shrink-0', m.accent || 'text-emerald-500')} />
                  <div className="text-left min-w-0 truncate">
                    <div className="font-semibold text-foreground truncate flex items-center gap-1.5">
                      <span>{m.label}</span>
                      {m.badge && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-muted text-muted-foreground font-mono">
                          {m.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-muted-foreground truncate">{m.note}</div>
                  </div>
                </div>
                {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
              </button>
            );
          })}

          {extraLocal.map((m) => (
            <button
              key={m.name}
              type="button"
              onClick={() => onSelectProvider('private', m.name)}
              className={cn(
                'w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors border',
                currentProvider === 'private' && activeLocalModel === m.name
                  ? 'bg-primary/10 text-primary font-medium border-primary/30'
                  : 'hover:bg-muted/60 border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              <div className="flex items-center gap-2 truncate">
                <HardDrive className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="truncate">{m.name}</span>
              </div>
              {currentProvider === 'private' && activeLocalModel === m.name && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
            </button>
          ))}
        </div>

        {showPullInput && (
          <div className="mt-1.5 p-2 bg-muted/30 border border-border/40 rounded-lg space-y-1.5">
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="e.g. qwen2.5:32b, deepseek-r1:32b"
                value={pullModelName}
                onChange={(e) => setPullModelName(e.target.value)}
                className="flex-1 px-2 py-1 text-xs rounded border border-border bg-background"
                disabled={isPulling}
              />
              <button
                type="button"
                onClick={() => onPullModel(pullModelName)}
                disabled={isPulling || !pullModelName.trim()}
                className="px-2.5 py-1 text-xs bg-primary text-primary-foreground rounded hover:bg-primary/90 flex items-center gap-1 disabled:opacity-50 cursor-pointer"
              >
                {isPulling ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
                Pull
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Qwen Thinking Level Control */}
      <div className="pt-2 border-t border-border/30 space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Brain className="w-3 h-3 text-emerald-500" />
            <span>Thinking Level (Qwen)</span>
          </span>
          <span className="text-[10px] font-mono text-muted-foreground uppercase">{thinkingLevel}</span>
        </div>
        <div className="grid grid-cols-4 gap-1 p-1 bg-muted/50 rounded-lg border border-border/40">
          {([
            { id: 'off', label: 'Off', hint: 'Fast' },
            { id: 'low', label: 'Low', hint: 'Quick' },
            { id: 'medium', label: 'Med', hint: 'Balanced' },
            { id: 'high', label: 'High', hint: 'Deep' },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeThinkingLevel(opt.id)}
              title={`Set Qwen local thinking to ${opt.label} (${opt.hint})`}
              className={cn(
                'py-1 px-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex flex-col items-center justify-center leading-tight',
                thinkingLevel === opt.id
                  ? 'bg-background text-emerald-600 dark:text-emerald-400 shadow-sm border border-emerald-500/30'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <span>{opt.label}</span>
              <span className="text-[8px] font-normal opacity-70">{opt.hint}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface NvidiaTabProps {
  currentProvider: AIProvider;
  selectedNvidiaModel: string;
  nvidiaModels: NvidiaModelInfo[];
  hasNvidiaKey: boolean;
  editingKey: boolean;
  setEditingKey: (v: boolean) => void;
  keyInput: string;
  setKeyInput: (v: string) => void;
  onSelectNvidiaModel: (id: string) => void;
  onSaveKey: () => void;
}

export const NvidiaTabPanel: React.FC<NvidiaTabProps> = ({
  currentProvider,
  selectedNvidiaModel,
  nvidiaModels,
  hasNvidiaKey,
  editingKey,
  setEditingKey,
  keyInput,
  setKeyInput,
  onSelectNvidiaModel,
  onSaveKey,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between px-1">
      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
        <Sparkles className="w-3 h-3 text-emerald-500" />
        <span>NVIDIA Build ({nvidiaModels.length} Models)</span>
      </span>
      <button
        type="button"
        onClick={() => setEditingKey(!editingKey)}
        className="text-[10px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-0.5 cursor-pointer font-medium"
      >
        <Key className="w-3 h-3" /> {hasNvidiaKey ? 'Key Active' : 'Set Key'}
      </button>
    </div>

    {editingKey && (
      <InlineKeyEditor
        placeholder="Paste NVIDIA API Key (nvapi-...)"
        keyInput={keyInput}
        setKeyInput={setKeyInput}
        onSave={onSaveKey}
        accentClass="bg-emerald-600 text-white hover:bg-emerald-700"
      />
    )}

    {NVIDIA_FEATURED_MODELS.map((m) => (
      <button
        key={m.id}
        type="button"
        onClick={() => onSelectNvidiaModel(m.id)}
        className={cn(
          'w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors border',
          currentProvider === 'nvidia' && selectedNvidiaModel === m.id
            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium border-emerald-500/30 ring-1 ring-emerald-500/20'
            : 'hover:bg-muted/60 border-transparent text-muted-foreground hover:text-foreground'
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <div className="text-left min-w-0 truncate">
            <div className="font-semibold text-foreground truncate">{m.label}</div>
            <div className="text-[10px] text-muted-foreground truncate">{m.note}</div>
          </div>
        </div>
        {currentProvider === 'nvidia' && selectedNvidiaModel === m.id && <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
      </button>
    ))}

    <div className="pt-1 px-1">
      <span className="text-[9px] text-muted-foreground block mb-1">Full NVIDIA Catalog ({nvidiaModels.length} models):</span>
      <select
        value={selectedNvidiaModel}
        onChange={(e) => onSelectNvidiaModel(e.target.value)}
        className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs text-foreground cursor-pointer focus:outline-none focus:ring-1 focus:ring-emerald-500"
      >
        {nvidiaModels.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label} {m.note ? `• ${m.note}` : ''}
          </option>
        ))}
      </select>
    </div>
  </div>
);

interface GeminiTabProps {
  currentProvider: AIProvider;
  selectedGeminiModel: string;
  hasGeminiKey: boolean;
  editingKey: boolean;
  setEditingKey: (v: boolean) => void;
  keyInput: string;
  setKeyInput: (v: string) => void;
  onSelectGeminiModel: (id: string) => void;
  onSaveKey: () => void;
  agyHealth: BridgeHealth | null;
  probingAgy: boolean;
  onCheckAgyBridge: () => void;
  onSelectAntigravity: () => void;
}

export const GeminiTabPanel: React.FC<GeminiTabProps> = ({
  currentProvider,
  selectedGeminiModel,
  hasGeminiKey,
  editingKey,
  setEditingKey,
  keyInput,
  setKeyInput,
  onSelectGeminiModel,
  onSaveKey,
  agyHealth,
  probingAgy,
  onCheckAgyBridge,
  onSelectAntigravity,
}) => (
  <div className="space-y-1.5">
    {/* Antigravity CLI (Google AI Subscription — Zero API Key) */}
    <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-2 space-y-1.5 mb-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
          <Sparkles className="w-3 h-3" />
          <span>Google AI Subscription (No API Key)</span>
        </span>
        <button
          type="button"
          onClick={onCheckAgyBridge}
          className="text-[10px] text-sky-600 dark:text-sky-400 hover:underline cursor-pointer font-medium"
          title="Re-check SutraFlow Local Bridge (http://127.0.0.1:4789/health)"
        >
          {probingAgy ? 'Checking...' : 'Refresh'}
        </button>
      </div>

      <button
        type="button"
        onClick={onSelectAntigravity}
        className={cn(
          'w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors border',
          currentProvider === 'antigravity'
            ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 font-medium border-sky-500/40 ring-1 ring-sky-500/25'
            : 'hover:bg-sky-500/10 border-transparent text-muted-foreground hover:text-foreground'
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Brain className="w-3.5 h-3.5 text-sky-500 shrink-0" />
          <div className="text-left min-w-0 truncate">
            <div className="font-semibold text-foreground truncate flex items-center gap-1.5">
              <span>Antigravity CLI (agy acp)</span>
              <span
                className={cn(
                  'text-[9px] px-1.5 py-0.5 rounded font-mono',
                  agyHealth?.ok && agyHealth.agyInstalled
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-amber-500/15 text-amber-500'
                )}
              >
                {agyHealth?.ok && agyHealth.agyInstalled
                  ? 'READY'
                  : agyHealth?.ok
                    ? 'NO AGY'
                    : 'BRIDGE OFF'}
              </span>
            </div>
            <div className="text-[10px] text-muted-foreground truncate">
              {agyHealth?.ok && agyHealth.agyInstalled
                ? 'Connected to Local Antigravity (Google AI Pro/Ultra)'
                : agyHealth?.ok
                  ? 'Bridge online — install agy CLI & run agy to sign in'
                  : 'Start local bridge (cd bridge && npm start) or relaunch Desktop'}
            </div>
          </div>
        </div>
        {currentProvider === 'antigravity' && <Check className="w-3.5 h-3.5 text-sky-500 shrink-0" />}
      </button>
    </div>

    <div className="flex items-center justify-between px-1">
      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
        <Brain className="w-3 h-3 text-blue-500" />
        <span>Google Gemini API ({GEMINI_MODELS.length} Models)</span>
      </span>
      <button
        type="button"
        onClick={() => setEditingKey(!editingKey)}
        className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5 cursor-pointer font-medium"
      >
        <Key className="w-3 h-3" /> {hasGeminiKey ? 'Key Active' : 'Set Key'}
      </button>
    </div>

    {editingKey && (
      <InlineKeyEditor
        placeholder="Paste Gemini API Key (AIza...)"
        keyInput={keyInput}
        setKeyInput={setKeyInput}
        onSave={onSaveKey}
        accentClass="bg-blue-600 text-white hover:bg-blue-700"
      />
    )}

    {GEMINI_MODELS.map((m) => (
      <button
        key={m.id}
        type="button"
        onClick={() => onSelectGeminiModel(m.id)}
        className={cn(
          'w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors border',
          currentProvider === 'gemini' && selectedGeminiModel === m.id
            ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium border-blue-500/30 ring-1 ring-blue-500/20'
            : 'hover:bg-muted/60 border-transparent text-muted-foreground hover:text-foreground'
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Brain className="w-3.5 h-3.5 text-blue-500 shrink-0" />
          <div className="text-left min-w-0 truncate">
            <div className="font-semibold text-foreground truncate flex items-center gap-1.5">
              <span>{m.label}</span>
              {m.badge && (
                <span className="text-[9px] px-1 py-0.2 rounded bg-blue-500/10 text-blue-500 font-mono">
                  {m.badge}
                </span>
              )}
            </div>
            <div className="text-[10px] text-muted-foreground truncate">{m.note}</div>
          </div>
        </div>
        {currentProvider === 'gemini' && selectedGeminiModel === m.id && <Check className="w-3.5 h-3.5 text-blue-500 shrink-0" />}
      </button>
    ))}
  </div>
);

interface ClaudeTabProps {
  currentProvider: AIProvider;
  selectedClaudeModel: string;
  hasClaudeKey: boolean;
  editingKey: boolean;
  setEditingKey: (v: boolean) => void;
  keyInput: string;
  setKeyInput: (v: string) => void;
  onSelectClaudeModel: (id: string) => void;
  onSaveKey: () => void;
}

export const ClaudeTabPanel: React.FC<ClaudeTabProps> = ({
  currentProvider,
  selectedClaudeModel,
  hasClaudeKey,
  editingKey,
  setEditingKey,
  keyInput,
  setKeyInput,
  onSelectClaudeModel,
  onSaveKey,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between px-1">
      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
        <Sparkles className="w-3 h-3 text-amber-500" />
        <span>Anthropic Claude ({CLAUDE_MODELS.length} Models)</span>
      </span>
      <button
        type="button"
        onClick={() => setEditingKey(!editingKey)}
        className="text-[10px] text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-0.5 cursor-pointer font-medium"
      >
        <Key className="w-3 h-3" /> {hasClaudeKey ? 'Key Active' : 'Set Key'}
      </button>
    </div>

    {editingKey && (
      <InlineKeyEditor
        placeholder="Paste Anthropic API Key (sk-ant-...)"
        keyInput={keyInput}
        setKeyInput={setKeyInput}
        onSave={onSaveKey}
        accentClass="bg-amber-600 text-white hover:bg-amber-700"
      />
    )}

    {CLAUDE_MODELS.map((m) => (
      <button
        key={m.id}
        type="button"
        onClick={() => onSelectClaudeModel(m.id)}
        className={cn(
          'w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors border',
          (currentProvider === 'claude' || (currentProvider as string) === 'anthropic') && selectedClaudeModel === m.id
            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium border-amber-500/30 ring-1 ring-amber-500/20'
            : 'hover:bg-muted/60 border-transparent text-muted-foreground hover:text-foreground'
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <div className="text-left min-w-0 truncate">
            <div className="font-semibold text-foreground truncate flex items-center gap-1.5">
              <span>{m.label}</span>
              {m.badge && (
                <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/10 text-amber-500 font-mono">
                  {m.badge}
                </span>
              )}
            </div>
            <div className="text-[10px] text-muted-foreground truncate">{m.note}</div>
          </div>
        </div>
        {(currentProvider === 'claude' || (currentProvider as string) === 'anthropic') && selectedClaudeModel === m.id && (
          <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />
        )}
      </button>
    ))}
  </div>
);

interface AmdCloudTabProps {
  currentProvider: AIProvider;
  hasAmdKey: boolean;
  editingAmdKey: boolean;
  setEditingAmdKey: (v: boolean) => void;
  editingGroqKey: boolean;
  setEditingGroqKey: (v: boolean) => void;
  keyInput: string;
  setKeyInput: (v: string) => void;
  onSaveAmdKey: () => void;
  onSaveGroqKey: () => void;
  onSelectProvider: (provider: AIProvider, modelName?: string) => void;
}

export const AmdCloudTabPanel: React.FC<AmdCloudTabProps> = ({
  currentProvider,
  hasAmdKey,
  editingAmdKey,
  setEditingAmdKey,
  editingGroqKey,
  setEditingGroqKey,
  keyInput,
  setKeyInput,
  onSaveAmdKey,
  onSaveGroqKey,
  onSelectProvider,
}) => (
  <div className="space-y-2.5">
    {/* AMD Section */}
    <div className="space-y-1.5">
      <div className="flex items-center justify-between px-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Cpu className="w-3 h-3 text-rose-500" />
          <span>AMD Inference</span>
          <span className={cn('px-1.5 py-0.2 rounded text-[8px] font-bold uppercase', hasAmdKey ? 'bg-emerald-500/10 text-emerald-500' : 'bg-muted text-muted-foreground')}>
            {hasAmdKey ? 'Key Active' : 'No Key'}
          </span>
        </span>
        <button
          type="button"
          onClick={() => setEditingAmdKey(!editingAmdKey)}
          className="text-[10px] text-rose-500 hover:underline flex items-center gap-0.5 cursor-pointer font-medium"
        >
          <Key className="w-3 h-3" /> {hasAmdKey ? 'Update Key' : 'Set Key'}
        </button>
      </div>

      {editingAmdKey && (
        <InlineKeyEditor
          placeholder="Paste AMD API Key (tl-...)"
          keyInput={keyInput}
          setKeyInput={setKeyInput}
          onSave={onSaveAmdKey}
          accentClass="bg-rose-600 text-white hover:bg-rose-700"
        />
      )}

      {AMD_CURATED_MODELS.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => {
            if (!hasAmdKey) {
              setEditingAmdKey(true);
              return;
            }
            onSelectProvider('private', m.id);
          }}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors border border-transparent hover:bg-muted/60 text-muted-foreground hover:text-foreground"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Cpu className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <div className="text-left min-w-0 truncate">
              <div className="font-semibold text-foreground truncate">{m.label}</div>
              <div className="text-[10px] text-muted-foreground truncate">{m.note}</div>
            </div>
          </div>
        </button>
      ))}
    </div>

    {/* Groq Fast Cloud Section */}
    <div className="space-y-1.5 pt-2 border-t border-border/30">
      <div className="flex items-center justify-between px-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Fast Cloud (Groq)</span>
        <button
          type="button"
          onClick={() => setEditingGroqKey(!editingGroqKey)}
          className="text-[10px] text-amber-500 hover:underline flex items-center gap-0.5 cursor-pointer font-medium"
        >
          <Key className="w-3 h-3" /> Key
        </button>
      </div>

      {editingGroqKey && (
        <InlineKeyEditor
          placeholder="Paste Groq API Key (gsk_...)"
          keyInput={keyInput}
          setKeyInput={setKeyInput}
          onSave={onSaveGroqKey}
        />
      )}

      <button
        type="button"
        onClick={() => onSelectProvider('groq')}
        className={cn(
          'w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors border',
          currentProvider === 'groq'
            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium border-amber-500/30'
            : 'hover:bg-muted/60 border-transparent text-muted-foreground hover:text-foreground'
        )}
      >
        <div className="flex items-center gap-2 truncate">
          <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>Groq Llama 3.3 70B (Fast)</span>
        </div>
        {currentProvider === 'groq' && <Check className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
      </button>
    </div>
  </div>
);

