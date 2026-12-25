import React, { useState, useEffect } from 'react';
import {
    ChevronDown,
    ChevronRight,
    Loader2,
    AlertTriangle,
    Terminal,
    CheckCircle2,
    Sparkles,
    Clock,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { LiveTaskChecklistCard, type LiveTaskStep } from '../ui/LiveTaskChecklistCard';

export interface TraceStep {
    id: string;
    turn: number;
    kind: 'thought' | 'tool_call' | 'tool_result' | 'final' | 'error';
    text?: string;
    toolName?: string;
    toolArgs?: any;
    toolOutput?: string;
    at: number;
}

interface Props {
    steps: TraceStep[];
    status: 'running' | 'complete' | 'error';
    agentName?: string;
}

type Item =
    | { type: 'thought'; id: string; text: string; secs: number | null }
    | { type: 'tool'; id: string; name: string; args: any; output?: string; done: boolean }
    | { type: 'error'; id: string; text: string };

const fmt = (v: any) => {
    try { return typeof v === 'string' ? v : JSON.stringify(v, null, 2); } catch { return String(v); }
};

const base = (p?: string) => (p || '').split(/[\\/]/).filter(Boolean).pop() || p || '';

const describe = (name: string, a: any = {}): { verb: string; target: string } => {
    const path = a.AbsolutePath || a.TargetFile || a.DirectoryPath || a.SearchPath || a.path;
    switch (name) {
        case 'view_file': return { verb: 'Analyzed', target: base(path) };
        case 'list_dir': return { verb: 'Explored', target: base(path) || 'folder' };
        case 'grep_search': return { verb: 'Searched', target: `"${a.Query || a.query || ''}"${path ? ` in ${base(path)}` : ''}` };
        case 'write_to_file': return { verb: 'Created document', target: base(path) };
        case 'replace_file_content':
        case 'multi_replace_file_content': return { verb: 'Updated document', target: base(path) };
        case 'run_command': {
            const cmd = a.command || a.CommandLine || '';
            if (/python/i.test(cmd)) {
                if (/pdrs|rating|impairment/i.test(cmd)) return { verb: 'Calculated PDRS rating', target: '' };
                if (/4622|interest|penalty|5814/i.test(cmd)) return { verb: 'Calculated statutory interest & penalties', target: '' };
                const scriptName = cmd.split(/\s+/).find((w: string) => w.endsWith('.py')) || '';
                return { verb: 'Executed data extraction', target: base(scriptName) };
            }
            return { verb: 'Processed background task', target: '' };
        }
        case 'search_web': return { verb: 'Searched live web', target: `"${a.query || ''}"` };
        case 'read_url_content': return { verb: 'Read web page', target: a.Url || a.url || '' };
        case 'extract_web_page': return { verb: 'Extracted clean content', target: Array.isArray(a.urls) ? base(a.urls[0]) : base(a.urls || a.url || '') };
        case 'search_courtlistener': return { verb: 'Verified CourtListener case law', target: `"${a.query || ''}"` };
        case 'lookup_california_labor_code': return { verb: 'Verified Labor Code', target: `§ ${a.section || a.query || ''}` };
        case 'crosswalk_8ccr_rule': return { verb: 'Crosswalked 8 CCR', target: `Rule ${a.rule || a.query || ''}` };
        case 'lookup_med_legal_case': return { verb: 'Verified med-legal precedent', target: String(a.query || a.case_name || '') };
        case 'query_med_legal_cortex': return { verb: 'Queried legal cortex', target: String(a.query || '') };
        case 'read_graph': return { verb: 'Retrieved persistent memory', target: a.query || 'Knowledge Graph' };
        case 'search_nodes':
        case 'open_nodes': return { verb: 'Searched memory graph', target: `"${a.query || 'nodes'}"` };
        case 'create_entities': return { verb: 'Saved memory entities', target: `${Array.isArray(a.entities) ? a.entities.length : ''} records` };
        case 'create_relations': return { verb: 'Linked memory relations', target: `${Array.isArray(a.relations) ? a.relations.length : ''} links` };
        case 'add_observations': return { verb: 'Recorded observations', target: `${Array.isArray(a.observations) ? a.observations.length : ''} notes` };
        case 'get_workspace_tree': return { verb: 'Mapped workspace tree', target: base(a.root) || 'AI_GENERATED_DOCS' };
        case 'create_custom_tool': return { verb: 'Created custom tool', target: String(a.name || '') };
        case 'list_custom_tools': return { verb: 'Listed custom & MCP tools', target: '' };
        case 'call_mcp_tool': return { verb: 'Called MCP tool', target: String(a.tool_name || a.tool || '') };
        case 'generate_image': return { verb: 'Generated image', target: String(a.file_name || '') };
        case 'analyze_image': return { verb: 'Analyzed visual file', target: base(a.path) };
        case 'invoke_subagent': return { verb: 'Delegated subagent', target: String(a.role || '') };
        case 'update_task_steps': return { verb: 'Updated task checklist', target: `${Array.isArray(a.steps) ? a.steps.length : 0} steps` };
        case 'verify_ledger_math': return { verb: 'Verified ledger math', target: `${Array.isArray(a.items) ? a.items.length : 0} rows` };
        case 'create_quick_routine': return { verb: 'Built autonomous routine', target: String(a.title || '') };
        case 'list_quick_routines': return { verb: 'Checked autonomous routines', target: '' };
        case 'heal_memory_graph': return { verb: 'Self-healed memory graph', target: '' };
        default: return { verb: 'Completed', target: name };
    }
};

const Chevron: React.FC<{ open: boolean }> = ({ open }) =>
    open ? <ChevronDown className="h-3.5 w-3.5 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0" />;

export const ExecutionTraceCard: React.FC<Props> = ({ steps, status }) => {
    const [open, setOpen] = useState<Record<string, boolean>>({});
    // Calm Antigravity-style default: single quiet status line; click to expand full tool trace
    const [collapsedCard, setCollapsedCard] = useState(true);
    const [elapsedSec, setElapsedSec] = useState(0);
    const [devMode, setDevMode] = useState<boolean>(() => {
        try { return localStorage.getItem('genieflow_dev_mode') === 'true'; } catch { return false; }
    });

    const startAt = steps[0]?.at ?? Date.now();

    useEffect(() => {
        if (status !== 'running') {
            const lastAt = steps[steps.length - 1]?.at ?? startAt;
            if (lastAt >= startAt) {
                setElapsedSec(Math.max(0.1, Number(((lastAt - startAt) / 1000).toFixed(1))));
            }
            return;
        }
        const tick = () => {
            setElapsedSec(Math.max(0.1, Number(((Date.now() - startAt) / 1000).toFixed(1))));
        };
        tick();
        const timer = setInterval(tick, 200);
        return () => clearInterval(timer);
    }, [status, startAt, steps.length]);

    const toggle = (id: string, dflt = false) => setOpen(o => ({ ...o, [id]: !(o[id] ?? dflt) }));
    const toggleDevMode = () => {
        const next = !devMode;
        setDevMode(next);
        try { localStorage.setItem('genieflow_dev_mode', String(next)); } catch {}
    };

    const items: Item[] = [];
    let prevAt = steps[0]?.at ?? 0;
    for (const s of steps) {
        if (s.kind === 'thought') {
            const secs = prevAt && s.at > prevAt ? Math.max(1, Math.round((s.at - prevAt) / 1000)) : null;
            items.push({ type: 'thought', id: s.id, text: s.text || '', secs });
        } else if (s.kind === 'tool_call') {
            items.push({ type: 'tool', id: s.id, name: s.toolName || 'tool', args: s.toolArgs, done: false });
        } else if (s.kind === 'tool_result') {
            for (let i = items.length - 1; i >= 0; i--) {
                const it = items[i];
                if (it.type === 'tool' && !it.done && it.name === s.toolName) {
                    it.output = s.toolOutput; it.done = true; break;
                }
            }
        } else if (s.kind === 'error') {
            items.push({ type: 'error', id: s.id, text: s.text || 'Error' });
        }
        prevAt = s.at;
    }

    const toolCount = items.filter(i => i.type === 'tool' && i.name !== 'update_task_steps').length;

    // Resolve actual active engine label instead of hardcoding RTX 4090
    const activeEngineLabel = (() => {
        try {
            const p = (localStorage.getItem('genieflow_ai_provider') || localStorage.getItem('ai_provider') || 'gemini').toLowerCase();
            if (p === 'gemini' || p === 'google') return `Gemini (${localStorage.getItem('genieflow_gemini_model') || 'gemini-3-flash-preview'})`;
            if (p === 'claude' || p === 'anthropic') return `Claude (${localStorage.getItem('genieflow_claude_model') || 'claude-sonnet-4'})`;
            if (p === 'nvidia') return 'NVIDIA Cloud NIM';
            if (p === 'private' || p === 'local' || p === 'ollama') return `Local RTX 4090 (${localStorage.getItem('genieflow_local_model') || 'qwen4-fable:35b-a3b'})`;
            return p.toUpperCase();
        } catch {
            return 'Agent Engine';
        }
    })();

    // Quiet single-line status summary (Antigravity-style)
    const activeActionSummary = (() => {
        for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i];
            if (it.type === 'tool' && it.name !== 'update_task_steps') {
                const { verb, target } = describe(it.name, it.args);
                return target ? `${verb} ${target}` : verb;
            }
        }
        return status === 'running' ? `Working on ${activeEngineLabel}` : 'Completed';
    })();

    // Extract explicit checklist from update_task_steps, or derive clean step list from tool actions
    const liveChecklistSteps: LiveTaskStep[] = (() => {
        for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i];
            if (it.type === 'tool' && it.name === 'update_task_steps' && Array.isArray(it.args?.steps)) {
                return it.args.steps
                    .filter((s: any) => s && typeof s.title === 'string')
                    .map((s: any) => ({
                        title: String(s.title),
                        status: status === 'complete' && s.status === 'in_progress' ? 'done' : (s.status || 'pending')
                    }));
            }
        }
        const toolItems = items.filter((i): i is Extract<Item, { type: 'tool' }> => i.type === 'tool' && i.name !== 'update_task_steps');
        if (toolItems.length === 0) return [];
        const seen = new Set<string>();
        const derived: LiveTaskStep[] = [];
        for (const t of toolItems) {
            const { verb, target } = describe(t.name, t.args);
            const label = target ? `${verb} ${target}` : verb;
            if (seen.has(label)) continue;
            seen.add(label);
            derived.push({
                title: label,
                status: t.done || status === 'complete' ? 'done' : 'in_progress'
            });
        }
        return derived.slice(-8);
    })();

    return (
        <div className="w-full space-y-2.5">
        {liveChecklistSteps.length > 0 && (
            <LiveTaskChecklistCard steps={liveChecklistSteps} />
        )}
        <div
            className={cn(
                'sutra-sculpted-card w-full rounded-[18px] border transition-all duration-300',
                status === 'running'
                    ? 'bg-gradient-to-b from-[#EDF3FA] via-[#F7FAFE] to-white dark:from-[#121D33] dark:via-[#0F1729] dark:to-[#0C1220] border-blue-300/80 dark:border-blue-500/35'
                    : status === 'error'
                        ? 'bg-gradient-to-b from-rose-50/90 to-white dark:from-[#26141A] dark:to-[#160E12] border-rose-300/70 dark:border-rose-500/30'
                        : 'bg-gradient-to-b from-[#F5F7FA] to-white dark:from-[#131826] dark:to-[#0E131F] border-slate-200/90 dark:border-white/[0.08]'
            )}
        >
            {/* Sweeping Cobalt-to-Cyan Top Light Beam While Running */}
            {status === 'running' && (
                <div aria-hidden="true" className="sutra-shimmer-beam pointer-events-none" />
            )}

            {/* Header Bar */}
            <div className="relative z-10 px-4 py-2.5 flex items-center justify-between gap-2 border-b border-slate-200/70 dark:border-white/[0.06]">
                <button
                    type="button"
                    onClick={() => setCollapsedCard(c => !c)}
                    className="flex items-center gap-2.5 min-w-0 text-left"
                >
                    {status === 'running' ? (
                        <div className="flex items-end gap-[2px] h-3.5 px-1">
                            <span className="sutra-eq-bar w-[2.5px] h-3 rounded-full bg-blue-500" style={{ animationDelay: '0ms' }} />
                            <span className="sutra-eq-bar w-[2.5px] h-3.5 rounded-full bg-sky-400" style={{ animationDelay: '180ms' }} />
                            <span className="sutra-eq-bar w-[2.5px] h-2.5 rounded-full bg-indigo-500" style={{ animationDelay: '340ms' }} />
                        </div>
                    ) : status === 'error' ? (
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                    ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                    )}

                    <span
                        className={cn(
                            'text-xs font-medium tracking-tight truncate',
                            status === 'running'
                                ? 'text-slate-600 dark:text-slate-300'
                                : 'text-slate-500 dark:text-slate-400'
                        )}
                    >
                        {status === 'running'
                            ? `${activeActionSummary}…`
                            : status === 'error'
                                ? 'Execution paused with error'
                                : `${toolCount > 0 ? `${activeActionSummary} · ${toolCount} ${toolCount === 1 ? 'step' : 'steps'}` : 'Completed'}`}
                    </span>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                    {items.some(i => i.type === 'tool' && i.name === 'run_command') && (
                        <button
                            onClick={toggleDevMode}
                            title="Toggle Raw Developer Shell"
                            className={cn(
                                'flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-md transition-colors',
                                devMode
                                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                            )}
                        >
                            <Terminal className="h-2.5 w-2.5" />
                            <span>{devMode ? 'Dev: ON' : 'Dev'}</span>
                        </button>
                    )}

                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/[0.05] border border-slate-200/70 dark:border-white/[0.08] text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                        <Clock className="h-2.5 w-2.5" />
                        {elapsedSec.toFixed(1)}s
                    </span>

                    <button
                        type="button"
                        onClick={() => setCollapsedCard(c => !c)}
                        className="p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                        <Chevron open={!collapsedCard} />
                    </button>
                </div>
            </div>

            {/* Trace Body */}
            {!collapsedCard && (
                <div className="relative z-10 px-4 py-3 text-[12.5px] leading-relaxed text-slate-700 dark:text-slate-300 space-y-2.5">
                    {items.map(it => {
                        if (it.type === 'thought') {
                            const defaultOpen = status === 'running';
                            const isOpen = open[it.id] ?? defaultOpen;
                            return (
                                <div key={it.id} className="animate-in fade-in slide-in-from-bottom-1 duration-200">
                                    <button
                                        onClick={() => toggle(it.id, defaultOpen)}
                                        className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                                    >
                                        <Chevron open={isOpen} />
                                        <Sparkles className="h-3 w-3 text-blue-500" />
                                        <span>Thought{it.secs ? ` (${it.secs}s)` : ''}</span>
                                    </button>
                                    {isOpen && (
                                        <p className="mt-1.5 ml-5 text-xs text-slate-600 dark:text-slate-300/90 whitespace-pre-wrap leading-relaxed border-l-2 border-blue-500/20 pl-3">
                                            {it.text}
                                        </p>
                                    )}
                                </div>
                            );
                        }
                        if (it.type === 'error') {
                            return (
                                <div key={it.id} className="flex items-start gap-2 text-rose-600 dark:text-rose-400 text-xs bg-rose-500/10 border border-rose-500/20 rounded-xl p-2.5">
                                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                                    <span className="whitespace-pre-wrap">{it.text}</span>
                                </div>
                            );
                        }
                        const { verb, target } = describe(it.name, it.args);
                        const isCmd = it.name === 'run_command';

                        if (isCmd && devMode) {
                            const cmd = it.args?.command || it.args?.CommandLine || fmt(it.args);
                            return (
                                <div key={it.id} className="rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden animate-in fade-in duration-200">
                                    <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-white/[0.04] text-[11px] text-slate-500">
                                        <Terminal className="h-3.5 w-3.5" />
                                        <span>{it.done ? 'Ran command' : 'Running command'}</span>
                                        {!it.done && <Loader2 className="h-3 w-3 animate-spin" />}
                                    </div>
                                    <pre className="px-3 py-2 bg-slate-950 text-emerald-300 font-mono text-[11px] whitespace-pre-wrap">$ {cmd}</pre>
                                    {it.output && (
                                        <pre className="px-3 py-2 bg-slate-950 text-slate-300 font-mono text-[11px] whitespace-pre-wrap max-h-72 overflow-auto border-t border-white/5">
                                            {it.output.slice(0, 8000)}
                                        </pre>
                                    )}
                                </div>
                            );
                        }

                        const isOpen = open[it.id] ?? false;
                        return (
                            <div key={it.id} className="animate-in fade-in slide-in-from-bottom-1 duration-200">
                                <button
                                    onClick={() => toggle(it.id)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/80 dark:bg-white/[0.04] border border-slate-200/75 dark:border-white/[0.07] hover:border-blue-400/60 text-xs transition-all max-w-full shadow-sm"
                                >
                                    <Chevron open={isOpen} />
                                    {it.done ? (
                                        <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                                    ) : (
                                        <Loader2 className="h-3 w-3 text-blue-500 animate-spin shrink-0" />
                                    )}
                                    <span className="font-semibold text-slate-600 dark:text-slate-300">{verb}</span>
                                    {target && (
                                        <span className="font-mono text-[11px] truncate text-blue-700 dark:text-blue-300">
                                            {target}
                                        </span>
                                    )}
                                </button>
                                {isOpen && (
                                    <div className="ml-4 mt-1.5 space-y-1.5">
                                        <pre className="text-[10px] font-mono text-slate-500 whitespace-pre-wrap bg-slate-50 dark:bg-black/30 p-2 rounded-lg border border-slate-200/60 dark:border-white/[0.06]">{fmt(it.args)}</pre>
                                        {it.output && (
                                            <pre className="text-[10px] font-mono text-slate-600 dark:text-slate-400 whitespace-pre-wrap max-h-64 overflow-auto border-l-2 border-blue-500/30 pl-2.5">
                                                {it.output.slice(0, 6000)}
                                            </pre>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
        </div>
    );
};
