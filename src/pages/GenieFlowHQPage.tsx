import React, { useState, useEffect, useRef } from 'react';
import { Activity, ShieldCheck, Brain, Plus, Maximize2, Zap, Briefcase, ChevronDown, Check } from 'lucide-react';
import { PRESET_PROFILES, type DomainType } from '../services/ai/UniversalDomainOperator';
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
import { resolveRoutineModelTarget } from '../config/aiModels';
import { AnimateViewport } from '../components/hq/HQAnimateViewport';
import { toast } from 'sonner';
import { gatherHqLocalDiskGrounding, resolveAttachedViewportFile } from '../services/hq/hqDiskGrounding';
import { getEnv } from '../config/env';
import { resolveAnthropicApiKey } from '../services/ai/ClaudeAgentEngine';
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

    const [isSidebarMinimized, setIsSidebarMinimized] = useState(() =>
        typeof window !== 'undefined' && window.innerWidth < 768
    );
    const [sidebarTab, setSidebarTab] = useState<'assistants' | 'routines' | 'workspaces' | 'knowledge' | 'settings'>('workspaces');
    const [runningRoutineIds, setRunningRoutineIds] = useState<string[]>([]);

    const handleExecuteRoutineNow = (routine: any) => {
        if (runningRoutineIds.includes(routine.id)) return;
        const target = resolveRoutineModelTarget(routine);
        setRunningRoutineIds((prev) => [...prev, routine.id]);
        void handleSendHqMessage(
            `[AUTONOMOUS ROUTINE TRIGGER: ${routine.title}]\n[MODEL TIER: ${target.label}]\n${routine.instructionsMarkdown}`,
            {
                provider: target.provider,
                model: target.model,
                backgroundRoutine: true,
                dedicatedMissionTitle: `Routine: ${routine.title}`,
                onComplete: (responseText: string, missionId: string) => {
                    const firstLine = (responseText || '')
                        .split(/\r?\n/)
                        .map((l) => l.trim())
                        .find((l) => l && !l.startsWith('#') && !l.startsWith('```')) || 'Routine completed';
                    const cleanReceipt = firstLine.slice(0, 110);
                    const isError = /^error|failed/i.test(cleanReceipt);
                    useRoutineStore.getState().recordRoutineRun(routine.id, {
                        status: isError ? 'error' : 'success',
                        modelUsed: target.shortLabel,
                        receipt: cleanReceipt,
                        missionId,
                    });
                    if (isError) {
                        toast.error(`Routine failed: ${routine.title}`, { description: cleanReceipt });
                    } else {
                        toast.success(`✓ ${routine.title} completed`, { description: cleanReceipt });
                    }
                },
                onFinally: () => {
                    setRunningRoutineIds((prev) => prev.filter((id) => id !== routine.id));
                },
            }
        );
    };

    // Listen for scheduled Heartbeat routine triggers
    useEffect(() => {
        const handler = (ev: any) => {
            const routineId = ev?.detail?.routineId;
            if (!routineId) return;
            const found = useRoutineStore.getState().routines.find((r) => r.id === routineId);
            if (found) handleExecuteRoutineNow(found);
        };
        window.addEventListener('sutraflow:execute-routine', handler);
        return () => window.removeEventListener('sutraflow:execute-routine', handler);
    });
    const [activeViewportFile, setActiveViewportFile] = useState<string | null>(null);
    const [activeCanvasData, setActiveCanvasData] = useState<any>(null);
    const [viewportTabs, setViewportTabs] = useState<Array<{ id: string; title: string; type?: string; content?: string }>>([]);
    const [htmlPreviewMode, setHtmlPreviewMode] = useState<'preview' | 'code'>('preview');
    const viewportVideoRef = useRef<HTMLVideoElement | null>(null);
    const [snipInSec, setSnipInSec] = useState<number | null>(null);
    const [snipOutSec, setSnipOutSec] = useState<number | null>(null);

    // Prevent double right-pane squishing: if user opens global Split Panel, tuck HQ Viewport
    useEffect(() => {
        const handleGlobalSplitOpen = () => {
            setActiveViewportFile(null);
        };
        window.addEventListener('sutraflow:open-app-preview', handleGlobalSplitOpen);
        window.addEventListener('sutraflow:toggle-split-panel', handleGlobalSplitOpen);
        return () => {
            window.removeEventListener('sutraflow:open-app-preview', handleGlobalSplitOpen);
            window.removeEventListener('sutraflow:toggle-split-panel', handleGlobalSplitOpen);
        };
    }, []);

    const openViewportTab = React.useCallback((id: string, title?: string, type?: string, content?: string) => {
        if (!id) return;
        const cleanTitle = title || documents.find(d => d.id === id || d.title === id)?.title || id.split(/[\\/]/).pop() || 'Artifact Document';
        const resolvedContent =
            content !== undefined
                ? content
                : (documents.find(d => d.id === id || d.title === id)?.content || '');
        // Route directly into the Single Unified Right Panel (SutraSidePanel) — zero duplicate right panes!
        window.dispatchEvent(new CustomEvent('sutraflow:open-side-doc', {
            detail: { id, path: id, title: cleanTitle, type, content: resolvedContent }
        }));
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
    const [hqChatInput, setHqChatInput] = useState(() => {
        try {
            const pending = sessionStorage.getItem('sutraflow_pending_hq_prompt');
            if (pending) {
                sessionStorage.removeItem('sutraflow_pending_hq_prompt');
                return pending;
            }
        } catch {}
        return '';
    });

    // Listen for live handoffs from Email / Dashboard / Workbench / Mobile Voice Mic while HQ is mounted
    useEffect(() => {
        const handlePromptHandoff = (e: Event) => {
            const detail = (e as CustomEvent)?.detail;
            if (detail?.prompt) {
                const promptText = String(detail.prompt);
                try {
                    sessionStorage.removeItem('sutraflow_pending_hq_prompt');
                    sessionStorage.removeItem('sutraflow_pending_hq_autosend');
                } catch {}
                if (detail?.autoSend) {
                    setHqChatInput('');
                    void handleSendHqMessage(promptText);
                } else {
                    setHqChatInput(promptText);
                }
            }
        };
        window.addEventListener('sutraflow:set-prompt', handlePromptHandoff);
        return () => window.removeEventListener('sutraflow:set-prompt', handlePromptHandoff);
    });

    // Auto-submit voice command if navigated to /hq from the mobile Voice Mic button
    useEffect(() => {
        try {
            if (sessionStorage.getItem('sutraflow_pending_hq_autosend') === '1' && hqChatInput.trim()) {
                sessionStorage.removeItem('sutraflow_pending_hq_autosend');
                const toSend = hqChatInput.trim();
                setHqChatInput('');
                void handleSendHqMessage(toSend);
            }
        } catch {}
    }, []);
    const runningMissionIds = useHQStore((s) => s.runningMissionIds);
    const startMissionRun = useHQStore((s) => s.startMissionRun);
    const finishMissionRun = useHQStore((s) => s.finishMissionRun);
    const isSending = Boolean(activeMissionId && runningMissionIds.includes(activeMissionId));

    // Staged next-prompt queue per mission (so users can type ahead without interrupting active runs or losing unfinished tasks)
    const [queuedPromptsByMission, setQueuedPromptsByMission] = useState<
        Record<string, Array<{ id: string; text: string; createdAt: number }>>
    >({});
    const activeQueuedPrompts = activeMissionId ? (queuedPromptsByMission[activeMissionId] || []) : [];

    const handleStagePrompt = (text: string) => {
        const trimmed = text.trim();
        if (!trimmed || !activeMissionId) return;
        setQueuedPromptsByMission((prev) => ({
            ...prev,
            [activeMissionId]: [
                ...(prev[activeMissionId] || []),
                { id: `qp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, text: trimmed, createdAt: Date.now() }
            ]
        }));
        setHqChatInput('');
    };

    const handleRemoveQueuedPrompt = (id: string) => {
        if (!activeMissionId) return;
        setQueuedPromptsByMission((prev) => ({
            ...prev,
            [activeMissionId]: (prev[activeMissionId] || []).filter((item) => item.id !== id)
        }));
    };

    const handleEditQueuedPrompt = (id: string) => {
        if (!activeMissionId) return;
        const target = (queuedPromptsByMission[activeMissionId] || []).find((item) => item.id === id);
        if (!target) return;
        setHqChatInput(target.text);
        handleRemoveQueuedPrompt(id);
    };

    // Auto-submit the next staged prompt when the active mission transitions from running -> idle,
    // explicitly carrying forward any unfinished tasks so nothing gets forgotten.
    const prevIsSendingRef = React.useRef<boolean>(false);
    useEffect(() => {
        const wasRunning = prevIsSendingRef.current;
        prevIsSendingRef.current = isSending;
        if (!wasRunning || isSending || !activeMissionId) return;

        const queue = queuedPromptsByMission[activeMissionId] || [];
        if (queue.length === 0) return;

        const [nextItem, ...rest] = queue;
        setQueuedPromptsByMission((prev) => ({
            ...prev,
            [activeMissionId]: rest
        }));

        const currentMission = useHQStore.getState().missions.find((m: any) => m.id === activeMissionId);
        const rawTasks = Object.values(currentMission?.manifestState?.tasks || {}) as any[];
        const unfinished = rawTasks.filter((t) => {
            const st = String(t?.status || '').toLowerCase();
            return st !== 'done' && st !== 'completed' && st !== 'complete';
        });

        const carryoverNote =
            unfinished.length > 0
                ? `\n\n[UNFINISHED TASKS TO PRESERVE & COMPLETE — DO NOT FORGET]:\n${unfinished
                      .map((t, i) => `${i + 1}. ${t?.title || t?.name || t?.description || t?.id || 'Task'} (status: ${t?.status || 'pending'})`)
                      .join('\n')}`
                : '';

        const timer = setTimeout(() => {
            void handleSendHqMessage(`${nextItem.text}${carryoverNote}`);
        }, 120);
        return () => clearTimeout(timer);
    }, [isSending, activeMissionId, queuedPromptsByMission]);
    const [isRecording, setIsRecording] = useState(false);
    const [selectedWorkspace, setSelectedWorkspace] = useState('General');
    const [expandedWorkspaces, setExpandedWorkspaces] = useState<string[]>(['General']);
    const [isResourceMonitorOpen, setIsResourceMonitorOpen] = useState(false);
    const [selectedPracticePack, setSelectedPracticePack] = useState<DomainType>(() => {
        try {
            const saved = localStorage.getItem('sutraflow_active_practice_pack') as DomainType | null;
            if (saved && saved in PRESET_PROFILES) return saved;
        } catch {}
        return 'custom';
    });
    const [showPracticeDropdown, setShowPracticeDropdown] = useState(false);
    const activePracticeProfile = PRESET_PROFILES[selectedPracticePack] || PRESET_PROFILES.custom;
    const practiceOrder: DomainType[] = [
        'custom',
        'business_ops',
        'coding',
        'accounting',
        'medical',
        'biotech',
        'architecture',
        'real_estate',
        'legal',
    ];

    const [pendingImages, setPendingImages] = useState<Array<{ name: string; mimeType: string; dataUrl: string }>>([]);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleAddPendingImage = (img: { name: string; mimeType: string; dataUrl: string }) => {
        setPendingImages(prev => [...prev.slice(-3), img]);
    };

    const handleRemovePendingImage = (idx: number) => {
        setPendingImages(prev => prev.filter((_, i) => i !== idx));
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            console.log(`📁 HQ Upload: Processing ${files.length} files...`);
            for (let i = 0; i < files.length; i++) {
                const f = files[i];
                if (f.type && f.type.startsWith('image/')) {
                    const dataUrl = await new Promise<string>((resolve) => {
                        const reader = new FileReader();
                        reader.onload = () => resolve(String(reader.result || ''));
                        reader.readAsDataURL(f);
                    });
                    if (dataUrl) {
                        handleAddPendingImage({ name: f.name, mimeType: f.type, dataUrl });
                    }
                } else {
                    await fileHandlingService.processFile(f);
                }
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
        let kbRefreshTimer: ReturnType<typeof setTimeout> | null = null;
        let driveSyncTimer: ReturnType<typeof setTimeout> | null = null;

        const scheduleKbRefresh = () => {
            if (kbRefreshTimer) clearTimeout(kbRefreshTimer);
            kbRefreshTimer = setTimeout(() => {
                kbRefreshTimer = null;
                void loadDocuments();
            }, 350);
        };

        const scheduleDriveSync = () => {
            if (driveSyncTimer) clearTimeout(driveSyncTimer);
            driveSyncTimer = setTimeout(() => {
                driveSyncTimer = null;
                void useRoutineStore.getState().syncFromDisk();
                import('../store/attachedDriveStore')
                    .then(({ useAttachedDriveStore }) => useAttachedDriveStore.getState().refreshGeneratedDocs())
                    .catch(() => {});
            }, 350);
        };

        const handleCreateCanvas = async (event: Event) => {
            const customEvent = event as CustomEvent;
            if (customEvent.detail) {
                console.log('📡 HQ UI received canvas creation event:', customEvent.detail);
                const detail = customEvent.detail;

                // 1. Debounced KB refresh (batches parallel write_to_file bursts into 1 load)
                scheduleKbRefresh();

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
            scheduleKbRefresh();
            scheduleDriveSync();
        };

        const handleFileSync = () => {
            scheduleDriveSync();
        };

        const handleOpenArtifact = async (event: Event) => {
            const detail = (event as CustomEvent)?.detail || {};
            const requestedPath = String(detail.path || detail.id || '').trim();
            const requestedTitle = String(detail.title || requestedPath.split(/[\\/]/).pop() || 'Artifact Document').trim();
            if (!requestedPath) return;

            // 1. Resolve file content from memory tabs, KB, or live disk
            let resolvedPath = requestedPath;
            let resolvedContent: string | undefined = typeof detail.content === 'string' ? detail.content : undefined;

            if (!resolvedContent) {
                const existingTab = viewportTabs.find(t =>
                    t.id === requestedPath ||
                    t.title?.toLowerCase() === requestedTitle.toLowerCase()
                );
                if (existingTab?.content) {
                    resolvedPath = existingTab.id;
                    resolvedContent = existingTab.content;
                }
            }

            if (!resolvedContent) {
                try {
                    const doc = await resolveAttachedViewportFile(requestedPath, activeMission?.title);
                    if (doc) {
                        resolvedPath = doc.metadata?.source || doc.id || requestedPath;
                        resolvedContent = doc.content;
                    }
                } catch {}
            }

            // 2. Open immediately in the right-hand Artifact Viewport
            openViewportTab(resolvedPath, requestedTitle, 'document', resolvedContent);

            // 3. Open the left Drives & Vaults panel, refresh tree, and reveal/highlight the file on its drive
            setIsSidebarMinimized(false);
            setSidebarTab('knowledge');
            try {
                const { useAttachedDriveStore } = await import('../store/attachedDriveStore');
                await useAttachedDriveStore.getState().refreshGeneratedDocs();
            } catch {}
            setTimeout(() => {
                window.dispatchEvent(new CustomEvent('sutraflow:reveal-in-drive', {
                    detail: {
                        path: resolvedPath,
                        requestedPath,
                        name: requestedTitle
                    }
                }));
            }, 80);
        };

        window.addEventListener('sutraflow:create-canvas', handleCreateCanvas as EventListener);
        window.addEventListener('genieflow:create-canvas', handleCreateCanvas as EventListener);
        window.addEventListener('sutraflow:update-canvas', handleUpdateCanvas as EventListener);
        window.addEventListener('sutraflow:file-written', handleFileSync as EventListener);
        window.addEventListener('sutraflow:file-modified', handleFileSync as EventListener);
        window.addEventListener('sutraflow:open-artifact', handleOpenArtifact as EventListener);

        return () => {
            if (kbRefreshTimer) clearTimeout(kbRefreshTimer);
            if (driveSyncTimer) clearTimeout(driveSyncTimer);
            window.removeEventListener('sutraflow:create-canvas', handleCreateCanvas as EventListener);
            window.removeEventListener('genieflow:create-canvas', handleCreateCanvas as EventListener);
            window.removeEventListener('sutraflow:update-canvas', handleUpdateCanvas as EventListener);
            window.removeEventListener('sutraflow:file-written', handleFileSync as EventListener);
            window.removeEventListener('sutraflow:file-modified', handleFileSync as EventListener);
            window.removeEventListener('sutraflow:open-artifact', handleOpenArtifact as EventListener);
        };
    }, [loadDocuments, openViewportTab, viewportTabs, activeMission]);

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

    const handleSendHqMessage = async (
        customMessage?: string,
        overrideOptions?: {
            provider?: 'auto' | 'local' | 'nvidia' | 'gemini' | 'groq' | 'claude' | 'antigravity';
            model?: string;
            backgroundRoutine?: boolean;
            dedicatedMissionTitle?: string;
            onComplete?: (responseText: string, missionId: string) => void;
            onFinally?: () => void;
        }
    ) => {
        const inputToSend = customMessage || hqChatInput;
        if (!inputToSend.trim()) {
            overrideOptions?.onFinally?.();
            return;
        }

        const isBackgroundRoutine = Boolean(overrideOptions?.backgroundRoutine);

        // 🛡️ SENTINEL SECURITY SCAN (Immediate Feedback)
        // Allow parallel missions: only guard if the SAME active mission is already running
        if (!isBackgroundRoutine && !overrideOptions?.dedicatedMissionTitle && activeMissionId && runningMissionIds.includes(activeMissionId)) {
            return;
        }

        try {
            const { Guardrails } = await import('../cortex/Guardrails');
            const securityResult: any = await Guardrails.scanInput(inputToSend);
            if (securityResult?.blocked) {
                alert(`⚠️ SECURITY BLOCK: ${securityResult.reason}\n\nYour request has been intercepted for safety.`);
                overrideOptions?.onFinally?.();
                return;
            }
        } catch (e) {
            console.warn('🛡️ Sentinel bypassed in UI');
        }

        let missionIdToUse: string | null = overrideOptions?.dedicatedMissionTitle ? null : activeMissionId;
        if (!missionIdToUse) {
            const existingDedicated = overrideOptions?.dedicatedMissionTitle
                ? missions.find((m: any) => m.title === overrideOptions.dedicatedMissionTitle)
                : null;
            if (existingDedicated) {
                missionIdToUse = existingDedicated.id;
            } else {
                // Start a dedicated Mission flow (do NOT hijack activeMissionId for background routines)
                missionIdToUse = addMission({
                    title: overrideOptions?.dedicatedMissionTitle || 'Quick Command Mission',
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
                }, { activate: !isBackgroundRoutine });
            }
            if (!isBackgroundRoutine && missionIdToUse) {
                setActiveMission(missionIdToUse);
            }
        }

        if (!customMessage) {
            setHqChatInput('');
        }

        // Add user message to mission view and persist to disk transcript
        startMissionRun(missionIdToUse);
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
            const currentMission = useHQStore.getState().missions.find((m: any) => m.id === missionIdToUse);
            const localContext = await gatherHqLocalDiskGrounding(
                inputToSend,
                currentMission?.pinnedItems || [],
                isBackgroundRoutine ? undefined : openViewportTab,
                currentMission?.goal || currentMission?.title
            );
            // Execute using active AI model (Nebius / RTX 4090 / Gemini)
            const aiFactory = AIServiceFactory.getInstance();
            const systemPrompt = `You are ${BRAND_CONFIG.name} (${BRAND_CONFIG.webName}), a universal, industry-agnostic autonomous operating system and pair-programming intelligence.
Your domain persona, rules, standards, and workflows are layered dynamically from the user's active Brain/Vault Markdown files (BUSINESS.md, AGENTS.md, RULES.md, VAULT_MANIFEST.md, and .agents/skills/*/SKILL.md) provided below — completely decoupled from the underlying AI model so models can be swapped freely without losing context.
You operate with thoroughness, zero sycophancy, and empirical verification.
You have direct read visibility into the user's active Brain, Memory Vault, and attached workspace folders.
NEVER ask the user to run bash or dir commands to locate files that are already attached below. If records are provided below, audit and cite them directly.
When the user creates or grows a new Brain, interview them concisely, tailor BUSINESS.md, AGENTS.md, RULES.md, and SKILL.md modules to their specific industry, and never inject unrelated domain jargon from other industries.
When asked to create scripts, dashboards, calculations, or templates:
- Provide production-grade, functional code inside standard code blocks (\`\`\`python, \`\`\`html, \`\`\`markdown, etc.).
- Include a top-line comment specifying the filename (e.g. # filename.py or <!-- dashboard.html -->).
- Artifacts are automatically written to the active mission/workspace output directory.
${localContext ? `\nACTIVE BRAIN & WORKSPACE GROUNDING:\n${localContext}` : ''}`;

            let response: string;
            const hasNebiusKey = !!nvidiaBuild.getApiKey();
            const envCfg = getEnv();
            const hasGeminiKey = !!(
                (envCfg.geminiApiKey && !envCfg.geminiApiKey.includes('PLACEHOLDER')) ||
                (typeof localStorage !== 'undefined' && (localStorage.getItem('gemini_api_key') || localStorage.getItem('VITE_GEMINI_API_KEY')))
            );
            const hasClaudeKey = !!resolveAnthropicApiKey();
            const activeProv = (typeof localStorage !== 'undefined'
                ? (localStorage.getItem('genieflow_ai_provider') || localStorage.getItem('ai_provider') || '')
                : '').toLowerCase();
            const isLocalProv = activeProv === 'private' || activeProv === 'local' || activeProv === 'ollama';
            const mid = missionIdToUse as string;
            const imagesToSend = pendingImages.length > 0 ? [...pendingImages] : undefined;
            if (pendingImages.length > 0) setPendingImages([]);

            if (hasNebiusKey || hasGeminiKey || hasClaudeKey || isLocalProv) {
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
                    const last = trace[trace.length - 1];
                    const isStreamingUpdate =
                        step.kind === 'thought' &&
                        last?.kind === 'thought' &&
                        last.turn === step.turn &&
                        !String(step.text || '').startsWith('🏠') &&
                        !String(step.text || '').startsWith('⚡') &&
                        !String(step.text || '').startsWith('✨') &&
                        !String(step.text || '').startsWith('🟠') &&
                        !String(last.text || '').startsWith('🏠') &&
                        !String(last.text || '').startsWith('⚡') &&
                        !String(last.text || '').startsWith('✨') &&
                        !String(last.text || '').startsWith('🟠');

                    if (isStreamingUpdate) {
                        trace[trace.length - 1] = { ...last, text: step.text, at: Date.now() };
                    } else {
                        trace.push({ ...step, id: `T${trace.length}`, at: Date.now() });
                    }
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

                // Collect prior conversation turns from this mission so follow-ups & post-reload Continue/Synthesize NEVER lose context
                const latestMission = useHQStore.getState().missions.find((m: any) => m.id === mid);
                const rawHistory = Array.isArray(latestMission?.history) ? latestMission.history : [];
                // Exclude the brand-new trace card and the brand-new user message we just pushed
                const priorHistory = rawHistory
                    .filter((m: any) =>
                        m.id !== traceMsgId &&
                        (m.role === 'user' || m.role === 'assistant') &&
                        m.content &&
                        !m.metadata?.trace &&
                        !String(m.content).startsWith('🔍 Execution trace')
                    )
                    .slice(0, -1)
                    .slice(-12)
                    .map((m: any) => ({
                        role: m.role as 'user' | 'assistant',
                        content: String(m.content).length > 4500
                            ? `${String(m.content).slice(0, 4500)}\n...[truncated]`
                            : String(m.content)
                    }));

                const isControlDirective =
                    inputToSend.trim().startsWith('[CONTINUE_EXECUTION]') ||
                    inputToSend.trim().startsWith('[SYNTHESIZE_NOW]');

                response = await sovereignAgentOrchestrator.executeMission(
                    isControlDirective
                        ? inputToSend.trim()
                        : `${inputToSend}${localContext ? `\n\nVERIFIED DISK GROUNDING:\n${localContext}` : ''}`,
                    {
                        provider: overrideOptions?.provider,
                        model: overrideOptions?.model,
                        maxTurns: 50,
                        missionId: mid,
                        isSubagent: isBackgroundRoutine,
                        conversationHistory: priorHistory,
                        attachments: imagesToSend,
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
                // Strip any final-turn streamed thought that duplicates the final response card rendered below
                const normResp = (response || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim();
                const cleanedTrace = trace.filter((step, idx) => {
                    if (step.kind !== 'thought' || !step.text) return true;
                    const hasLaterTool = trace.slice(idx + 1).some(s => s.kind === 'tool_call' || s.kind === 'tool_result');
                    if (hasLaterTool) return true;
                    const normStep = step.text.replace(/\s+/g, ' ').trim();
                    if (!normStep || !normResp) return true;
                    if (normResp === normStep || normResp.startsWith(normStep.slice(0, Math.min(120, normStep.length))) || normStep.endsWith(normResp.slice(-Math.min(120, normResp.length)))) {
                        return false;
                    }
                    return true;
                });
                updateMissionMessage(mid, traceMsgId, {
                    metadata: { trace: cleanedTrace, traceStatus: cleanedTrace.some(t => t.kind === 'error') ? 'error' : 'complete' }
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
            overrideOptions?.onComplete?.(response, mid);

            // Persist assistant response and auto-extract code artifacts to disk
            missionPersistence.recordStep(missionIdToUse, {
                role: 'assistant',
                content: response,
                agentName: 'SutraFlow Sovereign AI'
            }).catch(err => console.warn('Transcript write warning:', err));

            // Keep chat uncluttered: never auto-pop-out plain text replies into the right Viewport
            // (users can click "Pop Out" on any message, and real files written via write_to_file open on demand).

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
            if (missionIdToUse) {
                finishMissionRun(missionIdToUse);
            }
            overrideOptions?.onFinally?.();
        }
    };

    const handleStopHqMission = () => {
        sovereignAgentOrchestrator.abortMission();
        if (activeMissionId) {
            finishMissionRun(activeMissionId);
        }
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
                runningRoutineIds={runningRoutineIds}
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
            <main className="flex-1 flex flex-col min-w-0 min-h-0 h-full overflow-hidden bg-[#F3F5F8] dark:bg-[#090B11] relative transition-colors duration-500">
                {/* 🛰️ UNIFIED SINGLE-BAR COMMAND HEADER */}
                <header className="h-12 shrink-0 px-4 flex items-center justify-between gap-2 border-b border-slate-200/70 dark:border-white/[0.05] bg-white/90 dark:bg-black/40 backdrop-blur-2xl sticky top-0 z-40">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-7 w-7 bg-gradient-to-br from-blue-600 to-blue-900 rounded-lg flex items-center justify-center shadow-sm ring-1 ring-blue-400/30 shrink-0">
                            <Brain className="h-4 w-4 text-white" />
                        </div>
                        <span className="text-sm font-black tracking-tight text-slate-900 dark:text-white uppercase whitespace-nowrap shrink-0">Agent HQ</span>
                        {activeMission?.goal && activeMission.goal !== 'INITIALIZED' && (
                            <span className="hidden lg:inline-block text-xs font-medium text-slate-400 dark:text-slate-500 truncate max-w-[320px] border-l border-slate-200 dark:border-white/10 pl-3">
                                {activeMission.goal}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        {/* Universal Practice Pack Dropdown (Defaults to Custom — not law-only) */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setShowPracticeDropdown((v) => !v)}
                                className="h-7 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 sutra-silver-create shimmer-button-energy hover:brightness-105 transition cursor-pointer whitespace-nowrap"
                                title="Switch active domain / practice pack"
                            >
                                <Briefcase className="h-3 w-3 text-blue-600 dark:text-blue-400 shrink-0" />
                                <span className="max-w-[160px] truncate">{activePracticeProfile.title}</span>
                                <ChevronDown className="h-3 w-3 text-slate-500 shrink-0" />
                            </button>

                            {showPracticeDropdown && (
                                <div className="absolute right-0 mt-1.5 w-80 max-w-[calc(100vw-2rem)] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 z-50 max-h-[70vh] overflow-y-auto">
                                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 mb-1">
                                        Practice &amp; Domain Pack
                                    </div>
                                    {practiceOrder.map((key) => {
                                        const prof = PRESET_PROFILES[key];
                                        const isActive = key === selectedPracticePack;
                                        return (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => {
                                                    setSelectedPracticePack(key);
                                                    setShowPracticeDropdown(false);
                                                    try {
                                                        localStorage.setItem('sutraflow_active_practice_pack', key);
                                                    } catch {}
                                                }}
                                                className={cn(
                                                    'w-full flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition cursor-pointer',
                                                    isActive
                                                        ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                                                        : 'hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-800 dark:text-slate-200'
                                                )}
                                            >
                                                <div className="min-w-0">
                                                    <div className="text-xs font-semibold truncate">{prof.title}</div>
                                                    <div className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                                                        {prof.subtitle}
                                                    </div>
                                                </div>
                                                {isActive && <Check className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleStartNewMission()}
                            className="h-7 text-xs font-bold px-2.5 gap-1.5 whitespace-nowrap rounded-lg bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-white/10 transition-all cursor-pointer"
                        >
                            <Plus className="h-3 w-3" /> New Chat
                        </Button>
                    </div>
                </header>

                {/* Side-by-Side Workspace Row: Chat + Footer on Left, Resizable Artifact Viewport on Right */}
                <div className="flex-1 min-h-0 relative flex flex-row overflow-hidden">
                <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
                {/* Sovereign Workspace Viewport */}
                <div className="flex-1 min-h-0 relative group/viewport flex flex-col h-full overflow-hidden">
                    {activeMission ? (
                        <MissionView
                            mission={activeMission}
                            onTaskClick={(id) => openViewportTab(id)}
                            onContinueMission={(directive) => handleSendHqMessage(directive)}
                            isSending={isSending}
                        />
                    ) : (
                        <div className="h-full overflow-y-auto custom-scrollbar flex flex-col items-center justify-start px-4 py-3 sm:px-6 sm:py-4 text-center">
                            <div className="w-full max-w-4xl mx-auto space-y-4 pb-2">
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

                {/* Global Command Hub (Footer) — stays strictly inside left chat pane so Send never clips */}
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
                            pendingImages={pendingImages}
                            onAddPendingImage={handleAddPendingImage}
                            onRemovePendingImage={handleRemovePendingImage}
                            queuedPrompts={activeQueuedPrompts}
                            onStagePrompt={handleStagePrompt}
                            onRemoveQueuedPrompt={handleRemoveQueuedPrompt}
                            onEditQueuedPrompt={handleEditQueuedPrompt}
                            onOpenDrivesVaults={() => {
                                setIsSidebarMinimized(false);
                                setSidebarTab('knowledge');
                            }}
                        />
                    );
                })()}
                </div>

                {/* HUD Viewport (Side-by-Side Resizable Pane) */}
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
                            const activeTabTitle = activeCanvasData?.title || activeDocument?.title || viewportTabs.find(t => t.id === activeViewportFile)?.title || '';
                            const isHtmlDoc =
                                /\.html?$/i.test(activeTabTitle) ||
                                /\.html?$/i.test(String(activeViewportFile || '')) ||
                                /^\s*<!doctype\s+html/i.test(cleanContent) ||
                                /^\s*<html[\s>]/i.test(cleanContent);

                            if (isHtmlDoc && cleanContent) {
                                const handlePopOutHtml = () => {
                                    const blob = new Blob([cleanContent], { type: 'text/html;charset=utf-8' });
                                    const url = URL.createObjectURL(blob);
                                    window.open(url, '_blank', 'noopener,noreferrer,width=1280,height=820');
                                };
                                return (
                                    <div className="flex flex-col h-full w-full">
                                        <div className="px-3 py-1.5 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 flex items-center justify-between gap-2 shrink-0">
                                            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-white/5 p-0.5 text-[11px] font-semibold">
                                                <button
                                                    type="button"
                                                    onClick={() => setHtmlPreviewMode('preview')}
                                                    className={cn(
                                                        'px-2.5 py-1 rounded-md transition cursor-pointer',
                                                        htmlPreviewMode === 'preview'
                                                            ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-2xs'
                                                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                                                    )}
                                                >
                                                    Live Preview
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setHtmlPreviewMode('code')}
                                                    className={cn(
                                                        'px-2.5 py-1 rounded-md transition cursor-pointer',
                                                        htmlPreviewMode === 'code'
                                                            ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-2xs'
                                                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                                                    )}
                                                >
                                                    Source Code
                                                </button>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={handlePopOutHtml}
                                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-blue-600 text-slate-700 hover:text-white dark:bg-white/10 dark:text-slate-200 transition cursor-pointer"
                                                title="Detach into a separate window (drag to second monitor)"
                                            >
                                                ↗ Pop Out Window
                                            </button>
                                        </div>
                                        {htmlPreviewMode === 'preview' ? (
                                            <iframe
                                                title={activeTabTitle || 'HTML Live Preview'}
                                                srcDoc={cleanContent}
                                                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                                                className="flex-1 w-full h-full border-0 bg-white"
                                            />
                                        ) : (
                                            <pre className="flex-1 overflow-auto p-4 text-xs font-mono text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 whitespace-pre-wrap break-words">
                                                {cleanContent}
                                            </pre>
                                        )}
                                    </div>
                                );
                            }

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

                            // Built-in Media Player for Video, Audio, Images & PDFs clicked from Drives & Vaults
                            const mediaCandidatePath = String(
                                activeCanvasData?.path ||
                                activeDocument?.metadata?.source ||
                                (activeViewportFile && /[\\/]|^[a-zA-Z]:/.test(activeViewportFile) ? activeViewportFile : '')
                            ).trim();
                            const mediaStreamUrl = mediaCandidatePath
                                ? `/api/fs/read-binary?path=${encodeURIComponent(mediaCandidatePath)}`
                                : '';
                            if (mediaCandidatePath && /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(mediaCandidatePath)) {
                                const fmtSec = (sec: number | null) => {
                                    if (sec === null || !Number.isFinite(sec)) return '--:--';
                                    const m = Math.floor(sec / 60);
                                    const s = (sec % 60).toFixed(1).padStart(4, '0');
                                    return `${m}:${s}`;
                                };
                                const fileName = mediaCandidatePath.split(/[\\/]/).pop() || 'video.mp4';
                                const triggerVideoPrompt = (prompt: string) => {
                                    setHqChatInput(prompt);
                                    handleSendHqMessage(undefined, prompt);
                                };
                                return (
                                    <div className="flex flex-col h-full w-full bg-slate-950 p-4 gap-3 overflow-y-auto">
                                        <div className="flex-1 min-h-[240px] flex items-center justify-center overflow-hidden rounded-2xl bg-black border border-white/10">
                                            <video
                                                ref={viewportVideoRef}
                                                key={mediaCandidatePath}
                                                src={mediaStreamUrl}
                                                controls
                                                playsInline
                                                preload="metadata"
                                                onLoadedMetadata={() => {
                                                    setSnipInSec(null);
                                                    setSnipOutSec(null);
                                                }}
                                                className="w-full h-full max-h-[62vh] object-contain"
                                            />
                                        </div>

                                        {/* Quick Snip & Smart Snip Local GPU Studio Bar */}
                                        <div className="rounded-2xl bg-slate-900/95 border border-white/10 p-3 space-y-2.5 shrink-0">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const t = viewportVideoRef.current?.currentTime ?? 0;
                                                            setSnipInSec(Number(t.toFixed(1)));
                                                        }}
                                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white/10 hover:bg-indigo-600 text-white transition cursor-pointer"
                                                        title="Mark clip start at current playhead"
                                                    >
                                                        [ Set In: {fmtSec(snipInSec)}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const t = viewportVideoRef.current?.currentTime ?? 0;
                                                            setSnipOutSec(Number(t.toFixed(1)));
                                                        }}
                                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white/10 hover:bg-indigo-600 text-white transition cursor-pointer"
                                                        title="Mark clip end at current playhead"
                                                    >
                                                        Set Out: {fmtSec(snipOutSec)} ]
                                                    </button>
                                                    {(snipInSec !== null || snipOutSec !== null) && (
                                                        <button
                                                            type="button"
                                                            onClick={() => { setSnipInSec(null); setSnipOutSec(null); }}
                                                            className="px-2 py-1 rounded-lg text-[11px] text-slate-400 hover:text-white cursor-pointer"
                                                        >
                                                            Reset
                                                        </button>
                                                    )}
                                                </div>
                                                <a
                                                    href={mediaStreamUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-[11px] text-sky-400 hover:underline font-semibold shrink-0"
                                                >
                                                    ↗ Pop Out
                                                </a>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const rangeTxt =
                                                            snipInSec !== null || snipOutSec !== null
                                                                ? `from ${snipInSec ?? 0}s to ${snipOutSec !== null ? `${snipOutSec}s` : 'end'}`
                                                                : 'trimmed cleanly (removing start/end popups)';
                                                        triggerVideoPrompt(
                                                            `Render a 9:16 vertical Short from "${mediaCandidatePath}" (${fileName}): snip ${rangeTxt}, crop top/bottom browser bars, add bold timed 2-line captions + CTA pill, and export locally at 1080x1920.`
                                                        );
                                                    }}
                                                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs transition cursor-pointer"
                                                >
                                                    ✂️ Snip → 9:16 Short (Local GPU)
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        triggerVideoPrompt(
                                                            `Inspect "${mediaCandidatePath}" (${fileName}) locally to read its real duration and scenes, then propose the top 3-5 viral snip windows (exact In -> Out timestamps, 0-3s hook text, timed 2-line captions, and CTA keyword) based on what is actually in the video.`
                                                        );
                                                    }}
                                                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition cursor-pointer"
                                                >
                                                    ✨ Smart Snip Suggestions
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        triggerVideoPrompt(
                                                            `Extract a clean .mp3 audio track from "${mediaCandidatePath}" locally and save it beside the video.`
                                                        );
                                                    }}
                                                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-slate-200 transition cursor-pointer"
                                                >
                                                    🎵 Extract MP3
                                                </button>
                                            </div>
                                            <p className="text-[10px] font-mono text-slate-500 truncate">{mediaCandidatePath}</p>
                                        </div>
                                    </div>
                                );
                            }
                            if (mediaCandidatePath && /\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(mediaCandidatePath)) {
                                return (
                                    <div className="flex flex-col items-center justify-center h-full w-full bg-slate-50 dark:bg-slate-950 p-8 gap-4">
                                        <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate max-w-full">
                                            {mediaCandidatePath.split(/[\\/]/).pop()}
                                        </p>
                                        <audio key={mediaCandidatePath} src={mediaStreamUrl} controls preload="metadata" className="w-full max-w-md" />
                                        <p className="text-[11px] font-mono text-slate-400 truncate max-w-full">{mediaCandidatePath}</p>
                                    </div>
                                );
                            }
                            if (mediaCandidatePath && /\.(png|jpg|jpeg|gif|webp|svg)$/i.test(mediaCandidatePath)) {
                                return (
                                    <div className="flex items-center justify-center h-full w-full bg-slate-100 dark:bg-slate-950 p-4 overflow-auto">
                                        <img
                                            key={mediaCandidatePath}
                                            src={mediaStreamUrl}
                                            alt={mediaCandidatePath.split(/[\\/]/).pop() || 'Image'}
                                            className="max-w-full max-h-full object-contain rounded-xl shadow-md"
                                        />
                                    </div>
                                );
                            }
                            if (mediaCandidatePath && /\.pdf$/i.test(mediaCandidatePath)) {
                                return (
                                    <iframe
                                        key={mediaCandidatePath}
                                        src={mediaStreamUrl}
                                        title={mediaCandidatePath.split(/[\\/]/).pop() || 'PDF Preview'}
                                        className="w-full h-full border-0 bg-white"
                                    />
                                );
                            }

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
                </div>
            </main>
        </div>
    );
};
export default GenieFlowHQPage;
