import React, { useState, useEffect } from 'react';
import { Activity, ShieldCheck, Brain, Plus, Maximize2, Zap } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useHQStore } from '../store/hqStore';
import { useAssistantStore } from '../store/assistantStore';
import { useAgentFlowStore } from '../store/agentFlowStore';
import { cn } from '../lib/utils';
import HQCommandFooter from './HQCommandFooter';
import { ChatModelSelector } from '../components/chat/ChatModelSelector';
import { SovereignVisualizer } from '../components/canvas/SovereignVisualizer';
import { getOrchestrationManifest } from '../services/agents/OrchestrationManifest';
import { DocumentViewer } from '../components/knowledge/DocumentViewer';
import { useKnowledgeBaseStore } from '../store/knowledgeBaseStore';
import { AIServiceFactory } from '../services/ai/aiServiceFactory';
import { useAuth } from '../contexts/AuthContext';
import { AIAgentOrchestrator } from '../services/agents/AIAgentOrchestrator';
import { MissionView } from '../components/hq/MissionView';
import { HQSidebar } from '../components/hq/HQSidebar';
import { fileHandlingService } from '../services/FileHandlingService';
import { AIDocument } from '../types/ai';
import { useNavigate } from 'react-router-dom';
import { useAddonStore } from '../store/addonStore';
import { missionPersistence } from '../services/MissionPersistenceService';
import { sovereignAgentOrchestrator, AgentStepProgress } from '../services/ai/SovereignAgentOrchestrator';
import { nvidiaBuild } from '../services/ai/NvidiaBuildService';
import type { TraceStep } from '../components/hq/ExecutionTraceCard';
import { BRAND_CONFIG } from '../config/brand';
import { unwrapModelDeliverable } from '../utils/deliverableUnwrapper';
import { AnimateViewport } from '../components/hq/HQAnimateViewport';
import { gatherHqLocalDiskGrounding, resolveAttachedViewportFile } from '../services/hq/hqDiskGrounding';
import { useRoutineStore } from '../store/routineStore';
import { MemoryVaultSetupCard } from '../components/vault/MemoryVaultSetupCard';

const GenieFlowHQPage: React.FC = () => {
    const { hqEnabled } = useAddonStore();
    const navigate = useNavigate();

    useEffect(() => {
        if (hqEnabled === false) {
            navigate('/dashboard');
        }
    }, [hqEnabled, navigate]);

    const {
        missions, activeMissionId, addMission, deleteMission, setActiveMission,
        _workspaces, pinItem, unpinItem,
        addMissionMessage, updateMissionMessage, syncMissionWithManifest
    } = useHQStore() as any;
    const { fetchAssistants, assistants } = useAssistantStore();
    const { secureMode, setSecureMode } = useAgentFlowStore();
    const { documents, loadDocuments } = useKnowledgeBaseStore();

    const [isSidebarMinimized, setIsSidebarMinimized] = useState(false);
    const [sidebarTab, setSidebarTab] = useState<'assistants' | 'routines' | 'workspaces' | 'knowledge' | 'settings'>('knowledge');

    const handleExecuteRoutineNow = (routine: any) => {
        handleSendHqMessage(`[AUTONOMOUS ROUTINE TRIGGER: ${routine.title}]\n${routine.instructionsMarkdown}`);
    };
    const [activeViewportFile, setActiveViewportFile] = useState<string | null>(null);
    const [activeCanvasData, setActiveCanvasData] = useState<any>(null);
    const [viewportTabs, setViewportTabs] = useState<Array<{ id: string; title: string; type?: string; content?: string }>>([]);

    const openViewportTab = React.useCallback((id: string, title?: string, type?: string, content?: string) => {
        if (!id) return;
        const cleanTitle = title || documents.find(d => d.id === id || d.title === id)?.title || id.split(/[\\/]/).pop() || 'Artifact Document';
        setViewportTabs(prev => {
            const exists = prev.some(t => t.id === id);
            if (exists) {
                return prev.map(t => t.id === id ? { ...t, title: cleanTitle, type: type || t.type, content: content !== undefined ? content : t.content } : t);
            }
            return [...prev, { id, title: cleanTitle, type, content }];
        });
        setActiveViewportFile(id);
        if (content !== undefined) {
            setActiveCanvasData({ id, title: cleanTitle, content, type });
        }
    }, [documents]);

    const handleCloseViewportTab = React.useCallback((id: string) => {
        setViewportTabs(prev => {
            const next = prev.filter(t => t.id !== id);
            if (activeViewportFile === id) {
                if (next.length > 0) {
                    const last = next[next.length - 1];
                    setActiveViewportFile(last.id);
                    setActiveCanvasData(last.content ? last : null);
                } else {
                    setActiveViewportFile(null);
                    setActiveCanvasData(null);
                }
            }
            return next;
        });
    }, [activeViewportFile]);
    const [hqChatInput, setHqChatInput] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [selectedWorkspace, setSelectedWorkspace] = useState('General');
    const [expandedWorkspaces, setExpandedWorkspaces] = useState<string[]>(['General']);
    const [isResourceMonitorOpen, setIsResourceMonitorOpen] = useState(false);

    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            console.log(`📁 HQ Upload: Processing ${files.length} files...`);
            for (let i = 0; i < files.length; i++) {
                await fileHandlingService.processFile(files[i]);
            }
            e.target.value = '';
        }
    };

    const { user } = useAuth();
    const hqUser = user || { id: 'current-user' };

    const activeMission = missions.find(m => m.id === activeMissionId);

    // 🔬 SYNC WITH ORCHESTRATION MANIFEST (The Brain-to-Dashboard Bridge)
    useEffect(() => {
        if (!activeMissionId)
            return;

        try {
            // 🎯 MISSION ISOLATION: Each mission gets its own unique brain state
            const namespace = `orchestration_manifest_${activeMissionId}`;
            const manifest = getOrchestrationManifest(hqUser.id, namespace);

            // Subscribe to real-time manifest updates
            const unsubscribe = manifest.subscribe((state: any) => {
                console.log('🧠 HQ: Manifest update detected, syncing mission state...');
                syncMissionWithManifest(activeMissionId, state);
            });

            return () => unsubscribe();
        } catch (error) {
            console.error('❌ HQ: Failed to bridge with Orchestration Manifest:', error);
        }
    }, [activeMissionId, syncMissionWithManifest, hqUser.id]);

    const [attachedFileDoc, setAttachedFileDoc] = useState<AIDocument | null>(null);

    const activeDocument = documents.find(d =>
        d.id === activeViewportFile ||
        d.title === activeViewportFile ||
        d.metadata?.title === activeViewportFile
    );

    // 📂 ATTACHED DRIVE PREVIEW: Read files directly from Drive (E:) or Google Drive
    useEffect(() => {
        if (!activeViewportFile || activeViewportFile.startsWith('msg_') || activeViewportFile.startsWith('deliverable_')) {
            setAttachedFileDoc(null);
            return;
        }

        if (activeDocument || activeCanvasData?.id === activeViewportFile) {
            setAttachedFileDoc(null);
            return;
        }

        resolveAttachedViewportFile(activeViewportFile, activeMission?.title)
            .then((doc) => {
                if (doc) setAttachedFileDoc(doc);
            })
            .catch((err) => console.error('Error finding or reading viewport file:', err));
    }, [activeViewportFile, activeDocument, activeCanvasData, activeMission]);

    // Cast KBDocument or AttachedDrive file to AIDocument for DocumentViewer compatibility
    const aiActiveDocument = activeDocument ? {
        ...activeDocument,
        metadata: {
            ...activeDocument.metadata,
            source: activeDocument.metadata?.source || 'unknown'
        }
    } as AIDocument : attachedFileDoc;

    useEffect(() => {
        fetchAssistants();
    }, [fetchAssistants]);

    // 🔬 LISTEN FOR EXTERNAL CANVAS CREATION EVENTS (Bridge from Agent System)
    useEffect(() => {
        const handleCreateCanvas = async (event: Event) => {
            const customEvent = event as CustomEvent;
            if (customEvent.detail) {
                console.log('📡 HQ UI received canvas creation event:', customEvent.detail);
                const detail = customEvent.detail;

                // 1. Refresh knowledge base to pick up the new file from ai_drive_files
                await loadDocuments();

                // 2. Automatically open the new document in the viewer tab dock (ignore empty echoes of user prompt)
                const isEchoOfUserGoal = activeMission?.goal && detail.content && detail.content.trim() === activeMission.goal.trim();
                if (!isEchoOfUserGoal && detail.id) {
                    const cleanTitle = detail.title || detail.id.split(/[\\/]/).pop() || 'Generated Document';
                    openViewportTab(detail.id, cleanTitle, detail.type, detail.content);
                }
            }
        };

        const handleUpdateCanvas = async (_event: Event) => {
            console.log('📡 HQ UI received canvas update event');
            await loadDocuments();
            void useRoutineStore.getState().syncFromDisk();
        };

        const handleFileSync = () => {
            void useRoutineStore.getState().syncFromDisk();
        };

        window.addEventListener('sutraflow:create-canvas', handleCreateCanvas as EventListener);
        window.addEventListener('sutraflow:update-canvas', handleUpdateCanvas as EventListener);
        window.addEventListener('sutraflow:file-written', handleFileSync as EventListener);
        window.addEventListener('sutraflow:file-modified', handleFileSync as EventListener);

        return () => {
            window.removeEventListener('sutraflow:create-canvas', handleCreateCanvas as EventListener);
            window.removeEventListener('sutraflow:update-canvas', handleUpdateCanvas as EventListener);
            window.removeEventListener('sutraflow:file-written', handleFileSync as EventListener);
            window.removeEventListener('sutraflow:file-modified', handleFileSync as EventListener);
        };
    }, [loadDocuments]);

    const toggleWorkspaceExpansion = (ws: string) => {
        setExpandedWorkspaces(prev =>
            prev.includes(ws) ? prev.filter(x => x !== ws) : [...prev, ws]
        );
    };

    const handleStartNewMission = (workspaceName?: string, assistantId?: string) => {
        const assistant = assistants.find(a => a.id === assistantId);
        const ws = workspaceName || selectedWorkspace || 'General';

        const id = addMission({
            title: assistant ? `Mission with ${assistant.name} ` : 'New Autonomous Mission',
            goal: 'Initializing...',
            status: 'active',
            progress: 0,
            workspace: ws,
            assistantId: assistant?.id,
            leadAgent: assistant?.name,
            manifestState: {
                manifestVersion: '1.0',
                sessionId: Date.now().toString(),
                userId: hqUser.id,
                currentTaskId: null,
                tasks: {},
                workflowStatus: 'idle',
                activeAgents: [],
                lastUpdated: new Date().toISOString()
            } as any,
            tags: [],
            unreadNotifications: 0,
            needsInput: false
        });

        setActiveMission(id);
        if (!expandedWorkspaces.includes(ws)) {
            setExpandedWorkspaces(prev => [...prev, ws]);
        }
    };

    const handleSendHqMessage = async (customMessage?: string) => {
        const inputToSend = customMessage || hqChatInput;
        if (!inputToSend.trim()) return;

        // 🛡️ SENTINEL SECURITY SCAN (Immediate Feedback)
        if (isSending) return;
        setIsSending(true);

        try {
            const { Guardrails } = await import('../cortex/Guardrails');
            const securityResult: any = await Guardrails.scanInput(inputToSend);
            if (securityResult?.blocked) {
                alert(`⚠️ SECURITY BLOCK: ${securityResult.reason}\n\nYour request has been intercepted for safety.`);
                setIsSending(false);
                return;
            }
        } catch (e) {
            console.warn('🛡️ Sentinel bypassed in UI');
        }

        let missionIdToUse: string | null = activeMissionId;
        if (!missionIdToUse) {
            // If no active mission, start one first
            missionIdToUse = addMission({
                title: 'Quick Command Mission',
                goal: inputToSend,
                status: 'active',
                progress: 0,
                workspace: selectedWorkspace,
                manifestState: {
                    manifestVersion: '1.0',
                    sessionId: Date.now().toString(),
                    userId: hqUser.id,
                    currentTaskId: null,
                    tasks: {},
                    workflowStatus: 'idle',
                    activeAgents: [],
                    lastUpdated: new Date().toISOString()
                } as any,
                tags: [],
                unreadNotifications: 0,
                needsInput: false
            });
            setActiveMission(missionIdToUse);
        }

        if (!customMessage) {
            setHqChatInput('');
        }

        // Add user message to mission view and persist to disk transcript
        addMissionMessage(missionIdToUse, {
            role: 'user',
            content: inputToSend
        });
        missionPersistence.recordStep(missionIdToUse, {
            role: 'user',
            content: inputToSend
        }).catch(err => console.warn('Transcript write warning:', err));

        try {
            // 🧠 Antigravity-Style Local Drive Grounding & Direct Execution
            const currentMission = missions.find((m: any) => m.id === missionIdToUse);
            const localContext = await gatherHqLocalDiskGrounding(
                inputToSend,
                currentMission?.pinnedItems || [],
                openViewportTab
            );
            // Execute using active AI model (Nebius / RTX 4090 / Gemini)
            const aiFactory = AIServiceFactory.getInstance();
            const systemPrompt = `You are ${BRAND_CONFIG.name} (${BRAND_CONFIG.webName}), operating as a deterministic California Workers' Compensation research, tools, and calculation assistant pair-programming with the practitioner.
You operate with the high standards, thoroughness, and precision of Google Antigravity.
You have direct read visibility into the practitioner's active sovereign workspace and attached storage drives.
The Master Manifest and System Architecture is located in the root of the active workspace or attached drives.
NEVER ask the user to run bash or dir commands to locate files. You already have access to the verified disk contents provided below.
DIRECT DIRECTIVE: NEVER claim you cannot access Google Drive or local directories. If records are provided below, audit and cite them directly. If the user asks whether a record is pinned or visible, confirm its status and summarize its contents accurately.
When asked about available assets, tools, or the manifest, examine the verified grounding text below and provide a structured, comprehensive, and exhaustive breakdown of all legal engines, compilers, case law vaults, calculators, and runtime launchers.
When asked to create Python scripts, HTML dashboards, calculations, or legal templates:
- Provide production-grade, functional code inside standard code blocks (\`\`\`python, \`\`\`html, \`\`\`markdown, etc.).
- Include a top-line comment specifying the filename (e.g. # filename.py or <!-- dashboard.html -->).
- The Sovereign Mission Persistence Engine automatically parses and writes these artifacts directly to disk in the mission artifacts directory.
${localContext ? `\nVERIFIED DISK GROUNDING:\n${localContext}` : ''}`;

            let response: string;
            const hasNebiusKey = !!nvidiaBuild.getApiKey();
            const mid = missionIdToUse as string;

            if (hasNebiusKey) {
                // 🧠 Antigravity-style ReAct loop: every thought, tool call and result streams live into one trace card
                const trace: TraceStep[] = [];
                const traceMsgId: string = addMissionMessage(mid, {
                    role: 'assistant',
                    content: '🔍 Execution trace',
                    agentName: 'SutraFlow Sovereign Agent',
                    metadata: { trace: [], traceStatus: 'running' }
                });
                let lastFlush = 0;
                let flushTimer: any = null;
                const flushTrace = (status: 'running' | 'complete' | 'error' = 'running') => {
                    if (flushTimer) {
                        clearTimeout(flushTimer);
                        flushTimer = null;
                    }
                    lastFlush = Date.now();
                    updateMissionMessage(mid, traceMsgId, {
                        metadata: { trace: [...trace], traceStatus: status }
                    });
                };
                const push = (step: Omit<TraceStep, 'id' | 'at'>, status: 'running' | 'complete' | 'error' = 'running') => {
                    trace.push({ ...step, id: `T${trace.length}`, at: Date.now() });
                    if (status !== 'running' || step.kind === 'tool_call' || step.kind === 'tool_result' || step.kind === 'final') {
                        flushTrace(status);
                    } else {
                        const now = Date.now();
                        if (now - lastFlush > 150) {
                            flushTrace(status);
                        } else if (!flushTimer) {
                            flushTimer = setTimeout(() => flushTrace(status), 150);
                        }
                    }
                };

                response = await sovereignAgentOrchestrator.executeMission(
                    `${localContext ? `VERIFIED DISK GROUNDING:\n${localContext}\n\n` : ''}${inputToSend}`,
                    {
                        maxTurns: 50,
                        onProgress: (p: AgentStepProgress) => {
                            if (p.stage === 'thinking' && p.thought && !p.thought.startsWith('Evaluating objective')) {
                                push({ turn: p.turn, kind: 'thought', text: p.thought });
                            } else if (p.stage === 'tool_call') {
                                push({ turn: p.turn, kind: 'tool_call', toolName: p.toolName, toolArgs: p.toolArgs });
                            } else if (p.stage === 'tool_result') {
                                push({ turn: p.turn, kind: 'tool_result', toolName: p.toolName, toolOutput: p.toolOutput });
                            } else if (p.stage === 'complete') {
                                push({ turn: p.turn, kind: 'final' }, 'complete');
                            } else if (p.stage === 'error') {
                                push({ turn: p.turn, kind: 'error', text: p.thought }, 'error');
                            }
                        }
                    }
                );
                updateMissionMessage(mid, traceMsgId, {
                    metadata: { trace: [...trace], traceStatus: trace.some(t => t.kind === 'error') ? 'error' : 'complete' }
                });
            } else {
                // Fallback (no Nebius key): single-shot generation on the configured provider
                response = await aiFactory.generateText(inputToSend, {
                    system: systemPrompt,
                    category: 'legal',
                    source: 'GenieFlowHQ'
                });
            }

            // Sync any .md routines created or edited on disk by the agent's tools
            void useRoutineStore.getState().syncFromDisk();

            // Final work product
            addMissionMessage(mid, {
                role: 'assistant',
                content: response,
                agentName: 'SutraFlow Sovereign AI',
            });

            // Persist assistant response and auto-extract code artifacts to disk
            missionPersistence.recordStep(missionIdToUse, {
                role: 'assistant',
                content: response,
                agentName: 'SutraFlow Sovereign AI'
            }).catch(err => console.warn('Transcript write warning:', err));

            // Auto-mount deliverable directly in HQ Viewport
            try {
                const unwrapped = unwrapModelDeliverable(response);
                const docId = `deliverable_${mid}`;
                const title = unwrapped.suggestedFileName || activeMission?.title || 'Deliverable Document';
                openViewportTab(docId, title, 'document', unwrapped.content || response);
            } catch (vpErr) {
                console.warn('Failed to auto-mount deliverable in viewport:', vpErr);
            }

            // Update manifest mission completion state without re-dispatching a duplicate execution swarm
            try {
                const manifest = getOrchestrationManifest(hqUser.id, `orchestration_manifest_${missionIdToUse}`);
                if (!manifest.getTask(missionIdToUse)) {
                    manifest.registerTask({
                        id: missionIdToUse,
                        title: inputToSend.slice(0, 60),
                        status: 'in-progress' as any,
                        priority: 'medium',
                        metadata: { missionId: missionIdToUse }
                    });
                }
                manifest.updateTaskStatus(missionIdToUse, 'completed' as any, {
                    deliverable: response
                });
            } catch { }
        } catch (err) {
            console.error('❌ Failed to process command:', err);
            const errMsg = `❌ Execution failed: ${err instanceof Error ? err.message : String(err)}`;
            addMissionMessage(missionIdToUse, {
                role: 'assistant',
                content: errMsg,
                agentName: 'System Orchestrator'
            });
            missionPersistence.recordStep(missionIdToUse, {
                role: 'assistant',
                content: errMsg,
                agentName: 'System Orchestrator'
            }).catch(() => { });
        } finally {
            setIsSending(false);
        }
    };

    const handleStopHqMission = () => {
        sovereignAgentOrchestrator.abortMission();
        setIsSending(false);
    };

    return (
        <div className="flex h-full w-full bg-slate-50 dark:bg-[#050507] overflow-hidden font-sans text-slate-900 dark:text-slate-100 selection:bg-blue-500/30 transition-colors duration-500">
            {/* HQ Sidebar (Navigation & Orchestration Control) */}
            <HQSidebar
                isSidebarMinimized={isSidebarMinimized}
                setIsSidebarMinimized={setIsSidebarMinimized}
                sidebarTab={sidebarTab}
                setSidebarTab={setSidebarTab}
                missions={missions}
                activeMissionId={activeMissionId}
                setActiveMission={setActiveMission}
                deleteMission={deleteMission}
                handleStartNewMission={(ws, aid) => handleStartNewMission(ws as any, aid as any)}
                selectedWorkspace={selectedWorkspace}
                setSelectedWorkspace={setSelectedWorkspace}
                expandedWorkspaces={expandedWorkspaces}
                toggleWorkspaceExpansion={toggleWorkspaceExpansion}
                assistants={assistants}
                setActiveViewportFile={setActiveViewportFile}
                pinItem={pinItem}
                secureMode={secureMode}
                setSecureMode={setSecureMode}
                isResourceMonitorOpen={isResourceMonitorOpen}
                setIsResourceMonitorOpen={setIsResourceMonitorOpen}
                onOpenHireModal={() => setHqChatInput('Create a new AI agent skill in .agents/skills/ for: ')}
                onExecuteRoutineNow={handleExecuteRoutineNow}
            />

            {/* Main Application Intelligence Layer */}
            <main className="flex-1 flex flex-col min-w-0 min-h-0 h-full overflow-hidden bg-white dark:bg-[#0a0a0f] relative transition-colors duration-500">
                {/* 🛰️ UNIFIED SINGLE-BAR COMMAND HEADER */}
                <header className="h-12 shrink-0 px-5 flex items-center justify-between border-b border-slate-200/70 dark:border-white/[0.05] bg-white/90 dark:bg-black/40 backdrop-blur-2xl sticky top-0 z-40">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="h-8 w-8 bg-gradient-to-br from-blue-600 to-blue-900 rounded-lg flex items-center justify-center shadow-sm ring-1 ring-blue-400/30 shrink-0">
                            <Brain className="h-4 w-4 text-white" />
                        </div>
                        <span className="text-sm font-black tracking-tight text-slate-900 dark:text-white uppercase">Sovereign HQ</span>
                        {activeMission?.goal && activeMission.goal !== 'INITIALIZED' && (
                            <span className="hidden md:inline-block text-xs font-medium text-slate-400 dark:text-slate-500 truncate max-w-[320px] border-l border-slate-200 dark:border-white/10 pl-3">
                                {activeMission.goal}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 p-1 bg-slate-100/50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.05] rounded-xl">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleStartNewMission()}
                                className="h-7 text-xs font-bold px-2.5 gap-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/5 transition-all"
                            >
                                <Plus className="h-3 w-3" /> New Chat
                            </Button>
                            <div className="w-[1px] h-4 bg-slate-200 dark:bg-white/10" />
                            <Button
                                variant="ghost"
                                size="sm"
                                className={cn(
                                    "h-8 text-[10px] font-bold px-4 transition-all rounded-lg",
                                    activeViewportFile
                                        ? "text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-500/10 shadow-[0_0_15px_rgba(59,130,246,0.3)] ring-1 ring-blue-500/30 font-bold"
                                        : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/5"
                                )}
                                onClick={() => {
                                    if (activeViewportFile) {
                                        setActiveViewportFile(null);
                                    } else {
                                        if (viewportTabs.length > 0) {
                                            const lastTab = viewportTabs[viewportTabs.length - 1];
                                            setActiveViewportFile(lastTab.id);
                                            if (lastTab.content) setActiveCanvasData(lastTab);
                                        } else {
                                            const lastPinned = activeMission?.pinnedItems?.[activeMission.pinnedItems.length - 1];
                                            if (lastPinned) {
                                                openViewportTab(lastPinned.id, lastPinned.name);
                                            } else {
                                                const lastAssistantMsg = [...(activeMission?.history || [])].reverse().find(m => m.role === 'assistant' && m.content && !m.content.startsWith('⚡'));
                                                if (lastAssistantMsg) {
                                                    const unwrapped = unwrapModelDeliverable(lastAssistantMsg.content);
                                                    const docId = `msg_${lastAssistantMsg.id}`;
                                                    const title = unwrapped.suggestedFileName || activeMission?.title || 'Deliverable Document';
                                                    openViewportTab(docId, title, 'document', unwrapped.content || lastAssistantMsg.content);
                                                }
                                            }
                                        }
                                    }
                                }}
                            >
                                <Maximize2 className="h-3 w-3 mr-2" /> Viewport
                            </Button>
                        </div>
                    </div>
                </header>

                {/* Sovereign Workspace Viewport */}
                <div className="flex-1 min-h-0 relative group/viewport flex flex-col h-full overflow-hidden">
                    {activeMission ? (
                        <MissionView
                            mission={activeMission}
                            onTaskClick={(id) => openViewportTab(id)}
                            onContinueMission={(directive) => handleSendHqMessage(directive)}
                        />
                    ) : (
                        <div className="h-full overflow-y-auto custom-scrollbar flex flex-col items-center justify-start sm:justify-center p-4 sm:p-8 text-center">
                            <div className="w-full max-w-4xl mx-auto space-y-6">
                                <MemoryVaultSetupCard
                                    compactWhenActive={false}
                                    onLaunchPrompt={(prompt) => handleSendHqMessage(prompt)}
                                    onOpenManifest={(title, content, path) => {
                                        openViewportTab(`vault_manifest_${Date.now()}`, title, 'document', content, path);
                                    }}
                                />
                                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                                    <Button onClick={() => handleStartNewMission()} className="rounded-xl gap-2 font-bold px-5 py-2.5 bg-slate-900 dark:bg-blue-600 text-white border-none">
                                        <Zap className="h-4 w-4 text-amber-400 fill-amber-400" /> Start Empty Session
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Floating HUD Elements moved to Header */}
                </div>

                {/* HUD Viewport (Detachable Viewport for focus) */}
                <AnimateViewport
                    isVisible={!!activeViewportFile}
                    onClose={() => {
                        setActiveViewportFile(null);
                        setViewportTabs([]);
                    }}
                    title={activeCanvasData?.title || activeDocument?.title || viewportTabs.find(t => t.id === activeViewportFile)?.title || 'Viewport Activity'}
                    tabs={viewportTabs}
                    activeTabId={activeViewportFile}
                    onSelectTab={(id) => {
                        const found = viewportTabs.find(t => t.id === id);
                        setActiveViewportFile(id);
                        if (found?.content) {
                            setActiveCanvasData(found);
                        } else {
                            setActiveCanvasData(null);
                        }
                    }}
                    onCloseTab={handleCloseViewportTab}
                >
                    <div className="flex-1 min-h-0 bg-slate-50 dark:bg-slate-900 overflow-hidden">
                        {(() => {
                            const rawContent = activeCanvasData?.content || activeDocument?.content || attachedFileDoc?.content || '';
                            const unwrapped = unwrapModelDeliverable(rawContent);
                            const cleanContent = unwrapped.content || rawContent;
                            const isMermaid = (txt: string) => {
                                if (!txt) return false;
                                if (txt.includes('```mermaid')) return true;
                                return /^\s*(graph\s+(TD|TB|BT|RL|LR)|flowchart\s+(TD|TB|BT|RL|LR)|sequenceDiagram|classDiagram|stateDiagram|erDiagram|gantt|pie|gitGraph)\b/m.test(txt);
                            };
                            const isVisual = (activeCanvasData?.type === 'simulation_lab') ||
                                (activeCanvasData?.type === 'chart') ||
                                (activeCanvasData?.type === 'diagram') ||
                                isMermaid(cleanContent);

                            if (isVisual) {
                                return (
                                    <SovereignVisualizer
                                        key={activeViewportFile || 'none'}
                                        content={cleanContent}
                                        type={activeCanvasData?.type || activeDocument?.type}
                                    />
                                );
                            }

                            const displayDoc: AIDocument | null = (activeCanvasData || cleanContent) ? {
                                id: activeCanvasData?.id || activeViewportFile || 'canvas-artifact',
                                title: activeCanvasData?.title || activeDocument?.title || viewportTabs.find(t => t.id === activeViewportFile)?.title || 'Generated Document',
                                content: cleanContent,
                                type: 'document',
                                metadata: {
                                    source: activeCanvasData?.path || activeDocument?.metadata?.source || 'Sovereign Deliverable',
                                    category: 'markdown'
                                }
                            } : aiActiveDocument;

                            if (displayDoc && displayDoc.content) {
                                return (
                                    <DocumentViewer
                                        key={displayDoc.id}
                                        document={displayDoc}
                                        onClose={() => setActiveViewportFile(null)}
                                        hideHeader={true}
                                    />
                                );
                            }

                            return (
                                <div className="flex flex-col items-center justify-center h-full w-full bg-slate-50 dark:bg-slate-900 p-6 text-center">
                                    <p className="text-slate-500 mb-4 font-medium">Document not found, it may have been deleted or is still loading.</p>
                                    <Button onClick={() => setActiveViewportFile(null)} variant="outline" size="sm">Close Viewport</Button>
                                </div>
                            );
                        })()}
                    </div>
                </AnimateViewport>

                {/* Global Command Hub (Footer) */}
                {(() => {
                    const activeAssistant = assistants.find(a => a.id === activeMission?.assistantId) ||
                        assistants.find(a => a.name === activeMission?.leadAgent) ||
                        assistants.find(a => a.id === selectedWorkspace);
                    return (
                        <HQCommandFooter
                            hqChatInput={hqChatInput}
                            setHqChatInput={setHqChatInput}
                            activeMission={activeMission}
                            activeMissionId={activeMissionId}
                            handleSendHqMessage={handleSendHqMessage}
                            isRecording={isRecording}
                            setIsRecording={setIsRecording}
                            fileInputRef={fileInputRef}
                            handleFileChange={handleFileChange}
                            handleUploadClick={handleUploadClick}
                            pinItem={pinItem}
                            unpinItem={unpinItem}
                            setActiveViewportFile={setActiveViewportFile}
                            isSending={isSending}
                            onStopMission={handleStopHqMission}
                            activeAssistant={activeAssistant}
                            onOpenDrivesVaults={() => {
                                setIsSidebarMinimized(false);
                                setSidebarTab('knowledge');
                            }}
                        />
                    );
                })()}
            </main>
        </div>
    );
};
export default GenieFlowHQPage;
