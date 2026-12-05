/**
 * SubagentManager.ts
 * ============================================================================
 * Universal Antigravity-Style Dynamic Subagent Runtime for SutraFlow AI
 *
 * Enables any primary agent to:
 * - Dynamically spawn isolated specialist subagents (`spawnSubagent`)
 * - Fan out multiple subagents in parallel (`spawnParallelSubagents`)
 * - Assign a distinct provider & model per subagent (`local` RTX 4090/GPU,
 *   `nvidia`, `gemini`, `groq`, `claude`, or `auto` 3-tier layering)
 * - Scope subagent tools (e.g., `readOnly` research workers, Domain Packs)
 * - Broadcast live subagent lifecycle events to the UI
 * ============================================================================
 */

import { getToolsForPack, ToolDefinition } from '../mcp/McpToolRegistry';
import { hardwareLayerDetector } from './HardwareLayerDetector';

export type SubagentProvider = 'auto' | 'local' | 'nvidia' | 'gemini' | 'groq' | 'claude';
export type SubagentStatus = 'running' | 'completed' | 'failed' | 'cancelled';

export interface SubagentRequest {
  role: string;
  prompt: string;
  provider?: SubagentProvider;
  model?: string;
  domainPack?: string;
  readOnly?: boolean;
  maxTurns?: number;
  temperature?: number;
  parentDepth?: number;
}

export interface SubagentRun {
  id: string;
  role: string;
  prompt: string;
  provider: SubagentProvider;
  model: string;
  domainPack: string;
  readOnly: boolean;
  depth: number;
  status: SubagentStatus;
  startedAt: number;
  finishedAt?: number;
  elapsedMs?: number;
  result?: string;
  error?: string;
}

const MAX_SUBAGENT_DEPTH = 2;
const MAX_STORED_RUNS = 50;

const READ_ONLY_TOOL_NAMES = new Set([
  'view_file',
  'list_dir',
  'grep_search',
  'search_web',
  'read_url_content',
  'extract_web_page',
  'read_graph',
  'search_nodes',
  'lookup_california_labor_code',
  'crosswalk_8ccr_rule',
  'lookup_med_legal_case',
  'read_master_division_chapter',
  'search_local_case_law',
  'search_courtlistener',
  'query_med_legal_cortex',
  'depo_phone_transcript_analyze',
  'calculate_omfs_med_legal',
  'lookup_icd10_code',
  'calculate_lien_penalties_and_interest',
  'calculate_entity_tax_optimization',
  'calculate_ccp_deadlines',
  'calculate_pqme_timeline',
  'calculate_howell_damages',
  'verify_pleading_citations',
  'search_ceb_civil_practice',
  'list_subagents'
]);

const SUBAGENT_SPAWN_TOOLS = new Set([
  'spawn_subagent',
  'spawn_parallel_subagents'
]);

function normalizeProvider(raw?: string): SubagentProvider {
  const val = (raw || 'auto').toLowerCase().trim();
  if (val === 'local' || val === 'private' || val === 'ollama' || val === 'gpu' || val === '4090') return 'local';
  if (val === 'nvidia' || val === 'nebius' || val === 'nim') return 'nvidia';
  if (val === 'gemini' || val === 'google') return 'gemini';
  if (val === 'groq') return 'groq';
  if (val === 'claude' || val === 'anthropic') return 'claude';
  return 'auto';
}

function buildSubagentTools(
  domainPack: string,
  objective: string,
  readOnly: boolean,
  depth: number
): ToolDefinition[] {
  let tools = getToolsForPack(domainPack, objective);

  if (readOnly) {
    tools = tools.filter(t => READ_ONLY_TOOL_NAMES.has(t.function.name));
  }

  // Prevent unbounded recursive subagent spawning beyond MAX_SUBAGENT_DEPTH
  if (depth >= MAX_SUBAGENT_DEPTH) {
    tools = tools.filter(t => !SUBAGENT_SPAWN_TOOLS.has(t.function.name));
  }

  return tools;
}

class SubagentManager {
  private static instance: SubagentManager;
  private runs: Map<string, SubagentRun> = new Map();
  private controllers: Map<string, AbortController> = new Map();

  public static getInstance(): SubagentManager {
    if (!SubagentManager.instance) {
      SubagentManager.instance = new SubagentManager();
    }
    return SubagentManager.instance;
  }

  private emitUpdate(run: SubagentRun) {
    if (typeof window === 'undefined') return;
    try {
      window.dispatchEvent(
        new CustomEvent('sutraflow:subagent-update', {
          detail: {
            run,
            activeCount: this.listSubagents('running').length,
            runs: this.listSubagents()
          }
        })
      );
    } catch {
      // ignore non-DOM environment errors
    }
  }

  private pruneOldRuns() {
    if (this.runs.size <= MAX_STORED_RUNS) return;
    const sorted = Array.from(this.runs.values()).sort((a, b) => a.startedAt - b.startedAt);
    const toDelete = sorted.slice(0, this.runs.size - MAX_STORED_RUNS);
    for (const r of toDelete) {
      if (r.status !== 'running') {
        this.runs.delete(r.id);
      }
    }
  }

  /**
   * Resolves friendly tier aliases ('fast' | 'reasoning') or explicit model names
   * cleanly per provider, preserving local RTX 4090 / GPU auto-detection.
   */
  private async resolveModelForProvider(
    provider: SubagentProvider,
    requestedModel?: string
  ): Promise<string> {
    const trimmed = requestedModel?.trim();
    if (trimmed && trimmed !== 'fast' && trimmed !== 'reasoning' && trimmed !== 'auto') {
      return trimmed;
    }

    const tier: 'fast' | 'reasoning' = trimmed === 'fast' ? 'fast' : 'reasoning';

    if (provider === 'local') {
      const hw = await hardwareLayerDetector.detect();
      return hardwareLayerDetector.selectBestLocalModel(hw.installedModels, tier);
    }
    if (provider === 'gemini') {
      return tier === 'fast' ? 'gemini-2.5-flash' : 'gemini-2.5-pro';
    }
    if (provider === 'groq') {
      return tier === 'fast' ? 'llama-3.1-8b-instant' : 'llama-3.3-70b-versatile';
    }
    if (provider === 'claude') {
      return tier === 'fast' ? 'claude-3-5-haiku-latest' : 'claude-3-5-sonnet-latest';
    }
    if (provider === 'nvidia') {
      return tier === 'fast'
        ? 'nvidia/llama-3.3-nemotron-super-49b-v1'
        : 'nvidia/nemotron-3-super-120b-a12b';
    }
    // 'auto' lets SovereignAgentOrchestrator apply its 3-tier GPU/cloud layering
    return '';
  }

  /**
   * Spawn a single isolated subagent with its own context, role, tool scope, and provider/model.
   */
  public async spawnSubagent(req: SubagentRequest): Promise<SubagentRun> {
    const depth = (req.parentDepth ?? 0) + 1;
    const provider = normalizeProvider(req.provider);
    const domainPack = req.domainPack || 'auto';
    const readOnly = Boolean(req.readOnly);
    const maxTurns = Math.min(Math.max(req.maxTurns ?? 12, 2), 25);

    const resolvedModel = await this.resolveModelForProvider(provider, req.model);
    const id = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const run: SubagentRun = {
      id,
      role: req.role || 'Specialist Worker',
      prompt: req.prompt,
      provider,
      model: resolvedModel || 'auto-layered',
      domainPack,
      readOnly,
      depth,
      status: 'running',
      startedAt: Date.now()
    };

    const controller = new AbortController();
    this.runs.set(id, run);
    this.controllers.set(id, controller);
    this.pruneOldRuns();
    this.emitUpdate(run);

    if (depth > MAX_SUBAGENT_DEPTH) {
      run.status = 'failed';
      run.finishedAt = Date.now();
      run.elapsedMs = run.finishedAt - run.startedAt;
      run.error = `Subagent recursion depth limit (${MAX_SUBAGENT_DEPTH}) exceeded.`;
      this.controllers.delete(id);
      this.emitUpdate(run);
      return run;
    }

    try {
      // Dynamic import avoids circular dependency with SovereignAgentOrchestrator
      const { SovereignAgentOrchestrator } = await import('./SovereignAgentOrchestrator');
      const worker = new SovereignAgentOrchestrator();

      const scopedTools = buildSubagentTools(domainPack, req.prompt, readOnly, depth);
      const roleDirective = [
        `SUBAGENT ROLE: ${run.role} (ID: ${id}, Depth: ${depth})`,
        readOnly
          ? 'MODE: READ-ONLY RESEARCH & AUDIT. Do not modify or delete files. Inspect, verify, and return structured findings.'
          : 'MODE: AUTONOMOUS SPECIALIST EXECUTION. Complete only your assigned slice cleanly and return a concise, verified report for the parent orchestrator.',
        'OUTPUT CONTRACT: Return concrete facts, file paths, calculations, or structured findings directly. Do not ask clarifying questions to an end user.'
      ].join('\n');

      const resultText = await worker.executeMission(req.prompt, {
        provider,
        model: resolvedModel || undefined,
        maxTurns,
        temperature: req.temperature ?? 0.15,
        tools: scopedTools,
        systemPromptAppend: roleDirective,
        role: run.role,
        depth,
        isSubagent: true,
        signal: controller.signal
      });

      run.status = controller.signal.aborted ? 'cancelled' : 'completed';
      run.result = resultText;
      run.finishedAt = Date.now();
      run.elapsedMs = run.finishedAt - run.startedAt;
    } catch (err: any) {
      run.status = controller.signal.aborted ? 'cancelled' : 'failed';
      run.error = err?.message || String(err);
      run.finishedAt = Date.now();
      run.elapsedMs = run.finishedAt - run.startedAt;
    } finally {
      this.controllers.delete(id);
      this.emitUpdate(run);
    }

    return run;
  }

  /**
   * Fan out multiple specialist subagents concurrently, each with its own optional model/provider.
   */
  public async spawnParallelSubagents(
    requests: SubagentRequest[]
  ): Promise<{ runs: SubagentRun[]; summary: string }> {
    if (!Array.isArray(requests) || requests.length === 0) {
      return { runs: [], summary: 'No subagent tasks were provided.' };
    }

    // Cap parallel burst at 6 concurrent workers to protect local GPU VRAM & API rate limits
    const capped = requests.slice(0, 6);
    const settled = await Promise.allSettled(capped.map(req => this.spawnSubagent(req)));

    const runs: SubagentRun[] = settled.map((s, idx) => {
      if (s.status === 'fulfilled') return s.value;
      return {
        id: `sub_err_${Date.now()}_${idx}`,
        role: capped[idx]?.role || `Worker ${idx + 1}`,
        prompt: capped[idx]?.prompt || '',
        provider: normalizeProvider(capped[idx]?.provider),
        model: capped[idx]?.model || 'auto-layered',
        domainPack: capped[idx]?.domainPack || 'auto',
        readOnly: Boolean(capped[idx]?.readOnly),
        depth: (capped[idx]?.parentDepth ?? 0) + 1,
        status: 'failed',
        startedAt: Date.now(),
        finishedAt: Date.now(),
        elapsedMs: 0,
        error: s.reason?.message || String(s.reason)
      };
    });

    const summary = runs
      .map((r, i) => {
        const header = `### [${i + 1}] ${r.role} (${r.status.toUpperCase()} • ${r.provider}/${r.model} • ${r.elapsedMs ?? 0}ms)`;
        const body = r.status === 'completed'
          ? (r.result || '(no output)')
          : `Error: ${r.error || 'Unknown failure'}`;
        return `${header}\n${body}`;
      })
      .join('\n\n---\n\n');

    return { runs, summary };
  }

  public listSubagents(statusFilter?: SubagentStatus): SubagentRun[] {
    const all = Array.from(this.runs.values()).sort((a, b) => b.startedAt - a.startedAt);
    return statusFilter ? all.filter(r => r.status === statusFilter) : all;
  }

  public getSubagent(id: string): SubagentRun | undefined {
    return this.runs.get(id);
  }

  public cancelSubagent(id: string): boolean {
    const ctrl = this.controllers.get(id);
    if (!ctrl) return false;
    ctrl.abort();
    const run = this.runs.get(id);
    if (run && run.status === 'running') {
      run.status = 'cancelled';
      run.finishedAt = Date.now();
      run.elapsedMs = run.finishedAt - run.startedAt;
      this.emitUpdate(run);
    }
    return true;
  }
}

export const subagentManager = SubagentManager.getInstance();
export { SubagentManager };
