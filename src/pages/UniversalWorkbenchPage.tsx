import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DomainProfile,
  DomainType,
  PRESET_PROFILES
} from '../services/ai/UniversalDomainOperator';
import { AnalystAuditReport } from '../services/ai/ForensicAnalystLinter';
import { exportMarkdownToDocx } from '../utils/docxExportUtil';
import { nvidiaBuild } from '../services/ai/NvidiaBuildService';
import { getCurrentAIProvider } from '../services/ai/aiServiceFactory';
import { toast } from 'sonner';
import { useActiveContext } from '../hooks/useActiveContext';
import { AgenticToolRegistry, Tool } from '../services/agents/ToolRegistry';
import { useAttachedDriveStore } from '../store/attachedDriveStore';
import { useReviewQueueStore } from '../store/reviewQueueStore';
import { sovereignFs } from '../services/fs/sovereignFsBridge';
import { GenieDriveTree } from '../components/geniedrive/GenieDriveTree';
import { LayoutMode, MessageSuggestion, ThoughtTraceStep, RightTab } from '../components/workbench/types';
import { WorkbenchHeader } from '../components/workbench/WorkbenchHeader';
import { WorkbenchDriveDrawer } from '../components/workbench/WorkbenchDriveDrawer';
import { WorkbenchChatFeed } from '../components/workbench/WorkbenchChatFeed';
import { WorkbenchPromptInput } from '../components/workbench/WorkbenchPromptInput';
import { WorkbenchDeliverablePane } from '../components/workbench/WorkbenchDeliverablePane';
import { DynamicWorkflowCarousel } from '../components/workbench/DynamicWorkflowCarousel';
import { NewWorkflowModal } from '../components/workbench/NewWorkflowModal';
import { BrainGenesisModal, loadSavedWorkspaces, SavedClientWorkspace } from '../components/workbench/BrainGenesisModal';
import { WorkflowItem, extractLiveFollowUpActions } from '../components/workbench/workflowData';
import { SYNTHETIC_DEMO_RECORD_TEXT, SYNTHETIC_DEMO_OBJECTIVE } from '../data/demo/syntheticDemoCase';
import { WorkbenchSessionHistoryDrawer } from '../components/workbench/WorkbenchSessionHistoryDrawer';
import { useWorkbenchSessions } from './UniversalWorkbench/useWorkbenchSessions';
import {
  handleManifestIntent,
  handleDocxIntent,
  handleFolderCreationIntent,
  handleConversationalQA,
  handleSovereignReActExecution,
  IntentContext
} from '../services/workbench/workbenchIntentRouter';

// Module-level registry so Workbench runs survive page navigation & support instant Stop
const activeWorkbenchRuns = new Map<
  string,
  {
    cancelled: boolean;
    reviewId: string;
    assistantMsgId: string;
    title: string;
    workspace: string;
    latestDeliverable?: string;
    latestDiskPath?: string;
  }
>();

function persistWorkbenchSessionOutcomeToStorage(
  sessionId: string,
  assistantMsgId: string,
  patch: {
    userMsg?: any;
    assistantContent?: string;
    deliverableOutput?: string;
    thoughtDuration?: string;
    thoughtSteps?: ThoughtTraceStep[];
    artifacts?: any[];
    auditScore?: number;
  }
) {
  try {
    const raw = localStorage.getItem('sutraflow_workbench_sessions');
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    const idx = parsed.findIndex((s: any) => s.id === sessionId);
    if (idx === -1) return;
    const sess = { ...parsed[idx] };
    const msgs = Array.isArray(sess.messages) ? [...sess.messages] : [];
    if (patch.userMsg && !msgs.some((m: any) => m.id === patch.userMsg.id)) {
      msgs.push(patch.userMsg);
    }
    const existingIdx = msgs.findIndex((m: any) => m.id === assistantMsgId);
    if (patch.assistantContent !== undefined) {
      const updatedAssistant = {
        ...(existingIdx >= 0 ? msgs[existingIdx] : { id: assistantMsgId, role: 'assistant', timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }),
        content: patch.assistantContent,
        isStreaming: false,
        ...(patch.thoughtDuration ? { thoughtDuration: patch.thoughtDuration } : {}),
        ...(patch.thoughtSteps ? { thoughtSteps: patch.thoughtSteps } : {}),
        ...(patch.artifacts ? { artifacts: patch.artifacts } : {}),
        ...(patch.auditScore !== undefined ? { auditScore: patch.auditScore } : {})
      };
      if (existingIdx >= 0) msgs[existingIdx] = updatedAssistant;
      else msgs.push(updatedAssistant);
    }
    sess.messages = msgs;
    const finalDeliv = patch.deliverableOutput || (patch.assistantContent && patch.assistantContent.length > 250 ? patch.assistantContent : '');
    if (finalDeliv) {
      sess.generatedOutput = finalDeliv;
      if (Array.isArray(sess.artifacts) && sess.artifacts.length > 0) {
        sess.artifacts = [{ ...sess.artifacts[0], content: finalDeliv }, ...sess.artifacts.slice(1)];
      } else {
        sess.artifacts = [{ id: 'doc-primary', title: 'Deliverable', content: finalDeliv, timestamp: 'Active' }];
      }
    }
    sess.updatedAt = Date.now();
    parsed[idx] = sess;
    localStorage.setItem('sutraflow_workbench_sessions', JSON.stringify(parsed));
  } catch {}
}

export const UniversalWorkbenchPage: React.FC = () => {
  const navigate = useNavigate();
  const { setActiveContext: setActiveGlobalContext, setActiveDocument } = useActiveContext();

  const [profiles, setProfiles] = useState<Record<DomainType, DomainProfile>>(PRESET_PROFILES);
  const [showDomainDropdown, setShowDomainDropdown] = useState<boolean>(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState<boolean>(false);
  const [showEngineDropdown, setShowEngineDropdown] = useState<boolean>(false);

  // Modular Multi-Session & Parallel Background Runner Hook
  const {
    sessions,
    setSessions,
    activeSessionId,
    runningSessionIds,
    activeDomainType,
    setActiveDomainType,
    messages,
    setMessages,
    generatedOutput,
    setGeneratedOutput,
    sessionArtifacts,
    setSessionArtifacts,
    activeArtifactId,
    setActiveArtifactId,
    liveThoughtSteps,
    setLiveThoughtSteps,
    attachedFileName,
    setAttachedFileName,
    evidenceText,
    setEvidenceText,
    notepadText,
    setNotepadText,
    handleSelectSession,
    handleCreateSession,
    markSessionRunning,
    updateSessionData
  } = useWorkbenchSessions(profiles);

  const activeProfile = profiles[activeDomainType] || PRESET_PROFILES.legal;

  // Active Pane Tab State
  const [activeRightTab, setActiveRightTab] = useState<RightTab>('deliverable');
  const [isProcessing, setIsProcessing] = useState<boolean>(() => activeWorkbenchRuns.has(activeSessionId));
  const [progressStep, setProgressStep] = useState<string>('');
  const [savedDiskPath, setSavedDiskPath] = useState<string>('');
  const [auditReport, setAuditReport] = useState<AnalystAuditReport | null>(null);

  // Sync running indicator when switching sessions or returning to Workbench from another page
  useEffect(() => {
    setIsProcessing(activeWorkbenchRuns.has(activeSessionId));
  }, [activeSessionId]);

  // Honor Jump-to-Thread requests from Dashboard Review Queue
  useEffect(() => {
    try {
      const targetSession = sessionStorage.getItem('sutraflow_target_workbench_session');
      if (targetSession) {
        sessionStorage.removeItem('sutraflow_target_workbench_session');
        handleSelectSession(targetSession);
      }
    } catch {}
  }, [handleSelectSession]);
  const [chatInput, setChatInput] = useState<string>(() => {
    try {
      const pending = sessionStorage.getItem('sutraflow_pending_workbench_prompt');
      if (pending) {
        sessionStorage.removeItem('sutraflow_pending_workbench_prompt');
        return pending;
      }
    } catch {}
    return '';
  });

  useEffect(() => {
    const handlePromptHandoff = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.prompt) {
        setChatInput(String(detail.prompt));
        try { sessionStorage.removeItem('sutraflow_pending_workbench_prompt'); } catch {}
      }
    };
    window.addEventListener('sutraflow:set-prompt', handlePromptHandoff);
    return () => window.removeEventListener('sutraflow:set-prompt', handlePromptHandoff);
  }, []);
  const [copied, setCopied] = useState<boolean>(false);

  // Voice Dictation
  const [isListening, setIsListening] = useState<boolean>(false);
  const recognitionRef = useRef<any>(null);
  const workbenchFileInputRef = useRef<HTMLInputElement>(null);

  const handleWorkbenchFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = (event.target?.result as string) || '';
      setAttachedFileName(file.name);
      setEvidenceText(text);
      toast.success(`Attached ${file.name}!`);
    };
    reader.readAsText(file);
    if (e.target) e.target.value = '';
  };

  // Layout & Navigation State
  const [showDrivePanel, setShowDrivePanel] = useState<boolean>(false);
  const [showAttachMenu, setShowAttachMenu] = useState<boolean>(false);
  const [showGenieDriveModal, setShowGenieDriveModal] = useState<boolean>(false);
  const [showNewWorkflowModal, setShowNewWorkflowModal] = useState<boolean>(false);
  const [showCustomModal, setShowCustomModal] = useState<boolean>(false);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string | undefined>(undefined);
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('chatOnly');
  const [savedWorkspaces, setSavedWorkspaces] = useState<SavedClientWorkspace[]>(() => loadSavedWorkspaces());
  const [leftPanelPercent, setLeftPanelPercent] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('workbench_panel_split');
      if (stored) return Number(stored) || 50;
    } catch (_e) {}
    return 50;
  });

  // Tools & Search Filter States
  const [sourceSearchTerm, setSourceSearchTerm] = useState<string>('');
  const [toolSearchTerm, setToolSearchTerm] = useState<string>('');
  const [registeredTools, setRegisteredTools] = useState<Tool[]>([]);

  // Engine & Tier (synced with consolidated ChatModelSelector)
  const [activeEngine, setActiveEngine] = useState<string>(() => {
    try {
      return localStorage.getItem('genieflow_ai_provider') || getCurrentAIProvider() || 'nvidia';
    } catch {
      return 'nvidia';
    }
  });
  const [activeNvidiaModel, setActiveNvidiaModel] = useState<string>(() => nvidiaBuild.getSelectedModel());
  const [deepLoop, setDeepLoop] = useState<boolean>(true);
  const [showWorkflowsBar, setShowWorkflowsBar] = useState<boolean>(false);
  const pinnedFiles = useAttachedDriveStore((s) => s.pinnedFiles || []);

  // Open clicked file chips directly in Workbench's right-hand Artifact Viewport
  useEffect(() => {
    const onOpenArtifact = async (e: Event) => {
      const detail = (e as CustomEvent)?.detail || {};
      const filePath = String(detail.path || '').trim();
      if (!filePath) return;
      const lower = filePath.toLowerCase();
      setSavedDiskPath(filePath);
      setActiveRightTab('deliverable');
      if (layoutMode === 'chatOnly') setLayoutMode('split');

      if (lower.endsWith('.pdf') || lower.endsWith('.docx')) {
        setGeneratedOutput(`# ${filePath.split(/[\\/]/).pop()}\n\nLoaded from \`${filePath}\`.`);
        return;
      }
      try {
        const res = await sovereignFs.readFile({ path: filePath });
        if (res?.success && typeof res.content === 'string') {
          setGeneratedOutput(res.content);
          toast.success(`Opened ${filePath.split(/[\\/]/).pop()} in Viewport`);
        } else {
          toast.error(`Could not read ${filePath}`);
        }
      } catch {
        toast.error(`Could not read ${filePath}`);
      }
    };
    window.addEventListener('sutraflow:open-artifact', onOpenArtifact as EventListener);
    return () => window.removeEventListener('sutraflow:open-artifact', onOpenArtifact as EventListener);
  }, [layoutMode]);

  useEffect(() => {
    const syncModel = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.provider) setActiveEngine(detail.provider);
      else {
        try {
          setActiveEngine(localStorage.getItem('genieflow_ai_provider') || getCurrentAIProvider() || 'nvidia');
        } catch {}
      }
      setActiveNvidiaModel(nvidiaBuild.getSelectedModel());
    };
    window.addEventListener('genieflow_model_changed', syncModel);
    return () => window.removeEventListener('genieflow_model_changed', syncModel);
  }, []);

  // Initialize Tools
  useEffect(() => {
    const tools = AgenticToolRegistry.getInstance().getAllTools();
    setRegisteredTools(tools);
  }, []);

  // Open inline chat artifact pills (e.g., PLAN.md) in the Deliverable Pane and reveal on Drive
  useEffect(() => {
    const handleOpenArtifact = async (event: Event) => {
      const detail = (event as CustomEvent)?.detail || {};
      const requestedPath = String(detail.path || detail.id || '').trim();
      const requestedTitle = String(detail.title || requestedPath.split(/[\\/]/).pop() || 'Artifact Document').trim();
      if (!requestedPath) return;

      let resolvedPath = requestedPath;
      let content = typeof detail.content === 'string' ? detail.content : '';
      if (!content) {
        try {
          const { resolveAttachedViewportFile } = await import('../services/hq/hqDiskGrounding');
          const doc = await resolveAttachedViewportFile(requestedPath);
          if (doc) {
            resolvedPath = doc.metadata?.source || doc.id || requestedPath;
            content = doc.content;
          }
        } catch {}
      }

      if (content) {
        setGeneratedOutput(content);
        setSavedDiskPath(resolvedPath);
        setActiveRightTab('deliverable');
      }
      setShowDrivePanel(true);
      try {
        await useAttachedDriveStore.getState().refreshGeneratedDocs();
      } catch {}
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('sutraflow:reveal-in-drive', {
          detail: { path: resolvedPath, requestedPath, name: requestedTitle }
        }));
      }, 100);
    };

    window.addEventListener('sutraflow:open-artifact', handleOpenArtifact as EventListener);
    return () => window.removeEventListener('sutraflow:open-artifact', handleOpenArtifact as EventListener);
  }, [setGeneratedOutput]);

  // Sync Global Context
  useEffect(() => {
    setActiveGlobalContext?.({
      type: 'workbench',
      id: activeSessionId,
      name: `${activeProfile.title} — ${activeSessionId}`
    });
  }, [activeSessionId, activeProfile, setActiveGlobalContext]);

  // Contextual Suggestion Pills Engine (Live reply-derived first, zero hardcoded repetition)
  const getDynamicSuggestions = useCallback((lastText: string, domain: string): MessageSuggestion[] => {
    const live = extractLiveFollowUpActions(lastText, '', domain);
    if (live.length > 0) {
      return live.map((a) => ({
        id: a.id,
        label: a.label,
        prompt: a.prompt,
        icon: (['zap', 'target', 'shield', 'folder', 'brain', 'scale'].includes(a.icon) ? a.icon : 'zap') as any
      }));
    }
    const lower = (lastText || '').toLowerCase();

    if (domain === 'coding' || lower.includes('typescript') || lower.includes('architecture') || lower.includes('api')) {
      return [
        { id: 'c-1', label: '⚡ Synthesize Architecture RFC', prompt: 'Draft a comprehensive System Architecture RFC with component diagrams and failure modes.', icon: 'zap' },
        { id: 'c-2', label: '📋 Generate Typed API Contract', prompt: 'Formulate a full-stack OpenAPI / TypeScript API contract specification with request/response schemas.', icon: 'target' },
        { id: 'c-3', label: '🛡️ Run OWASP Security Audit', prompt: 'Perform a strict OWASP Top 10 code security audit and generate remediated patches.', icon: 'shield' },
        { id: 'c-4', label: '🚀 Design CI/CD Pipeline Blueprint', prompt: 'Create an automated GitHub Actions CI/CD deployment pipeline with test validation.', icon: 'folder' }
      ];
    }

    if (domain === 'real_estate' || lower.includes('zoning') || lower.includes('lease') || lower.includes('property')) {
      return [
        { id: 're-1', label: '🏢 Audit Lease & Escalations', prompt: 'Conduct a forensic Lease Agreement Audit: inspect rent escalations, CAM fees, and default provisions.', icon: 'target' },
        { id: 're-2', label: '📊 Build Acquisition Pro Forma & IRR', prompt: 'Build a full Real Estate Pro Forma with NOI, DSCR, and 5-year IRR projections.', icon: 'brain' },
        { id: 're-3', label: '🗺️ Verify Municipal Zoning & Setbacks', prompt: 'Conduct a Municipal Zoning Audit: verify FAR, setback minimums, and California ADU regulations.', icon: 'shield' },
        { id: 're-4', label: '📝 Draft CAR Repair Request Form', prompt: 'Analyze physical inspection defects and compile a formal Buyer Request for Repair (Form RR).', icon: 'folder' }
      ];
    }

    if (domain === 'medical' || lower.includes('qme') || lower.includes('ime') || lower.includes('mtus') || lower.includes('wpi')) {
      return [
        { id: 'med-1', label: '🩺 Clinical Chronology & Treatment Review', prompt: 'Synthesize an itemized clinical treatment chronology across all diagnostic exams and PR-2 reports.', icon: 'brain' },
        { id: 'med-2', label: '📋 MTUS Treatment Necessity Rebuttal', prompt: 'Draft a formal clinical rebuttal under MTUS and ACOEM guidelines demonstrating medical necessity.', icon: 'shield' },
        { id: 'med-3', label: '⚖️ Forensic Apportionment Analysis', prompt: 'Extract whole person impairment (WPI) and assess substantial medical evidence on apportionment under Escobedo.', icon: 'scale' },
        { id: 'med-4', label: '💰 Audit OMFS Medical-Legal Billing', prompt: 'Audit billing codes under 8 CCR § 9795 (OMFS ML201-ML204) for fee schedule compliance.', icon: 'folder' }
      ];
    }

    if (lower.includes('wcab') || lower.includes('penalty') || lower.includes('pleading') || domain === 'legal') {
      return [
        { id: 'l-1', label: '⚖️ Draft Petition for LC § 5814 Penalties', prompt: 'Draft a formal California 28-line conformed Petition for LC § 5814 Penalties and § 5814.5 Attorney Fees based on carrier unreasonable delay.', icon: 'scale' },
        { id: 'l-2', label: '📋 Compile 15-Exhibit Conformed Master Binder', prompt: 'Recompile the complete 15-exhibit conformed master exhibit binder with bates stamps and Avruscio-grid separators.', icon: 'shield' },
        { id: 'l-3', label: '🩺 Extract QME Impairment & Apportionment', prompt: 'Perform forensic extraction of WPI impairment percentages, AMA Guides Chapter 15 ratings, and 100% industrial causation findings.', icon: 'brain' },
        { id: 'l-4', label: '📂 Sync Client Binder to Active Workspace', prompt: 'Verify all exhibits and conform pleadings with our active legal workspace records.', icon: 'folder' }
      ];
    }

    return [
      { id: 'g-1', label: '🧠 Walk Through Socratic Setup Interview', prompt: 'I want to customize this brain for my business. Walk me through the 3-step setup interview to configure our vertical, deliverables, and rules.', icon: 'brain' },
      { id: 'g-2', label: '⚡ Assemble 3 Custom Workflows', prompt: 'Proactively generate and save the top 3 high-impact workflows for this business into .agents/workflows/.', icon: 'zap' },
      { id: 'g-3', label: '🎯 Define Ideal Client Profile (ICP)', prompt: 'Detail our Ideal Client Profile, target audience pain points, and intake audit criteria.', icon: 'target' },
      { id: 'g-4', label: '📂 Mount to Sovereign Workspace', prompt: 'Verify folder architecture and mount master client files directly to the active workspace.', icon: 'folder' }
    ];
  }, []);

  // Persist Deliverable to Disk Helper
  const persistDeliverableToDisk = useCallback(async (baseName: string, content: string, explicitFileName?: string) => {
    if (!content || content.trim().length === 0) return;
    try {
      const activeFolder = attachedFileName ? attachedFileName.replace(/\.[^/.]+$/, '') : 'AI_GENERATED_DOCS';
      const cleanFileName = explicitFileName || `${baseName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40)}.md`;
      const targetPath = await sovereignWorkspace.resolvePath(activeFolder, cleanFileName);
      await sovereignFs.writeFile({ path: targetPath, content });
      setSavedDiskPath(targetPath);
    } catch (_e) {}
  }, [attachedFileName]);

  // Main Execution Dispatcher
  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = customPrompt || chatInput;
    if (!textToSend.trim() && !evidenceText) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }

    const currentSessionId = activeSessionId;
    const userMsgId = `user-${Date.now()}`;
    const userMsg: StudioMessage = {
      id: userMsgId,
      role: 'user',
      content: textToSend || `Analyze attached file: ${attachedFileName}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const assistantMsgId = `assistant-${Date.now()}`;
    const initialAssistantMsg: StudioMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isStreaming: true,
      thoughtSteps: []
    };

    setMessages((prev) => [...prev, userMsg, initialAssistantMsg]);
    setChatInput('');
    setIsProcessing(true);
    setProgressStep('Analyzing request & routing intent...');
    setLiveThoughtSteps([]);
    markSessionRunning(currentSessionId, true);

    const runTitle = (textToSend || `Analyze ${attachedFileName || 'document'}`).replace(/\s+/g, ' ').trim().slice(0, 90);
    const reviewId = useReviewQueueStore.getState().startRun({
      title: runTitle,
      workspace: activeProfile.title,
      source: 'workbench',
      sessionId: currentSessionId,
      route: '/workbench',
      summary: 'Running in Workbench…'
    });
    const runRecord = {
      cancelled: false,
      reviewId,
      assistantMsgId,
      title: runTitle,
      workspace: activeProfile.title,
      latestDeliverable: '',
      latestDiskPath: ''
    };
    activeWorkbenchRuns.set(currentSessionId, runRecord);
    persistWorkbenchSessionOutcomeToStorage(currentSessionId, assistantMsgId, { userMsg });

    const startTime = Date.now();
    const thoughtTraceSteps: ThoughtTraceStep[] = [];

    const handleThought = (step: string, detail?: string) => {
      const elapsedSec = Number(((Date.now() - startTime) / 1000).toFixed(1));
      const isStreamingThought = /^Reasoning Process/i.test(step);
      const lastStep = thoughtTraceSteps[thoughtTraceSteps.length - 1];

      // Collapse streamed thinking chunks into ONE self-contained block (just like Agent HQ)
      if (isStreamingThought && lastStep && /^Reasoning Process/i.test(lastStep.title)) {
        lastStep.detail = detail;
        lastStep.timeSeconds = elapsedSec;
        lastStep.status = 'running';
        setLiveThoughtSteps([...thoughtTraceSteps]);
        setProgressStep(step);
        return;
      }

      // Mark all previous live steps as completed so no stuck spinning clocks remain
      for (const prev of thoughtTraceSteps) {
        if (prev.status === 'running') prev.status = 'completed';
      }
      const trace: ThoughtTraceStep = {
        id: `thought-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        title: step,
        detail,
        status: /^Tool Completed:/i.test(step) ? 'completed' : 'running',
        timeSeconds: elapsedSec
      };
      thoughtTraceSteps.push(trace);
      setLiveThoughtSteps([...thoughtTraceSteps]);
      setProgressStep(step);
    };

    const driveStoreState = useAttachedDriveStore.getState();
    const recentHistory = messages
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content && m.content.trim().length > 0)
      .slice(-10)
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    const intentCtx: IntentContext = {
      trimmed: textToSend.trim(),
      lower: textToSend.trim().toLowerCase(),
      sessionId: currentSessionId,
      activeProfile,
      activeDomainType,
      evidenceText,
      attachedFileName,
      notepadText,
      generatedOutput,
      deepLoop,
      activeEngine,
      activeNvidiaModel,
      pinnedFiles: driveStoreState.pinnedFiles || [],
      attachedDrives: (driveStoreState.drives || []).map((d: any) => ({
        name: d.name,
        rootPath: d.rootPath || d.path,
        fileCount: d.fileCount
      })),
      conversationHistory: recentHistory,
      startTime,
      onThoughtStep: handleThought,
      onSessionArtifacts: (arts) => {
        setSessionArtifacts(arts);
        if (arts[0]) setActiveArtifactId(arts[0].id);
      },
      onDeliverableOutput: (content, diskPath) => {
        if (runRecord.cancelled) return;
        runRecord.latestDeliverable = content;
        if (diskPath) runRecord.latestDiskPath = diskPath;
        setGeneratedOutput(content);
        if (diskPath) setSavedDiskPath(diskPath);
        setActiveRightTab('deliverable');
        if (layoutMode === 'chatOnly') setLayoutMode('split');
        persistDeliverableToDisk(textToSend.slice(0, 30), content);
      }
    };

    try {
      // 1. Manifest Intent
      const manifestRes = await handleManifestIntent(intentCtx);
      if (manifestRes?.handled) {
        finishExecution(assistantMsgId, manifestRes.replyContent || '', startTime, thoughtTraceSteps);
        return;
      }

      // 2. Docx Intent
      const docxRes = await handleDocxIntent(intentCtx);
      if (docxRes?.handled) {
        finishExecution(assistantMsgId, docxRes.replyContent || '', startTime, thoughtTraceSteps);
        return;
      }

      // 3. Folder Creation Intent
      const folderRes = await handleFolderCreationIntent(intentCtx);
      if (folderRes?.handled) {
        finishExecution(assistantMsgId, folderRes.replyContent || '', startTime, thoughtTraceSteps);
        return;
      }

      // 4. Tool-Enabled Agentic Mode (Antigravity-style on-demand Drive access) vs Quick Single-Shot QA
      // When Deep Loop is ON (default), OR whenever the user asks about files/drives/tools/actions,
      // route through Sovereign ReAct so Workbench can search & read ANY file on demand without pinning.
      const needsToolsOrDriveAccess =
        deepLoop ||
        /\b(draft|prepare|generate|create|build|scaffold|automate|init|petition|brief|rating|edit|script|python|run|fix|modify|update|docx|pdf|pleading|table|cells|compile|format|inspect|analyze|diagram|workflow|routine|write|audit|check|file|files|folder|drive|brain|vault|search|find|list|read|open|look|tool|mcp|image)\b/i.test(intentCtx.trimmed);

      if (!needsToolsOrDriveAccess) {
        const qaRes = await handleConversationalQA(intentCtx);
        finishExecution(assistantMsgId, qaRes.replyContent || '', startTime, thoughtTraceSteps);
        return;
      }

      // 5. Sovereign ReAct Engine (full tools + on-demand Drive read + custom tools)
      const reactRes = await handleSovereignReActExecution({ ...intentCtx, deepLoop: true });
      finishExecution(
        assistantMsgId,
        reactRes.replyContent || '',
        startTime,
        thoughtTraceSteps,
        reactRes.artifactBadges,
        reactRes.auditScore
      );
    } catch (err: any) {
      finishExecution(
        assistantMsgId,
        `Execution encountered error: ${err.message || 'Unknown error'}. Please retry.`,
        startTime,
        thoughtTraceSteps
      );
    } finally {
      if (activeWorkbenchRuns.get(currentSessionId)?.assistantMsgId === assistantMsgId) {
        activeWorkbenchRuns.delete(currentSessionId);
      }
      setIsProcessing(false);
      markSessionRunning(currentSessionId, false);
    }
  };

  const handleStopExecution = () => {
    const activeRun = activeWorkbenchRuns.get(activeSessionId);
    if (activeRun) {
      activeRun.cancelled = true;
      activeWorkbenchRuns.delete(activeSessionId);
      useReviewQueueStore.getState().cancelRun(activeRun.reviewId, 'Stopped by user in Workbench');
      const stopMsg = '⏹ Stopped by user.';
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === activeRun.assistantMsgId
            ? { ...msg, content: msg.content || stopMsg, isStreaming: false }
            : msg
        )
      );
      persistWorkbenchSessionOutcomeToStorage(activeSessionId, activeRun.assistantMsgId, {
        assistantContent: stopMsg
      });
    }
    setIsProcessing(false);
    markSessionRunning(activeSessionId, false);
    toast.info('Workbench run stopped.');
  };

  const finishExecution = (
    msgId: string,
    content: string,
    startTime: number,
    thoughtSteps: ThoughtTraceStep[],
    artifacts?: any[],
    auditScore?: number
  ) => {
    const activeRun = Array.from(activeWorkbenchRuns.entries()).find(([, r]) => r.assistantMsgId === msgId);
    if (activeRun && activeRun[1].cancelled) {
      return;
    }
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    const finalizedSteps = thoughtSteps.map((s) => ({ ...s, status: s.status === 'warning' ? 'warning' : 'completed' as const }));
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === msgId
          ? {
              ...msg,
              content,
              artifacts,
              auditScore,
              suggestions: getDynamicSuggestions(content, activeDomainType),
              isStreaming: false,
              thoughtDuration: `${elapsed}s`,
              thoughtSteps: finalizedSteps
            }
          : msg
      )
    );

    if (activeRun) {
      const [sessId, meta] = activeRun;
      const finalDeliverable = meta.latestDeliverable || (content && content.length > 250 ? content : '');
      persistWorkbenchSessionOutcomeToStorage(sessId, msgId, {
        assistantContent: content,
        deliverableOutput: finalDeliverable || undefined,
        thoughtDuration: `${elapsed}s`,
        thoughtSteps: finalizedSteps,
        artifacts,
        auditScore
      });
      window.dispatchEvent(
        new CustomEvent('sutraflow:workbench-run-finished', {
          detail: {
            sessionId: sessId,
            msgId,
            content,
            deliverableOutput: finalDeliverable || undefined,
            thoughtDuration: `${elapsed}s`,
            thoughtSteps: finalizedSteps,
            artifacts,
            auditScore
          }
        })
      );
      const summaryLine = content.replace(/[#*_`>\n]+/g, ' ').trim().slice(0, 140) || 'Completed in Workbench';
      useReviewQueueStore.getState().completeRun(meta.reviewId, {
        summary: summaryLine,
        content: finalDeliverable || content,
        filePath: meta.latestDiskPath || undefined,
        status: 'ready_for_review'
      });
      if (window.location.pathname !== '/workbench') {
        toast.success(`Workbench finished: "${meta.title.slice(0, 42)}" — Ready for Review on Dashboard`);
      }
    }
  };

  const handleCopyOutput = () => {
    if (!generatedOutput) return;
    navigator.clipboard.writeText(generatedOutput);
    setCopied(true);
    toast.success('Copied deliverable to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportDocx = async () => {
    if (!generatedOutput) return;
    const title = `${activeProfile.title.replace(/\s+/g, '_')}_Deliverable`;
    await exportMarkdownToDocx(generatedOutput, title);
    toast.success('Exported Word (.docx) document!');
  };

  const handleDownloadMd = () => {
    if (!generatedOutput) return;
    const blob = new Blob([generatedOutput], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeProfile.title.replace(/\s+/g, '_')}.md`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Downloaded Markdown (.md) file!');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col h-full flex-1 min-h-0 w-full bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100 overflow-hidden font-sans">
      {/* Top Header */}
      <WorkbenchHeader
        activeProfile={activeProfile}
        activeDomainType={activeDomainType}
        profiles={profiles}
        savedWorkspaces={savedWorkspaces}
        onSelectSavedWorkspace={(ws) => {
          setProfiles((prev) => ({ ...prev, custom: ws.profile }));
          setActiveDomainType('custom');
          setCustomWorkflows((prev) => {
            const exists = prev.some((w) => w.title === ws.workflow.title);
            return exists ? prev : [ws.workflow, ...prev];
          });
          setShowDomainDropdown(false);
          if (messages.every((m) => m.role !== 'user')) {
            setMessages([]);
          }
        }}
        onEscalateToHQ={() => {
          const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
          const prompt = `[WORKBENCH HANDOFF — Workspace: ${activeProfile.title}]\n${lastUser || 'Continue and execute the active Workbench deliverable with full MCP tools.'}${generatedOutput ? `\n\nCurrent Draft Excerpt:\n${generatedOutput.slice(0, 3000)}` : ''}`;
          try {
            sessionStorage.setItem('sutraflow_pending_hq_prompt', prompt);
          } catch {}
          window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
          window.location.assign('/hq');
        }}
        showDomainDropdown={showDomainDropdown}
        setShowDomainDropdown={setShowDomainDropdown}
        onSelectDomain={(key) => {
          setActiveDomainType(key);
          setShowDomainDropdown(false);
          if (messages.every((m) => m.role !== 'user')) {
            setMessages([]);
          }
        }}
        onOpenCustomModal={() => {
          setShowDomainDropdown(false);
          setShowCustomModal(true);
        }}
        showDrivePanel={showDrivePanel}
        setShowDrivePanel={setShowDrivePanel}
        showHistoryDrawer={showHistoryDrawer}
        setShowHistoryDrawer={setShowHistoryDrawer}
        sessionCount={sessions.length}
        layoutMode={layoutMode}
        setLayoutMode={setLayoutMode}
        activeEngine={activeEngine}
        activeNvidiaModel={activeNvidiaModel}
        onSelectNvidiaModel={setActiveNvidiaModel}
        showEngineDropdown={showEngineDropdown}
        setShowEngineDropdown={setShowEngineDropdown}
        onSelectEngine={setActiveEngine}
        deepLoop={deepLoop}
        setDeepLoop={setDeepLoop}
      />

      {/* Main Split Layout */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* SutraDrive Drawer */}
        <WorkbenchDriveDrawer
          isOpen={showDrivePanel}
          showDrivePanel={showDrivePanel}
          onSelectDriveFile={async (f) => {
            const fileName = f?.name || 'Document';
            const lowerName = (f?.path || fileName).toLowerCase();
            const isBinaryDoc = lowerName.endsWith('.pdf') || lowerName.endsWith('.docx');
            let fileContent = f?.content || f?.preview || '';

            // If content is not in memory and file is text-based, load it directly
            if (!isBinaryDoc && !fileContent && f?.path) {
              try {
                const readRes = await sovereignFs.readFile(f.path);
                if (readRes?.success && readRes.content) {
                  fileContent = readRes.content;
                }
              } catch (_e) {}
            }

            setAttachedFileName(fileName);
            setEvidenceText(fileContent);

            // Mount directly into Artifact Viewport (supports Markdown, Text, PDF, and DOCX)
            if (fileContent || (isBinaryDoc && f?.path)) {
              setGeneratedOutput(fileContent || `Binary preview mounted: ${fileName}`);
              if (f?.path) setSavedDiskPath(f.path);
              setActiveRightTab('deliverable');
              if (layoutMode === 'chatOnly') setLayoutMode('split');

              window.dispatchEvent(
                new CustomEvent('sutraflow:canvas-document-created', {
                  detail: {
                    id: f?.path || f?.id || `doc_${Date.now()}`,
                    title: fileName,
                    content: fileContent,
                    path: f?.path
                  }
                })
              );
              toast.success(`Mounted ${fileName} in Artifact Viewport`);
            } else {
              toast.info(`Attached ${fileName} to context`);
            }
          }}
          onSelectFile={async (f) => {
            const fileName = f?.name || 'Document';
            let fileContent = f?.content || f?.preview || '';

            if (!fileContent && f?.path) {
              try {
                const readRes = await sovereignFs.readFile(f.path);
                if (readRes?.success && readRes.content) {
                  fileContent = readRes.content;
                }
              } catch (_e) {}
            }

            setAttachedFileName(fileName);
            setEvidenceText(fileContent);

            if (fileContent) {
              setGeneratedOutput(fileContent);
              if (f?.path) setSavedDiskPath(f.path);
              setActiveRightTab('deliverable');
              if (layoutMode === 'chatOnly') setLayoutMode('split');

              window.dispatchEvent(
                new CustomEvent('sutraflow:canvas-document-created', {
                  detail: {
                    id: f?.path || f?.id || `doc_${Date.now()}`,
                    title: fileName,
                    content: fileContent,
                    path: f?.path
                  }
                })
              );
              toast.success(`Mounted ${fileName} in Artifact Viewport`);
            } else {
              toast.info(`Attached ${fileName} to context`);
            }
          }}
          onTriggerFileUpload={() => workbenchFileInputRef.current?.click()}
          onClose={() => setShowDrivePanel(false)}
        />

        {/* Left Chat Pane */}
        {(layoutMode === 'split' || layoutMode === 'chatOnly') && (
          <div
            style={{ width: layoutMode === 'split' ? `${leftPanelPercent}%` : '100%' }}
            className="flex flex-col h-full min-h-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
          >
            <WorkbenchChatFeed
              messages={messages}
              isProcessing={isProcessing}
              progressStep={progressStep}
              liveThoughtSteps={liveThoughtSteps}
              onSelectSuggestion={(prompt) => setChatInput(prompt)}
              recentSessions={sessions}
              activeSessionId={activeSessionId}
              onResumeSession={(id) => handleSelectSession(id)}
              onOpenHistory={() => setShowHistoryDrawer(true)}
              onOpenCreateWorkspace={() => setShowCustomModal(true)}
              savedWorkspaces={savedWorkspaces}
              onSelectSavedWorkspace={(ws) => {
                setProfiles((prev) => ({ ...prev, custom: ws.profile }));
                setActiveDomainType('custom');
                if (messages.every((m) => m.role !== 'user')) {
                  setMessages([]);
                }
              }}
              activeDomainType={activeDomainType}
              activeProfile={activeProfile}
              onLoadDemoCase={() => {
                setAttachedFileName('DEMO_CASE_ALEX_DEMO_ADJ9928174.txt');
                setEvidenceText(SYNTHETIC_DEMO_RECORD_TEXT);
                setChatInput(SYNTHETIC_DEMO_OBJECTIVE);
                toast.success('Loaded synthetic demo case!');
              }}
            />

            {(() => {
              const hasActiveChat = messages.some((m) => m.role === 'user');
              const recentChatContext = [
                ...messages.slice(-2).map((m) => m.content || ''),
                chatInput || '',
                attachedFileName || ''
              ].join(' ').trim();
              const workspaceContextText = [
                activeProfile.title,
                activeProfile.organization || '',
                (activeProfile as any).standards || '',
                (activeProfile as any).description || ''
              ].join(' ');

              const lastAssistantMessage = [...messages].reverse().find((m) => m.role === 'assistant' && m.content)?.content || '';
              const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user' && m.content)?.content || '';

              if (!hasActiveChat || showWorkflowsBar) {
                return (
                  <div className="relative">
                    {hasActiveChat && (
                      <div className="flex justify-end px-3 pt-1 bg-slate-50/70 dark:bg-slate-900/60 border-t border-slate-200/70 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => setShowWorkflowsBar(false)}
                          className="text-[10px] font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                          Hide Suggestions ✕
                        </button>
                      </div>
                    )}
                    <DynamicWorkflowCarousel
                      activeDomainType={activeDomainType}
                      activeWorkspaceLabel={activeProfile.title}
                      workspaceContextText={workspaceContextText}
                      chatContextText={recentChatContext}
                      lastAssistantText={lastAssistantMessage}
                      lastUserText={lastUserMessage}
                      selectedWorkflowId={selectedWorkflowId}
                      onSelectWorkflow={(wf) => {
                        setSelectedWorkflowId(wf.id);
                        setChatInput(wf.prompt);
                        setShowWorkflowsBar(false);
                      }}
                      onOpenNewModal={() => setShowNewWorkflowModal(true)}
                      onAskAiBuildWorkflow={() => {
                        setShowWorkflowsBar(false);
                        void handleSendMessage(
                          `Help me design 3 custom reusable workflows tailored specifically to my "${activeProfile.title}" workspace. Ask me 2 quick questions about my daily deliverables first, then give me ready-to-run workflow prompts.`
                        );
                      }}
                    />
                  </div>
                );
              }
              return (
                <div className="flex items-center justify-between px-3 py-1 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-900/40 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowWorkflowsBar(true)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition cursor-pointer"
                  >
                    <span>✨ Suggested Actions for {activeProfile.title}</span>
                    <span className="text-[10px] opacity-70">▾</span>
                  </button>
                </div>
              );
            })()}

            <input
              type="file"
              ref={workbenchFileInputRef}
              onChange={handleWorkbenchFileUpload}
              className="hidden"
            />

            <WorkbenchPromptInput
              chatInput={chatInput}
              setChatInput={setChatInput}
              onSubmit={() => handleSendMessage()}
              onSend={() => handleSendMessage()}
              onStop={handleStopExecution}
              isProcessing={isProcessing}
              isListening={isListening}
              toggleListening={() => setIsListening(!isListening)}
              onToggleMic={() => setIsListening(!isListening)}
              attachedFileName={attachedFileName}
              onClearAttachment={() => {
                setAttachedFileName('');
                setEvidenceText('');
              }}
              showAttachMenu={showAttachMenu}
              setShowAttachMenu={setShowAttachMenu}
              onTriggerFileUpload={() => workbenchFileInputRef.current?.click()}
              onOpenGenieDrive={() => setShowDrivePanel(true)}
              onLoadDemoCase={() => {
                setAttachedFileName('DEMO_CASE_ALEX_DEMO_ADJ9928174.txt');
                setEvidenceText(SYNTHETIC_DEMO_RECORD_TEXT);
                setChatInput(SYNTHETIC_DEMO_OBJECTIVE);
                toast.success('Loaded synthetic demo case!');
              }}
              pinnedFiles={pinnedFiles}
              onUnpinFile={(id) => useAttachedDriveStore.getState().togglePinFile({ id } as any)}
              onClearAllPinned={() => {
                useAttachedDriveStore.getState().clearPinnedFiles();
                toast.success('Cleared all pinned files from context');
              }}
            />
          </div>
        )}

        {/* Right Synthesis Output & Grounding Pane */}
        {(layoutMode === 'split' || layoutMode === 'deliverableOnly') && (
          <div
            style={{ width: layoutMode === 'split' ? `${100 - leftPanelPercent}%` : '100%' }}
            className="flex flex-col h-full min-h-0 bg-white dark:bg-slate-900 overflow-hidden"
          >
            <WorkbenchDeliverablePane
              activeRightTab={activeRightTab}
              setActiveRightTab={setActiveRightTab}
              activeDomainType={activeDomainType}
              generatedOutput={generatedOutput}
              savedDiskPath={savedDiskPath}
              copied={copied}
              onCopyOutput={handleCopyOutput}
              onExportDocx={handleExportDocx}
              onDownloadMd={handleDownloadMd}
              onPrint={handlePrint}
              auditReport={auditReport}
              evidenceText={evidenceText}
              sourceSearchTerm={sourceSearchTerm}
              setSourceSearchTerm={setSourceSearchTerm}
              onClearEvidence={() => {
                setEvidenceText('');
                setAttachedFileName('');
              }}
              notepadText={notepadText}
              onNotepadChange={setNotepadText}
              onCopyNotepad={() => {
                navigator.clipboard.writeText(notepadText);
                toast.success('Copied Scratchpad notes!');
              }}
              onDownloadNotepadMd={() => {
                const blob = new Blob([notepadText], { type: 'text/markdown' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'Scratchpad_Notes.md';
                a.click();
              }}
              onClearNotepad={() => setNotepadText('')}
              onApplyNotepadToEvidence={() => {
                setEvidenceText((prev) => `${prev}\n\n${notepadText}`);
                toast.success('Appended Scratchpad notes to Evidence Context!');
              }}
              registeredTools={registeredTools}
              toolSearchTerm={toolSearchTerm}
              setToolSearchTerm={setToolSearchTerm}
              onExecuteTool={(tool) => toast.info(`Selected tool: ${tool.name}`)}
              activeSessionId={activeSessionId}
              initialArtifacts={sessionArtifacts}
              initialActiveArtifactId={activeArtifactId}
              onArtifactsChange={(arts, actId) => {
                setSessionArtifacts(arts);
                setActiveArtifactId(actId);
              }}
            />
          </div>
        )}
      </div>

      {/* Sessions History Drawer with Parallel Running Indicators */}
      <WorkbenchSessionHistoryDrawer
        isOpen={showHistoryDrawer}
        onClose={() => setShowHistoryDrawer(false)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={(id) => {
          handleSelectSession(id);
          setShowHistoryDrawer(false);
        }}
        onNewSession={() => {
          handleCreateSession(activeDomainType);
          setShowHistoryDrawer(false);
        }}
        onDeleteSession={(id) => {
          setSessions((prev) => prev.filter((s) => s.id !== id));
        }}
      />

      {/* Brain Genesis Modal */}
      <BrainGenesisModal
        isOpen={showCustomModal}
        onClose={() => setShowCustomModal(false)}
        onBrainActivated={(newProfile, newWf) => {
          setSavedWorkspaces(loadSavedWorkspaces());
          setProfiles((prev) => ({ ...prev, custom: newProfile as any }));
          setActiveDomainType('custom');
          setSelectedWorkflowId(newWf.id);
          toast.success(`Activated Brain for ${newProfile.title}! Starting guided build...`);
          const kickoff = `I just created my "${newProfile.title}" Brain (${newProfile.standards}). Review the unpacked BUSINESS.md, AGENTS.md, RULES.md, and SKILL.md stack, and ask me 3 targeted questions to help build out my workflows, tools, and first deliverable.`;
          setChatInput('');
          void handleSendMessage(kickoff);
        }}
      />

      {/* Dynamic Workflow Modal */}
      <NewWorkflowModal
        isOpen={showNewWorkflowModal}
        onClose={() => setShowNewWorkflowModal(false)}
        activeDomainType={activeDomainType}
        onWorkflowCreated={(newWf) => {
          setSelectedWorkflowId(newWf.id);
          setChatInput(newWf.prompt);
          toast.success(`Workflow created: ${newWf.title}`);
        }}
      />
    </div>
  );
};


export default UniversalWorkbenchPage;
