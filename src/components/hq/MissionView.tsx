import React, { useState, useRef, useEffect } from 'react';
import { Bot, Activity, Brain, Copy, Check, Pin, Maximize2, Sparkles, Clock, Play, FileText } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { cn } from '../../lib/utils';
import { Mission, useHQStore } from '../../store/hqStore';
import { HQStrategyStatus } from './HQStrategyStatus';
import { CognitiveActionCell } from './CognitiveActionCell';
import { HQWalkthroughPanel } from './HQWalkthroughPanel';
import { MarkdownMessage } from '../ai/MarkdownMessage';
import { ExecutionTraceCard } from './ExecutionTraceCard';
import { unwrapModelDeliverable } from '../../utils/deliverableUnwrapper';
import { ReceiptChecklistCard, CrossAgentCollaborationCard } from './ReceiptChecklistCard';
import { AgentHQEmptyLaunchpad } from './AgentHQEmptyLaunchpad';
import { TurnTimelineScrubber } from '../ui/TurnTimelineScrubber';

export const MissionView = React.memo(({ mission, onTaskClick, onContinueMission, isSending = false }: {
    mission: Mission,
    onTaskClick: (id: string) => void,
    onContinueMission?: (directive: string) => void,
    isSending?: boolean
}) => {
    const [viewMode] = useState<'chronological' | 'swarm'>('chronological');
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [pinnedId, setPinnedId] = useState<string | null>(null);
    const pinItem = useHQStore(s => s.pinItem);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const handleCopy = (text: string, id: string) => {
        if (!text) return;
        const unwrapped = unwrapModelDeliverable(text);
        const textToCopy = unwrapped.content || text;
        navigator.clipboard.writeText(textToCopy);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const handlePin = (msg: any) => {
        const raw = msg.content ? msg.content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim() : '';
        const unwrapped = unwrapModelDeliverable(raw);
        const contentToSave = unwrapped.content || raw;

        let title = unwrapped.suggestedFileName;
        if (!title) {
            const firstLineMatch = contentToSave.match(/^#+\s*(.+)$/m) || contentToSave.match(/^([^\n]{5,60})/);
            title = firstLineMatch ? firstLineMatch[1].replace(/[#*`_]/g, '').trim() : `Output_${msg.id.slice(0, 8)}`;
        }
        if (!title.endsWith('.md')) title = `${title}.md`;

        const docId = `msg_${msg.id}`;

        pinItem(mission.id, {
            id: docId,
            type: 'file',
            name: title
        });

        // Broadcast to create canvas & register in Viewport tabs
        window.dispatchEvent(new CustomEvent('sutraflow:create-canvas', {
            detail: {
                id: docId,
                title: title.replace(/\.md$/, ''),
                type: 'document',
                content: contentToSave
            }
        }));

        setPinnedId(msg.id);
        setTimeout(() => setPinnedId(null), 2500);
    };

    const handlePopOut = (msg: any) => {
        const raw = msg.content ? msg.content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim() : '';
        const unwrapped = unwrapModelDeliverable(raw);
        const contentToPop = unwrapped.content || raw;

        let title = unwrapped.suggestedFileName;
        if (!title) {
            const firstLineMatch = contentToPop.match(/^#+\s*(.+)$/m) || contentToPop.match(/^([^\n]{5,60})/);
            title = firstLineMatch ? firstLineMatch[1].replace(/[#*`_]/g, '').trim() : `Deliverable_${msg.id.slice(0, 8)}`;
        }
        const cleanTitle = title.replace(/\.md$/, '');
        const docId = `msg_${msg.id}`;

        window.dispatchEvent(new CustomEvent('sutraflow:create-canvas', {
            detail: {
                id: docId,
                title: cleanTitle,
                type: 'document',
                content: contentToPop
            }
        }));
        onTaskClick(docId);
    };

    // Auto-scroll to bottom on new messages or updates
    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [mission.history?.length, mission.history, mission.progress, mission.manifestState?.walkthrough]);

    // 🚀 SWARM GROUPING LOGIC (The Palantir Unpacker)
    const swarmGroups = React.useMemo(() => {
        const groups: Record<string, any[]> = {};
        mission.history?.forEach(msg => {
            // Include system messages and assistant messages with an agentName in the swarm view
            if (msg.role === 'system' || (msg.role === 'assistant' && msg.agentName)) {
                const agent = msg.agentName || 'General Intelligence';
                if (!groups[agent]) groups[agent] = [];
                groups[agent].push(msg);
            }
        });
        return groups;
    }, [mission.history]);

    const timelineTurns = React.useMemo(() => {
        return (mission.history || [])
            .filter((m: any) => m.role === 'user' && m.content && !String(m.content).startsWith('[CONTINUE_EXECUTION]'))
            .map((m: any) => ({
                id: String(m.id),
                label: String(m.content).replace(/\s+/g, ' ').trim().slice(0, 60),
                time: m.timestamp
                    ? new Date(m.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
                    : undefined,
            }));
    }, [mission.history]);

    return (
        <div className="relative flex-1 flex flex-col min-h-0 h-full w-full bg-transparent transition-all duration-500 overflow-hidden">
            <TurnTimelineScrubber
                title={mission.title || 'Mission Timeline'}
                turns={timelineTurns}
            />
            {/* Slim Active Progress Strip (Only visible during live multi-step execution) */}
            {mission.progress > 0 && mission.progress < 100 && (
                <div className="px-6 py-2 bg-blue-50/70 dark:bg-blue-950/20 border-b border-blue-200/50 dark:border-blue-500/10 flex items-center justify-between gap-4 shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <Activity className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 animate-pulse shrink-0" />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                            {mission.goal && mission.goal !== 'INITIALIZED' ? mission.goal : 'Executing Autonomous Workflow...'}
                        </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                        <div className="h-1.5 w-32 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-blue-600 to-blue-400 transition-all duration-500"
                                style={{ width: `${mission.progress}%` }}
                            />
                        </div>
                        <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400">{mission.progress}%</span>
                    </div>
                </div>
            )}

            {/* 🌊 MAIN VIEWPORT CONTENT */}
            <div 
                ref={scrollContainerRef}
                className="flex-1 min-h-0 overflow-y-auto p-8 custom-scrollbar scroll-smooth space-y-6"
            >
                {mission.manifestState?.plan && (
                    <div className="flex items-center gap-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/50 dark:border-white/[0.05] p-2.5 px-5 rounded-2xl shadow-lg max-w-max mx-auto mb-6 transition-all duration-300 hover:shadow-xl hover:border-blue-500/20">
                        <HQStrategyStatus missionId={mission.id} plan={mission.manifestState.plan} />
                    </div>
                )}
                {(!mission.history || mission.history.length === 0) ? (
                    <AgentHQEmptyLaunchpad
                        onLaunchPrompt={(prompt) => onContinueMission?.(prompt)}
                    />
                ) : viewMode === 'swarm' ? (
                    /* 🛰️ PARALLEL SWARM GRID */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-700">
                        {Object.entries(swarmGroups).map(([agent, messages]) => (
                            <div key={agent} className="flex flex-col space-y-4 bg-white/50 dark:bg-white/[0.01] border border-slate-200 dark:border-white/[0.03] rounded-3xl p-5 shadow-sm hover:shadow-xl hover:border-blue-500/20 transition-all group">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-3">
                                        <div className="h-6 w-6 rounded-lg bg-blue-500/10 flex items-center justify-center ring-1 ring-blue-500/20">
                                            <Bot className="h-3.5 w-3.5 text-blue-500" />
                                        </div>
                                        <span className="text-[10px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest group-hover:text-blue-500 transition-colors">{agent} SQUAD</span>
                                    </div>
                                    <Badge className="bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 border-none text-[8px] h-4">{messages.length} OPS</Badge>
                                </div>
                                <div className="space-y-4 border-l border-slate-200 dark:border-white/5 ml-3 pl-5 py-1">
                                    {messages.map((msg: any) => (
                                        <CognitiveActionCell 
                                            key={msg.id} 
                                            message={msg} 
                                            onOpenFile={(name: string) => onTaskClick(name)}
                                            hideHeader
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                        {Object.keys(swarmGroups).length === 0 && (
                            <div className="col-span-full py-24 text-center">
                                <Bot className="h-16 w-16 text-slate-100 dark:text-white/[0.02] mx-auto mb-4" />
                                <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.3em]">Awaiting_Neural_Dispatch...</p>
                            </div>
                        )}
                    </div>
                ) : (
                    /* 📜 CHRONOLOGICAL FEED (TIMELINE CONNECTED WORKING TREE) */
                    <div className="relative max-w-4xl mx-auto pl-9 space-y-5 pb-10">
                        {/* Vertical connecting rail + live light pulse while executing */}
                        <div className="absolute left-[9px] top-6 bottom-6 w-[2px] bg-gradient-to-b from-blue-500/40 via-slate-300/60 dark:via-white/10 to-blue-500/30 overflow-hidden">
                            {isSending && <div aria-hidden="true" className="sutra-rail-pulse" />}
                        </div>
                        
                         {mission.history?.map((msg: any, idx: number) => {
                             if (msg.metadata?.trace) {
                                 const traceRunning = msg.metadata.traceStatus === 'running' && isSending;
                                 return (
                                     <div key={msg.id} id={`turn-${msg.id}`} className="relative animate-in fade-in slide-in-from-bottom-2 duration-200">
                                         <div className={cn(
                                             "absolute left-[-31px] top-4 h-2.5 w-2.5 rounded-full border-2 border-[#F3F5F8] dark:border-[#090B11] z-10",
                                             traceRunning
                                                 ? "bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.9)] animate-pulse"
                                                 : "bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"
                                         )} />
                                         <ExecutionTraceCard
                                             steps={msg.metadata.trace}
                                             status={msg.metadata.traceStatus === 'running' && !isSending ? 'complete' : (msg.metadata.traceStatus || 'complete')}
                                             agentName={msg.agentName}
                                         />
                                     </div>
                                 );
                             }
                             const prevMsg = idx > 0 ? mission.history[idx - 1] : null;
                             const isActionCell = msg.role === 'system' || 
                                                  (msg.role === 'assistant' && (msg.content.includes('⚡') || msg.metadata?.updates || msg.agentName === 'Cognitive Reflector' || msg.agentName === 'Cognitive Process'));

                             const isGrouped = isActionCell && (prevMsg?.role === 'system' || (prevMsg?.role === 'assistant' && prevMsg?.agentName === 'Cognitive Process'));

                             // Small dot indicator on the vertical line for each message block
                             const indicatorDot = (
                                 <div className="absolute left-[-31px] top-5 h-2.5 w-2.5 rounded-full border-2 border-[#F3F5F8] dark:border-[#090B11] bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)] z-10" />
                             );

                             if (isActionCell) {
                                  return (
                                      <div key={msg.id} className="relative">
                                          {!isGrouped && indicatorDot}
                                          <CognitiveActionCell 
                                              message={msg} 
                                              onOpenFile={(name: string) => onTaskClick(name)} 
                                              hideHeader={isGrouped}
                                          />
                                      </div>
                                  );
                             }

                             // Regular Chat Bubble (Commander user message or Primary Assistant response)
                             const thinkMatch = msg.content?.match(/<think>([\s\S]*?)<\/think>/i);
                             const internalMonologue = thinkMatch ? thinkMatch[1].trim() : null;
                             const cleanContent = msg.content ? msg.content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim() : '';

                             if (msg.role === 'user' && String(msg.content || '').trim() === '[CONTINUE_EXECUTION]') {
                                 return null;
                             }

                             return (
                                <div key={msg.id} id={`turn-${msg.id}`} className="relative">
                                    {indicatorDot}
                                    <div className="group flex flex-col w-full animate-in slide-in-from-bottom-2 duration-300 mb-6">
                                        <div className="flex items-center justify-between gap-2 mb-2">
                                            <div className="flex items-center gap-2">
                                                <span className={cn(
                                                    "px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest border",
                                                    msg.role === 'user' 
                                                        ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20" 
                                                        : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10"
                                                )}>
                                                    {msg.role === 'user' ? 'COMMANDER' : (msg.agentName || 'SutraFlow Sovereign AI')}
                                                </span>
                                                {msg.timestamp && (
                                                    <span className="text-[9px] text-slate-400 dark:text-slate-500 font-mono">
                                                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                    </span>
                                                )}
                                            </div>

                                            {/* Quick Action Toolbar: Only on Assistant Deliverables */}
                                            {msg.role !== 'user' && (
                                            <div className="flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => handleCopy(cleanContent || msg.content, msg.id)}
                                                    title="Quick Copy output to clipboard"
                                                    className={cn(
                                                        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold transition-all border shadow-sm",
                                                        copiedId === msg.id
                                                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                                                            : "bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white"
                                                    )}
                                                >
                                                    {copiedId === msg.id ? (
                                                        <>
                                                            <Check className="h-3 w-3 text-emerald-500" />
                                                            <span>Copied</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Copy className="h-3 w-3" />
                                                            <span>Copy</span>
                                                        </>
                                                    )}
                                                </button>

                                                <button
                                                    onClick={() => handlePin(msg)}
                                                    title="Pin output to Workspace"
                                                    className={cn(
                                                        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold transition-all border shadow-sm",
                                                        pinnedId === msg.id
                                                            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                                                            : "bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 hover:border-amber-500/20"
                                                    )}
                                                >
                                                    <Pin className={cn("h-3 w-3", pinnedId === msg.id ? "fill-amber-500 text-amber-500" : "")} />
                                                    <span>{pinnedId === msg.id ? 'Pinned' : 'Pin'}</span>
                                                </button>

                                                <button
                                                    onClick={() => handlePopOut(msg)}
                                                    title="Pop out into Viewport"
                                                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white transition-all shadow-sm"
                                                >
                                                    <Maximize2 className="h-3 w-3" />
                                                    <span>Pop Out</span>
                                                </button>
                                            </div>
                                            )}
                                        </div>

                                        {msg.role === 'user' ? (
                                            <div className="flex justify-end w-full">
                                                <div className="max-w-[82%] rounded-[20px] rounded-tr-md bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 text-white px-5 py-3.5 text-sm leading-relaxed shadow-[0_10px_24px_-8px_rgba(37,99,235,0.45),inset_0_1px_0_rgba(255,255,255,0.28)] font-medium whitespace-pre-wrap">
                                                    {msg.content}
                                                </div>
                                            </div>
                                        ) : (() => {
                                            const rawMsg = cleanContent || msg.content || '';
                                            const allLines = rawMsg.split('\n');
                                            const checklistLines = allLines.filter((l: string) => /^\s*[✓\u2713]/.test(l));
                                            const nonChecklistContent = checklistLines.length > 0 
                                                ? allLines.filter((l: string) => !/^\s*[✓\u2713]/.test(l)).join('\n').trim()
                                                : rawMsg;

                                            // Cross-agent messages detection
                                            const crossMatch = rawMsg.match(/Messages? from ([^\n]+)/i);
                                            const crossAgents = crossMatch ? crossMatch[1].split(/,| and /i).map((s: string) => s.trim()).filter(Boolean) : [];

                                            return (
                                                <div className="sutra-bento-tray w-full rounded-[20px] p-5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                                                    {internalMonologue && (
                                                        <details className="mb-3 text-xs bg-slate-50 dark:bg-white/[0.03] p-3 rounded-xl border border-slate-200/50 dark:border-white/5">
                                                            <summary className="cursor-pointer select-none font-mono text-[10px] font-bold text-slate-500 hover:text-blue-500 transition-colors flex items-center gap-1.5">
                                                                <Brain className="h-3 w-3 text-blue-500 inline" />
                                                                <span>Reasoning Process ({internalMonologue.split(/\s+/).length} words)</span>
                                                            </summary>
                                                            <div className="mt-2.5 p-3 rounded-lg bg-slate-900 text-slate-300 font-mono text-[11px] leading-relaxed whitespace-pre-wrap">
                                                                {internalMonologue}
                                                            </div>
                                                        </details>
                                                    )}

                                                    {checklistLines.length > 0 && (
                                                        <ReceiptChecklistCard lines={checklistLines} />
                                                    )}

                                                    {crossAgents.length > 0 && (
                                                        <CrossAgentCollaborationCard 
                                                            sourceAgents={crossAgents}
                                                            content={msg.metadata?.handoffNotes || "Parallel workstream synchronization completed. Artifacts integrated."}
                                                        />
                                                    )}

                                                    {nonChecklistContent && (
                                                        <div className="prose prose-sm dark:prose-invert max-w-none text-slate-700 dark:text-slate-300">
                                                            <MarkdownMessage content={nonChecklistContent.replace('<!-- SUTRAFLOW_CONTINUE_PROMPT -->', '').trim()} />
                                                        </div>
                                                    )}

                                                    {(rawMsg.includes('<!-- SUTRAFLOW_CONTINUE_PROMPT -->') || rawMsg.trim() === 'Completed sovereign execution cycle.') && onContinueMission && (
                                                        <div className="mt-4 p-3.5 rounded-2xl border border-blue-500/30 bg-blue-50/50 dark:bg-blue-950/20 flex flex-wrap items-center justify-between gap-3">
                                                            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                                                ⏸️ Execution paused at checkpoint — ready to resume or compile findings:
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    onClick={() => onContinueMission('[CONTINUE_EXECUTION]')}
                                                                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition"
                                                                >
                                                                    <Play className="h-3.5 w-3.5 fill-white" />
                                                                    <span>Continue Execution</span>
                                                                </button>
                                                                <button
                                                                    onClick={() => onContinueMission('[SYNTHESIZE_NOW]')}
                                                                    className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-white/10 hover:bg-slate-100 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                                                                >
                                                                    <FileText className="h-3.5 w-3.5 text-blue-500" />
                                                                    <span>Synthesize Findings Now</span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* In-Line Sovereign Learning & Routine Badges Centered */}
                                                    {(msg.metadata?.memoryUpdated || /memory updated|rule logged|saved to sop|logged to vault/i.test(msg.content)) && (
                                                        <div className="flex justify-center my-3 select-none">
                                                            <span className="px-3.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 flex items-center gap-2 shadow-2xs">
                                                                <Sparkles className="h-3 w-3 text-blue-500" />
                                                                Memory updated
                                                            </span>
                                                        </div>
                                                    )}
                                                    {msg.metadata?.routineCreated && (
                                                        <div className="flex justify-center my-3 select-none">
                                                            <span className="px-4 py-1.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/60 text-emerald-700 dark:text-emerald-300 flex items-center gap-2 shadow-2xs">
                                                                <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                                                Created routine: {msg.metadata.routineCreated}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                </div>
                             )
                        })}

                        {/* Bottom scroll target anchor */}
                        <div ref={messagesEndRef} className="h-8 shrink-0" />
                    </div>
                )}

                {/* 🎯 MISSION COMPLETION WALKTHROUGH */}
                {mission.manifestState?.walkthrough && (
                    <div className="max-w-xl mx-auto py-12">
                        <HQWalkthroughPanel walkthrough={mission.manifestState.walkthrough} />
                    </div>
                )}
            </div>
        </div>
    );
}, (prevProps, nextProps) => {
    return JSON.stringify(prevProps.mission) === JSON.stringify(nextProps.mission);
});