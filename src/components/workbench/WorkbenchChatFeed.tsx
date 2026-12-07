import React, { useState, useEffect } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Sparkles,
  Bot,
  CheckCircle,
  AlertCircle,
  Clock,
  Shield,
  Search,
  Scale,
  FileText,
  Copy,
  Check,
  Cpu,
  Layers,
  Eye,
  EyeOff,
  Brain,
  ExternalLink,
  ArrowRight
} from 'lucide-react';
import { StudioMessage, ThoughtTraceStep, ArtifactBadge } from './types';
import { MarkdownMessage } from '../ai/MarkdownMessage';
import { DomainType, DomainProfile } from '../../services/ai/UniversalDomainOperator';
import { WorkbenchIntroPanel } from './WorkbenchIntroPanel';
import type { WorkbenchSession } from './WorkbenchSessionHistoryDrawer';
import type { SavedClientWorkspace } from './BrainGenesisModal';
import { LiveTaskChecklistCard, type LiveTaskStep } from '../ui/LiveTaskChecklistCard';
import { TurnTimelineScrubber } from '../ui/TurnTimelineScrubber';
import { saveCustomWorkflow, WorkflowItem } from './workflowData';
import { toast } from 'sonner';
import { Pin, Play, ThumbsUp } from 'lucide-react';

/**
 * Safely extracts or parses work product artifact badges from a message.
 */
function extractArtifactBadges(msg: StudioMessage): ArtifactBadge[] {
  if (!msg) return [];
  const result: ArtifactBadge[] = [];
  const seenPaths = new Set<string>();

  // 1. Explicitly attached artifacts from sovereign orchestrator
  if (msg.artifacts && Array.isArray(msg.artifacts)) {
    for (const art of msg.artifacts) {
      if (art && (art.path || art.name)) {
        const key = art.path || art.name;
        if (!seenPaths.has(key)) {
          seenPaths.add(key);
          result.push(art);
        }
      }
    }
  }

  // 2. Fallback: Parse markdown content for generated deliverables/files
  const content = msg.content || '';
  if (content) {
    // Match [Title](path/to/file.ext)
    const mdLinkRegex = /\[([^\]]+)\]\(([^)]+\.(?:md|docx|pdf|txt|html|htm))\)/gi;
    let match: RegExpExecArray | null;
    while ((match = mdLinkRegex.exec(content)) !== null) {
      const title = match[1].trim();
      const path = match[2].trim();
      if (!seenPaths.has(path)) {
        seenPaths.add(path);
        const ext = path.split('.').pop()?.toLowerCase();
        result.push({
          id: `art-link-${result.length}`,
          name: title || path.split(/[\\/]/).pop() || 'Work Product',
          path,
          type: ext === 'docx' ? 'docx' : ext === 'md' ? 'md' : ext === 'html' || ext === 'htm' ? 'html' : 'text'
        });
      }
    }

    // Match backtick or raw paths like `AI_GENERATED_DOCS/filename.md` or `AI_GENERATED_DOCS/apps/app.html`
    const pathRegex = /`?((?:[A-Za-z]:[\\/][^\s"'`]+|(?:AI_GENERATED_DOCS|02_OUTPUT)[\\/][^\s"'`]+)\.(?:md|docx|pdf|txt|html|htm))`?/gi;
    while ((match = pathRegex.exec(content)) !== null) {
      const rawPath = match[1].trim();
      if (!seenPaths.has(rawPath)) {
        seenPaths.add(rawPath);
        const fileName = rawPath.split(/[\\/]/).pop() || rawPath;
        const ext = fileName.split('.').pop()?.toLowerCase();
        result.push({
          id: `art-path-${result.length}`,
          name: fileName,
          path: rawPath,
          type: ext === 'docx' ? 'docx' : ext === 'md' ? 'md' : ext === 'html' || ext === 'htm' ? 'html' : 'text'
        });
      }
    }
  }

  return result;
}

interface WorkbenchChatFeedProps {
  messages: StudioMessage[];
  chatScrollRef?: React.RefObject<HTMLDivElement | null>;
  expandedThoughtIds?: Record<string, boolean>;
  toggleThought?: (msgId: string) => void;
  isProcessing: boolean;
  progressStep?: string;
  liveThoughtSteps?: ThoughtTraceStep[];
  onSelectSuggestion?: (prompt: string) => void;
  activeDomainType?: DomainType;
  activeProfile?: DomainProfile;
  onLoadDemoCase?: () => void;
  recentSessions?: WorkbenchSession[];
  activeSessionId?: string;
  onResumeSession?: (sessionId: string) => void;
  onOpenHistory?: () => void;
  onOpenCreateWorkspace?: () => void;
  savedWorkspaces?: SavedClientWorkspace[];
  onSelectSavedWorkspace?: (ws: SavedClientWorkspace) => void;
}

export const WorkbenchChatFeed: React.FC<WorkbenchChatFeedProps> = ({
  messages,
  chatScrollRef,
  expandedThoughtIds,
  toggleThought,
  isProcessing,
  progressStep,
  liveThoughtSteps = [],
  onSelectSuggestion,
  activeDomainType,
  activeProfile,
  onLoadDemoCase,
  recentSessions,
  activeSessionId,
  onResumeSession,
  onOpenHistory,
  onOpenCreateWorkspace,
  savedWorkspaces,
  onSelectSavedWorkspace
}) => {
  const isFreshSession = messages.length === 0 || messages.every((m) => m.role !== 'user');
  // Individual step expansion map (for behind-the-scenes deep inspection)
  const [expandedStepIds, setExpandedStepIds] = useState<Record<string, boolean>>({});
  const [explicitTaskSteps, setExplicitTaskSteps] = useState<LiveTaskStep[]>([]);

  useEffect(() => {
    const onTaskSteps = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (Array.isArray(detail?.steps)) {
        setExplicitTaskSteps(detail.steps);
      }
    };
    window.addEventListener('sutraflow:task-steps', onTaskSteps as EventListener);
    return () => window.removeEventListener('sutraflow:task-steps', onTaskSteps as EventListener);
  }, []);

  useEffect(() => {
    if (isProcessing && liveThoughtSteps.length === 0) {
      setExplicitTaskSteps([]);
    }
  }, [isProcessing, liveThoughtSteps.length]);

  const deriveChecklistFromThoughts = (steps: ThoughtTraceStep[], finished: boolean): LiveTaskStep[] => {
    const seen = new Set<string>();
    const out: LiveTaskStep[] = [];
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i];
      const title = (s.title || '').replace(/^Executing Tool:\s*/i, 'Run ').replace(/^Tool Completed:\s*/i, 'Completed ').trim();
      if (!title || /^Reasoning Process/i.test(title)) continue;
      if (seen.has(title)) continue;
      seen.add(title);
      const isLast = i === steps.length - 1;
      out.push({
        title,
        status: finished || !isLast || s.status === 'completed' ? 'done' : 'in_progress'
      });
    }
    return out.slice(-8);
  };

  // Extract clickable file chips from tool steps (Reviewed / Created / Updated) without dumping file text in chat
  const extractReferencedFilesFromSteps = (steps: ThoughtTraceStep[] = []): Array<{ name: string; path: string; action: 'reviewed' | 'created' | 'updated' }> => {
    const map = new Map<string, { name: string; path: string; action: 'reviewed' | 'created' | 'updated' }>();
    for (const s of steps) {
      const title = s.title || '';
      const detail = s.detail || '';
      let action: 'reviewed' | 'created' | 'updated' | null = null;
      if (/view_file|ingest_pdf_ocr/i.test(title)) action = 'reviewed';
      else if (/write_to_file|write_file/i.test(title)) action = 'created';
      else if (/append_to_file|replace_file_content/i.test(title)) action = 'updated';
      if (!action) continue;

      let filePath = '';
      try {
        const parsed = JSON.parse(detail);
        filePath = parsed?.path || parsed?.pdf_path || parsed?.filePath || parsed?.targetFile || '';
      } catch {
        const m = detail.match(/(?:File:\s*|"path"\s*:\s*")([^\n"]+)/i);
        if (m?.[1]) filePath = m[1].trim().replace(/\s*\(Lines.*$/i, '');
      }
      if (!filePath) continue;
      const cleanPath = filePath.replace(/\\\\/g, '\\').trim();
      const name = cleanPath.split(/[\\/]/).filter(Boolean).pop() || cleanPath;
      const prev = map.get(cleanPath);
      if (!prev || action === 'created' || action === 'updated') {
        map.set(cleanPath, { name, path: cleanPath, action });
      }
    }
    return Array.from(map.values());
  };
  const [internalExpandedThoughtIds, setInternalExpandedThoughtIds] = useState<Record<string, boolean>>({});
  const internalChatScrollRef = React.useRef<HTMLDivElement | null>(null);
  const activeChatScrollRef = chatScrollRef || internalChatScrollRef;
  const [copiedStepId, setCopiedStepId] = useState<string | null>(null);

  const handleToggleThought = (msgId: string) => {
    if (toggleThought) {
      toggleThought(msgId);
    } else {
      setInternalExpandedThoughtIds((prev) => ({
        ...prev,
        [msgId]: prev[msgId] !== undefined ? !prev[msgId] : false
      }));
    }
  };

  const handleOpenArtifact = (art: ArtifactBadge) => {
    window.dispatchEvent(
      new CustomEvent('sutraflow:open-artifact', {
        detail: {
          path: art.path,
          title: art.name,
          name: art.name,
          type: art.type
        }
      })
    );
  };

  const toggleStep = (stepId: string) => {
    setExpandedStepIds((prev) => ({
      ...prev,
      [stepId]: !prev[stepId]
    }));
  };

  const handleCopyStep = (e: React.MouseEvent, step: ThoughtTraceStep) => {
    e.stopPropagation();
    const text = `[PROCESS STEP]: ${step.title}\n[DETAIL]: ${step.detail || 'None'}\n[STATUS]: ${step.status}\n[LATENCY]: ${step.timeSeconds ? `${step.timeSeconds}s` : 'N/A'}`;
    navigator.clipboard.writeText(text);
    setCopiedStepId(step.id);
    setTimeout(() => setCopiedStepId(null), 1500);
  };

  // Resolve agent domain identity & telemetry metadata based on step content
  const getStepTelemetry = (step: ThoughtTraceStep) => {
    const text = `${step.title} ${step.detail || ''}`.toLowerCase();

    if (text.includes('tavily') || text.includes('precedent') || text.includes('search api') || text.includes('court of appeal')) {
      return {
        badge: 'Tavily Precedent Engine',
        badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
        icon: <Search className="w-3 h-3 text-amber-500" />,
        systemLog: 'Querying California Court of Appeal & WCAB En Banc precedents via Tavily Legal API. Live legal grounding cross-referenced against official California Labor Code statutes.',
        scope: 'California Appellate & WCAB Case Law',
        privacy: 'Zero-PHI (Masked search tokens only)'
      };
    }

    if (text.includes('zero-phi') || text.includes('scrubbing') || text.includes('egress') || text.includes('harvesting')) {
      return {
        badge: 'Zero-PHI Egress Shield',
        badgeColor: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
        icon: <Shield className="w-3 h-3 text-indigo-500" />,
        systemLog: 'Local privacy boundary enforced. Direct claimant identifiers (SSN, DOB, Address, Claim #) sanitized prior to external model dispatch. CMIA & HIPAA compliant.',
        scope: 'Local LAN / Air-Gapped Sanitization',
        privacy: '100% De-identified'
      };
    }

    if (text.includes('28-line') || text.includes('drafting') || text.includes('pleading') || text.includes('gutierrez')) {
      return {
        badge: '28-Line Pleading Engine',
        badgeColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
        icon: <Scale className="w-3 h-3 text-purple-500" />,
        systemLog: 'Enforcing California 28-line legal paper formatting, judicial district court caption rules, points & authorities layout, and statutory verification.',
        scope: 'WCAB Rules of Practice & Procedure',
        privacy: 'Firm-Conformed Document Standard'
      };
    }

    if (text.includes('audit') || text.includes('quote guard') || text.includes('linting') || text.includes('quality score')) {
      return {
        badge: 'Quote Guard Linting Audit',
        badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
        icon: <CheckCircle className="w-3 h-3 text-emerald-500" />,
        systemLog: 'Executing automated adversarial legal linting. Verifying word-for-word statutory quotes and checking line numbers for 28-line paper compliance.',
        scope: 'Deterministic Statutory Validation',
        privacy: 'Internal Automated Audit'
      };
    }

    if (text.includes('drive') || text.includes('vault') || text.includes('scanning') || text.includes('connected')) {
      return {
        badge: 'Sovereign Storage Vault',
        badgeColor: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
        icon: <Layers className="w-3 h-3 text-blue-500" />,
        systemLog: 'Scanning attached external media (Travel Drive E:\\, Google Drive G:\\My Drive, and local AI_GENERATED_DOCS) to locate conformed case files.',
        scope: 'On-Prem Local Filesystem Bridge',
        privacy: 'Read-Only Strict Egress Gate'
      };
    }

    return {
      badge: 'Sovereign Swarm Node',
      badgeColor: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20',
      icon: <Cpu className="w-3 h-3 text-slate-500" />,
      systemLog: 'Deterministic multi-agent reasoning pass executed across active practice context.',
      scope: 'Active Workspace Session',
      privacy: 'Air-Gapped Sovereign Execution'
    };
  };

  // Helper renderer for an individual interactive thought step (HQ Antigravity-grade streamline)
  const renderInteractiveStep = (step: ThoughtTraceStep) => {
    const isStepExpanded = !!expandedStepIds[step.id];

    return (
      <div
        key={step.id}
        className="rounded-md border border-slate-200/50 dark:border-slate-800/50 bg-white/50 dark:bg-slate-900/40 text-xs transition overflow-hidden"
      >
        <div
          onClick={() => toggleStep(step.id)}
          className="flex items-center justify-between px-2.5 py-1.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 select-none transition"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-slate-400 font-bold select-none text-[11px]">›</span>
            {step.status === 'completed' ? (
              <CheckCircle className="w-3 h-3 text-emerald-500 shrink-0" />
            ) : step.status === 'warning' ? (
              <AlertCircle className="w-3 h-3 text-amber-500 shrink-0" />
            ) : (
              <Clock className="w-3 h-3 text-blue-500 animate-spin shrink-0" />
            )}
            <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate">
              {step.title}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            {step.timeSeconds !== undefined && (
              <span className="font-mono text-[9px] text-slate-400">
                +{step.timeSeconds}s
              </span>
            )}
            {step.detail && (
              <ChevronRight
                className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${
                  isStepExpanded ? 'transform rotate-90 text-blue-500' : ''
                }`}
              />
            )}
          </div>
        </div>

        {isStepExpanded && step.detail && (
          <div className="px-3 py-2 bg-slate-50/70 dark:bg-slate-950/70 border-t border-slate-200/50 dark:border-slate-800/50 text-[11px] font-mono text-slate-600 dark:text-slate-400 whitespace-pre-wrap leading-relaxed select-text">
            {step.detail}
          </div>
        )}
      </div>
    );
  };

  const [pinnedIds, setPinnedIds] = useState<Record<string, boolean>>({});
  const [goldenSavedIds, setGoldenSavedIds] = useState<Record<string, boolean>>({});

  const handleSaveGoldenExample = async (msgId: string, promptText: string, responseText: string) => {
    try {
      const res = await fetch('/api/training/golden', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'workbench',
          domain: activeDomainType || 'general',
          model: localStorage.getItem('genieflow_local_model') || 'local',
          prompt: promptText,
          response: responseText,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setGoldenSavedIds((prev) => ({ ...prev, [msgId]: true }));
        toast.success(`Saved to Golden Training Dataset (${data.count} total examples)`);
      } else {
        toast.error(data.error || 'Could not save golden example');
      }
    } catch {
      toast.error('Restart Vite once to activate /api/training/golden');
    }
  };

  const handlePinPromptAsWorkflow = (id: string, title: string, prompt: string, description?: string) => {
    const cleanTitle = title.trim().slice(0, 48) || 'Pinned Workflow';
    const wf: WorkflowItem = {
      id: `custom-${Date.now()}`,
      name: cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: cleanTitle,
      description: description || `Pinned from Workbench: ${cleanTitle}`,
      category: 'custom',
      domain: 'all',
      icon: 'sparkles',
      prompt: prompt.trim(),
      isCustom: true,
    };
    saveCustomWorkflow(wf);
    window.dispatchEvent(new CustomEvent('sutraflow:workflows-updated'));
    setPinnedIds((prev) => ({ ...prev, [id]: true }));
    toast.success(`Pinned "${cleanTitle}" to Workflows & Actions bar`);
  };

  const timelineTurns = React.useMemo(
    () =>
      (messages || [])
        .filter((m) => m.role === 'user' && m.content)
        .map((m) => ({
          id: String(m.id),
          label: String(m.content).replace(/\s+/g, ' ').trim().slice(0, 60),
          time: m.timestamp
            ? new Date(m.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
            : undefined,
        })),
    [messages]
  );

  return (
    <div
      ref={activeChatScrollRef as any}
      className="relative flex-1 min-h-0 p-4 sm:p-6 overflow-y-auto space-y-4 text-sm leading-relaxed"
    >
      <TurnTimelineScrubber title="Workbench Session" turns={timelineTurns} />
      {isFreshSession && activeProfile && (
        <WorkbenchIntroPanel
          activeDomainType={activeDomainType || 'legal'}
          activeProfile={activeProfile}
          onSelectWorkflow={(prompt) => onSelectSuggestion?.(prompt)}
          onLoadDemoCase={onLoadDemoCase}
          recentSessions={recentSessions}
          activeSessionId={activeSessionId}
          onResumeSession={onResumeSession}
          onOpenHistory={onOpenHistory}
          onOpenCreateWorkspace={onOpenCreateWorkspace}
          savedWorkspaces={savedWorkspaces}
          onSelectSavedWorkspace={onSelectSavedWorkspace}
        />
      )}

      {!isFreshSession && messages.map((msg) => {
        const isUser = msg.role === 'user';
        // Collapsed by default (clean Antigravity / HQ flow — click to inspect raw traces only if desired)
        const currentThoughtMap = expandedThoughtIds || internalExpandedThoughtIds;
        const isExpanded = currentThoughtMap[msg.id] !== undefined ? currentThoughtMap[msg.id] : false;
        const referencedFiles = extractReferencedFilesFromSteps(msg.thoughtSteps || []);
        const thinkMatch = msg.content?.match(/<think>([\s\S]*?)<\/think>/i);
        const internalMonologue = thinkMatch ? thinkMatch[1].trim() : null;
        // Extract optional interactive Workflow Pin Card emitted by propose_workbench_workflow
        const wfCardMatch = msg.content?.match(/<!--\s*SUTRAFLOW_WORKFLOW_CARD:([\s\S]*?)-->/i);
        let proposedWorkflow: { title: string; description: string; prompt: string } | null = null;
        if (wfCardMatch?.[1]) {
          try {
            proposedWorkflow = JSON.parse(wfCardMatch[1].trim());
          } catch {}
        }
        const cleanContent = msg.content
          ? msg.content
              .replace(/<think>[\s\S]*?<\/think>/gi, '')
              .replace(/<!--\s*SUTRAFLOW_CONTINUE_PROMPT\s*-->/gi, '')
              .replace(/<!--\s*SUTRAFLOW_WORKFLOW_CARD:[\s\S]*?-->/gi, '')
              .trim()
          : '';
        const hasThoughtSteps = (msg.thoughtSteps && msg.thoughtSteps.length > 0) || !!msg.thoughtDuration || !!internalMonologue;

        if (isUser) {
          const alreadyPinned = Boolean(pinnedIds[msg.id]);
          return (
            <div key={msg.id} id={`turn-${msg.id}`} className="group pt-2 pb-4 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                <span className="font-bold text-slate-900 dark:text-slate-100">You</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={alreadyPinned}
                    onClick={() => handlePinPromptAsWorkflow(msg.id, msg.content.slice(0, 44), msg.content)}
                    title="Pin this prompt as a 1-click button in Workflows & Actions"
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all cursor-pointer ${
                      alreadyPinned
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
                        : 'opacity-0 group-hover:opacity-100 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/40 dark:hover:text-blue-400'
                    }`}
                  >
                    <Pin className="w-2.5 h-2.5" />
                    {alreadyPinned ? 'Pinned' : 'Pin as Workflow'}
                  </button>
                  <span className="font-mono text-[10px] text-slate-400">{msg.timestamp}</span>
                </div>
              </div>
              <div className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap font-normal">
                {msg.content}
              </div>
            </div>
          );
        }

        return (
          <div key={msg.id} className="space-y-3 pb-6 border-b border-slate-100 dark:border-slate-800/80 last:border-0">
            {/* Thought / Reasoning Header Banner */}
            {hasThoughtSteps && (
              <div className="text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => handleToggleThought(msg.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60 font-semibold transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                    <span>
                      {msg.thoughtDuration
                        ? `Thought for ${msg.thoughtDuration}`
                        : internalMonologue
                        ? `Reasoning Process (${internalMonologue.split(/\s+/).length} words)`
                        : `Process & Swarm Telemetry (${msg.thoughtSteps?.length || 0} steps)`}
                    </span>
                    <ChevronRight
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isExpanded ? 'transform rotate-90 text-blue-500' : ''
                      }`}
                    />
                  </button>

                  {/* Quick Expand All Steps Toggle when trace is open */}
                  {isExpanded && msg.thoughtSteps && msg.thoughtSteps.length > 0 && (
                    <button
                      onClick={() => {
                        const allExpanded = msg.thoughtSteps!.every((s) => expandedStepIds[s.id]);
                        const updated = { ...expandedStepIds };
                        msg.thoughtSteps!.forEach((s) => {
                          updated[s.id] = !allExpanded;
                        });
                        setExpandedStepIds(updated);
                      }}
                      className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      {msg.thoughtSteps.every((s) => expandedStepIds[s.id])
                        ? 'Collapse Details'
                        : 'Expand Details'}
                    </button>
                  )}
                </div>

                {/* Clickable Reviewed / Created File Pills (Open directly in Artifact Viewport — zero raw text dump in chat) */}
                {referencedFiles.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pl-1">
                    {referencedFiles.map((rf) => (
                      <button
                        key={rf.path}
                        type="button"
                        onClick={() => handleOpenArtifact({ id: rf.path, name: rf.name, path: rf.path })}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-50 hover:bg-blue-50 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 hover:border-blue-400 transition cursor-pointer"
                        title={`Click to open ${rf.path} in Artifact Viewport`}
                      >
                        <FileText className="w-3 h-3 text-blue-500 shrink-0" />
                        <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                          {rf.action === 'created' ? 'Created' : rf.action === 'updated' ? 'Updated' : 'Reviewed'}
                        </span>
                        <span className="font-semibold truncate max-w-[200px]">{rf.name}</span>
                        <ExternalLink className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Expanded Thought Trace: Interactive List of Steps + Monologue Terminal */}
                {isExpanded && (
                  <div className="space-y-2 pt-1 animate-in fade-in duration-150">
                    {msg.thoughtSteps && msg.thoughtSteps.length > 0 && (
                      <div className="space-y-1.5">
                        {msg.thoughtSteps.map((step) => renderInteractiveStep(step))}
                      </div>
                    )}

                    {internalMonologue && (
                      <div className="rounded-xl bg-slate-950 dark:bg-[#07070b] border border-slate-800/80 dark:border-white/10 p-3.5 font-mono text-[11px] leading-relaxed text-blue-300/90 shadow-inner overflow-hidden">
                        <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/5 text-[9px] uppercase tracking-wider font-bold">
                          <span className="flex items-center gap-1.5 text-blue-400">
                            <Brain className="w-3.5 h-3.5 text-blue-400" />
                            Model Internal Monologue ({internalMonologue.split(/\s+/).length} words)
                          </span>
                          <span className="text-slate-500 font-mono">Chain-of-Thought Dump</span>
                        </div>
                        <div className="max-h-72 overflow-y-auto whitespace-pre-wrap select-text pr-2 font-mono">
                          {internalMonologue}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Continuous Markdown Artifact Stream */}
            <div className="text-slate-800 dark:text-slate-200 font-normal leading-relaxed">
              <MarkdownMessage content={cleanContent || msg.content} isStreaming={msg.isStreaming} />
            </div>

            {/* Work Product Artifacts Dock */}
            {(() => {
              const artifacts = extractArtifactBadges(msg);
              if (artifacts.length === 0) return null;
              return (
                <div className="mt-3.5 p-3 rounded-xl border border-blue-200/80 dark:border-blue-900/50 bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-slate-50/70 dark:from-blue-950/30 dark:via-indigo-950/20 dark:to-slate-900/40 shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span className="text-[11px] font-bold uppercase tracking-wider text-blue-900 dark:text-blue-300">
                        Work Product Artifacts ({artifacts.length})
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium hidden sm:inline">
                      Click to open in Deliverable Viewport ↗
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {artifacts.map((art) => {
                      const isDocx = art.path?.toLowerCase().endsWith('.docx') || art.type === 'docx';
                      return (
                        <button
                          key={art.path || art.name}
                          type="button"
                          onClick={() => handleOpenArtifact(art)}
                          className="group flex items-center justify-between p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 hover:border-blue-500 dark:hover:border-blue-400 hover:shadow-xs transition text-left cursor-pointer"
                          title={`Click to open ${art.name} in viewport`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 font-bold text-[10px] ${
                                isDocx
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                              }`}
                            >
                              {isDocx ? 'DOCX' : 'MD'}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                                {art.name}
                              </div>
                              <div className="text-[10px] font-mono text-slate-400 truncate">
                                {art.path || 'AI_GENERATED_DOCS'}
                              </div>
                            </div>
                          </div>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 shrink-0 ml-1.5 transition" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Quality Audit Badge + Save Golden Example */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
              {msg.auditScore !== undefined ? (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 shadow-2xs">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Quality Audit Score: {msg.auditScore}/100</span>
                  </div>
                </div>
              ) : <div />}

              {cleanContent && cleanContent.length > 40 && (
                <button
                  type="button"
                  disabled={Boolean(goldenSavedIds[msg.id])}
                  onClick={() => {
                    const idx = messages.findIndex((m) => m.id === msg.id);
                    const prevUser = idx > 0 ? [...messages.slice(0, idx)].reverse().find((m) => m.role === 'user') : null;
                    handleSaveGoldenExample(msg.id, prevUser?.content || '', cleanContent);
                  }}
                  title="Save this prompt + response pair to local golden_pairs.jsonl for future LoRA training"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold border transition cursor-pointer ${
                    goldenSavedIds[msg.id]
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:text-blue-600 hover:border-blue-300 dark:hover:text-blue-400'
                  }`}
                >
                  <ThumbsUp className="w-2.5 h-2.5" />
                  <span>{goldenSavedIds[msg.id] ? 'Saved to Training Set' : 'Save Golden Example'}</span>
                </button>
              )}
            </div>

            {/* Interactive Workflow Ready / 1-Click Pin Card */}
            {proposedWorkflow && (
              <div className="mt-2 p-3.5 rounded-xl border border-blue-200 dark:border-blue-800/70 bg-gradient-to-r from-blue-50/80 via-white to-slate-50 dark:from-blue-950/30 dark:via-slate-900 dark:to-slate-900 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="truncate">Workflow Ready: {proposedWorkflow.title}</span>
                  </div>
                  {proposedWorkflow.description && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                      {proposedWorkflow.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={Boolean(pinnedIds[`wf-${msg.id}`])}
                    onClick={() =>
                      handlePinPromptAsWorkflow(
                        `wf-${msg.id}`,
                        proposedWorkflow!.title,
                        proposedWorkflow!.prompt,
                        proposedWorkflow!.description
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      pinnedIds[`wf-${msg.id}`]
                        ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                        : 'sutra-silver-create shimmer-button-energy shadow-2xs hover:brightness-105'
                    }`}
                  >
                    <Pin className="w-3 h-3 text-blue-600" />
                    <span>{pinnedIds[`wf-${msg.id}`] ? 'Pinned to Bar' : 'Pin to Workbench'}</span>
                  </button>
                  {onSelectSuggestion && (
                    <button
                      type="button"
                      onClick={() => onSelectSuggestion(proposedWorkflow!.prompt)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400 flex items-center gap-1 transition cursor-pointer"
                    >
                      <Play className="w-3 h-3 text-emerald-600" />
                      <span>Run</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Contextual Suggestive Prompts / Next Actions inside Message Bubble */}
            {msg.suggestions && msg.suggestions.length > 0 && (
              <div className="pt-3 flex flex-wrap items-center gap-1.5 animate-in fade-in duration-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  Suggested Next Actions:
                </span>
                {msg.suggestions.map((sug) => (
                  <button
                    key={sug.id}
                    type="button"
                    onClick={() => onSelectSuggestion?.(sug.prompt)}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-50 hover:bg-blue-50/90 dark:bg-slate-800/80 dark:hover:bg-slate-700 text-slate-700 hover:text-blue-700 dark:text-slate-200 dark:hover:text-white border border-slate-200/90 hover:border-blue-300 dark:border-slate-700/70 dark:hover:border-blue-500/50 shadow-2xs transition-all duration-150 cursor-pointer group"
                  >
                    <span>{sug.label}</span>
                    <ArrowRight className="w-2.5 h-2.5 text-slate-400 group-hover:text-blue-600 dark:text-slate-500 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* Live Streaming Processing Indicator with Antigravity-Style Contained Checklist */}
      {isProcessing && (
        <div className="space-y-2.5 pt-2 animate-in fade-in duration-150">
          {(() => {
            const checklist = explicitTaskSteps.length > 0
              ? explicitTaskSteps
              : deriveChecklistFromThoughts(liveThoughtSteps, false);
            return checklist.length > 0 ? (
              <LiveTaskChecklistCard steps={checklist} />
            ) : null;
          })()}

          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
            <Sparkles className="w-3.5 h-3.5 animate-spin text-blue-500" />
            <span className="font-semibold">{progressStep || 'Working...'}</span>
          </div>

          {liveThoughtSteps.length > 0 && (
            <details className="group rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 px-3 py-2">
              <summary className="cursor-pointer select-none flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200">
                <span>Behind-the-scenes trace ({liveThoughtSteps.length} steps)</span>
                <span className="text-blue-500 font-mono text-[10px] animate-pulse">● Live</span>
              </summary>
              <div className="space-y-1.5 mt-2">
                {liveThoughtSteps.map((step) => renderInteractiveStep(step))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
};
