import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Monitor,
  Sparkles,
  FileText,
  Layers,
  Target,
  Brain,
  Zap,
  CalendarDays,
  CheckCircle2,
  Plus,
  Trash2,
  StickyNote,
  Search,
  Mail,
  Play,
  Loader2,
  Check,
  RotateCcw,
  Copy,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/contexts/ThemeContext';
import { useHQStore } from '@/store/hqStore';
import { useRoutineStore } from '@/store/routineStore';
import { useReviewQueueStore } from '@/store/reviewQueueStore';
import { useCalendarStore } from '@/store/calendarStore';
import { useTaskStore } from '@/store/taskStore';
import { useKnowledgeBaseStore } from '@/store/knowledgeBaseStore';
import { sovereignAgentOrchestrator } from '@/services/ai/SovereignAgentOrchestrator';
import { MarkdownMessage } from '@/components/ai/MarkdownMessage';

type MobileTab = 'agent' | 'today' | 'notes' | 'brain';

interface MobileNote {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}

interface MobileCompanionAppProps {
  onSwitchToDesktop: () => void;
}

const NOTES_STORAGE_KEY = 'sutraflow_mobile_notes_v1';

const QUICK_ACTIONS = [
  {
    id: 'draft',
    label: 'Draft Doc',
    icon: FileText,
    color: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 border-blue-200/70 dark:border-blue-800/50',
    prompt: 'Help me draft a clean, ready-to-review document on the go. Ask me what document or topic if I did not specify, or draft it directly from my Brain and Vault.',
    prefillOnly: true,
  },
  {
    id: 'exhibit',
    label: 'Exhibit Pages',
    icon: Layers,
    color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200/70 dark:border-indigo-800/50',
    prompt: 'Compile and complete exhibit pages / exhibit index for my active matter using my Vault records and verify all pre-flight deficit gates before staging for review.',
    prefillOnly: false,
  },
  {
    id: 'plan',
    label: 'Plan of Action',
    icon: Target,
    color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200/70 dark:border-emerald-800/50',
    prompt: 'Create a sharp, prioritized Plan of Action for my current cases, inbox, and calendar today—list concrete next steps and ask before scheduling.',
    prefillOnly: false,
  },
  {
    id: 'brain',
    label: 'Search Brain',
    icon: Brain,
    color: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/50 border-purple-200/70 dark:border-purple-800/50',
    prompt: 'Search my Persistent Memory Graph and Vault for: ',
    prefillOnly: true,
  },
  {
    id: 'routine',
    label: 'New Routine',
    icon: Zap,
    color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-200/70 dark:border-amber-800/50',
    prompt: 'Build and save a new autonomous Quick Routine using create_quick_routine for: ',
    prefillOnly: true,
  },
  {
    id: 'brief',
    label: 'Brief My Day',
    icon: Sparkles,
    color: 'text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/50 border-cyan-200/70 dark:border-cyan-800/50',
    prompt: 'Give me a concise 30-second voice briefing of my urgent emails, today’s calendar events, and any items awaiting my approval.',
    prefillOnly: false,
  },
];

export const MobileCompanionApp: React.FC<MobileCompanionAppProps> = ({ onSwitchToDesktop }) => {
  const { isDark, toggleTheme } = useTheme();
  const [tab, setTab] = useState<MobileTab>('agent');
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const [speakReplies, setSpeakReplies] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  // Voice recognition state
  const [isListening, setIsListening] = useState(false);
  const [voiceTarget, setVoiceTarget] = useState<'agent' | 'note'>('agent');
  const recognitionRef = useRef<any>(null);
  const finalVoiceRef = useRef('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Stores
  const { missions, activeMissionId, addMission, addMissionMessage, setActiveMission } = useHQStore() as any;
  const { routines, toggleRoutine } = useRoutineStore();
  const { items: reviewItems, approveItem } = useReviewQueueStore();
  const { events: calendarEvents } = useCalendarStore();
  const { tasks, addTask, toggleTask } = useTaskStore() as any;
  const kbDocs = useKnowledgeBaseStore((s) => s.documents || []);

  // Notes state
  const [notes, setNotes] = useState<MobileNote[]>(() => {
    try {
      const saved = localStorage.getItem(NOTES_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [noteDraft, setNoteDraft] = useState('');

  // Brain & Inbox state
  const [brainQuery, setBrainQuery] = useState('');
  const [memoryEntities, setMemoryEntities] = useState<Array<{ name: string; entityType?: string; observations?: string[] }>>([]);
  const [recentEmails, setRecentEmails] = useState<any[]>([]);
  const [emailsLoading, setEmailsLoading] = useState(false);
  const [quickTaskText, setQuickTaskText] = useState('');

  const activeMission = missions.find((m: any) => m.id === activeMissionId) || missions[0] || null;
  const chatMessages = (activeMission?.history || []).filter(
    (m: any) => !m.metadata?.trace && (m.role === 'user' || m.role === 'assistant') && m.content
  );

  // Persist mobile notes
  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {}
  }, [notes]);

  // Load Memory Graph entities + recent emails when Brain tab opens
  useEffect(() => {
    if (tab !== 'brain') return;
    try {
      const raw = localStorage.getItem('genieflow_memory_graph');
      if (raw) {
        const parsed = JSON.parse(raw);
        setMemoryEntities(Array.isArray(parsed?.entities) ? parsed.entities : []);
      }
    } catch {}

    if (recentEmails.length === 0 && !emailsLoading) {
      setEmailsLoading(true);
      import('@/services/email/EmailServiceAdapter')
        .then(async ({ default: adapter }) => {
          const accs = await adapter.getAccounts();
          if (accs?.[0]?.id) {
            const res = await adapter.getMessages(accs[0].id, { folderId: 'INBOX', pageSize: 12 });
            setRecentEmails(res?.messages || []);
          }
        })
        .catch(() => {})
        .finally(() => setEmailsLoading(false));
    }
  }, [tab]);

  // Support ?voice=1, ?tab=notes|today|brain, and PWA Share Target (?shared_title/text/url)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam === 'today' || tabParam === 'notes' || tabParam === 'brain' || tabParam === 'agent') {
        setTab(tabParam);
      }

      const sharedParts = [
        params.get('shared_title'),
        params.get('shared_text'),
        params.get('shared_url'),
      ].filter((v): v is string => Boolean(v && v.trim()));
      if (sharedParts.length > 0) {
        const combined = sharedParts.join('\n');
        setTab('agent');
        setInput(`Review this shared item and draft a summary or action plan:\n\n${combined}`);
        setLiveStatus('Shared item loaded');
        setTimeout(() => setLiveStatus(''), 2500);
      } else if (params.get('voice') === '1') {
        setTab('agent');
        setTimeout(() => startVoiceCapture('agent'), 350);
      }
    } catch {}
    return () => {
      try {
        recognitionRef.current?.stop();
        window.speechSynthesis?.cancel();
      } catch {}
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length, isSending]);

  const speakText = (text: string) => {
    if (!speakReplies || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const plain = text.replace(/[#*`>_~[\]()]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 600);
      if (!plain) return;
      const utter = new SpeechSynthesisUtterance(plain);
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    } catch {}
  };

  const ensureMissionId = (seedTitle: string): string => {
    if (activeMission?.id) return activeMission.id;
    const newId = addMission({
      title: seedTitle.slice(0, 42) || 'Mobile Session',
      goal: seedTitle,
      workspace: 'Mobile',
    });
    if (newId) setActiveMission(newId);
    return newId || `mobile_${Date.now()}`;
  };

  const handleSendToAgent = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || isSending) return;
    setTab('agent');
    setInput('');
    setIsSending(true);
    setLiveStatus('Thinking…');

    const mid = ensureMissionId(text);
    addMissionMessage(mid, { role: 'user', content: text });

    try {
      const priorHistory = chatMessages.slice(-8).map((m: any) => ({
        role: m.role as 'user' | 'assistant',
        content: String(m.content || ''),
      }));

      const reply = await sovereignAgentOrchestrator.runMission(text, {
        maxTurns: 25,
        missionId: mid,
        conversationHistory: priorHistory,
        onProgress: (p) => {
          if (p.stage === 'tool_call' && p.toolName) {
            setLiveStatus(`Running ${p.toolName.replace(/_/g, ' ')}…`);
          } else if (p.stage === 'thinking') {
            setLiveStatus('Reasoning…');
          }
        },
      });

      addMissionMessage(mid, {
        role: 'assistant',
        content: reply || 'Done.',
        agentName: 'SutraFlow AI',
      });
      speakText(reply || '');
    } catch (err: any) {
      addMissionMessage(mid, {
        role: 'assistant',
        content: `Could not complete request: ${err?.message || 'Connection error'}`,
        agentName: 'SutraFlow AI',
      });
    } finally {
      setIsSending(false);
      setLiveStatus('');
    }
  };

  const startVoiceCapture = (target: 'agent' | 'note') => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setLiveStatus('Voice not supported in this browser');
      return;
    }
    try {
      recognitionRef.current?.stop();
    } catch {}

    setVoiceTarget(target);
    finalVoiceRef.current = '';
    const rec = new SpeechRec();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = 'en-US';

    rec.onstart = () => {
      setIsListening(true);
      setLiveStatus(target === 'note' ? 'Dictating note…' : 'Listening…');
    };
    rec.onresult = (e: any) => {
      let interim = '';
      let finalStr = '';
      for (let i = 0; i < e.results.length; i++) {
        const piece = e.results[i][0]?.transcript || '';
        if (e.results[i].isFinal) finalStr += piece;
        else interim += piece;
      }
      const combined = (finalStr || interim).trim();
      finalVoiceRef.current = finalStr.trim() || combined;
      if (target === 'note') setNoteDraft(combined);
      else setInput(combined);
    };
    rec.onerror = () => {
      setIsListening(false);
      setLiveStatus('');
    };
    rec.onend = () => {
      setIsListening(false);
      const spoken = finalVoiceRef.current.trim();
      setLiveStatus('');
      if (!spoken) return;
      if (target === 'note') {
        handleSaveNote(spoken);
      } else {
        void handleSendToAgent(spoken);
      }
    };

    recognitionRef.current = rec;
    rec.start();
  };

  const toggleVoice = (target: 'agent' | 'note' = 'agent') => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsListening(false);
    } else {
      startVoiceCapture(target);
    }
  };

  const handleSaveNote = (overrideBody?: string) => {
    const body = (overrideBody ?? noteDraft).trim();
    if (!body) return;
    const firstLine = body.split(/\r?\n/)[0].slice(0, 48);
    const newNote: MobileNote = {
      id: `note_${Date.now()}`,
      title: firstLine,
      body,
      createdAt: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    };
    setNotes((prev) => [newNote, ...prev]);
    setNoteDraft('');
  };

  const handleSaveNoteToBrain = (note: MobileNote) => {
    try {
      const raw = localStorage.getItem('genieflow_memory_graph') || '{"entities":[],"relations":[]}';
      const graph = JSON.parse(raw);
      graph.entities = Array.isArray(graph.entities) ? graph.entities : [];
      graph.entities.push({
        name: note.title,
        entityType: 'Mobile_Note',
        observations: [note.body],
      });
      localStorage.setItem('genieflow_memory_graph', JSON.stringify(graph, null, 2));
      setLiveStatus('Saved note to Brain');
      setTimeout(() => setLiveStatus(''), 2000);
    } catch {}
  };

  const handleNewChat = () => {
    const id = addMission({ title: 'Mobile Chat', goal: 'Voice & mobile session', workspace: 'Mobile' });
    if (id) setActiveMission(id);
  };

  const pendingApprovals = reviewItems.filter((i) => i.status === 'ready_for_review');
  const todayStr = new Date().toDateString();
  const todayEvents = calendarEvents.filter((e: any) => {
    const d = e.start || e.startDate;
    return d && new Date(d).toDateString() === todayStr;
  });

  const filteredEntities = brainQuery.trim()
    ? memoryEntities.filter((e) =>
        `${e.name} ${e.entityType || ''} ${(e.observations || []).join(' ')}`
          .toLowerCase()
          .includes(brainQuery.toLowerCase())
      )
    : memoryEntities.slice(0, 12);

  const filteredKbDocs = brainQuery.trim()
    ? kbDocs.filter((d: any) =>
        `${d.title || ''} ${d.content || ''}`.toLowerCase().includes(brainQuery.toLowerCase())
      )
    : kbDocs.slice(0, 6);

  return (
    <div className="fixed inset-0 flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Ultra-Clean 48px Mobile Header */}
      <header className="h-12 shrink-0 px-3 flex items-center justify-between bg-white/95 dark:bg-slate-900/95 border-b border-slate-200/80 dark:border-slate-800 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <img
            src="/logos/sutra-logo.png"
            alt="SutraFlow"
            className="w-6 h-6 object-contain"
            onError={(e) => {
              const img = e.currentTarget;
              img.onerror = null;
              img.src = '/logos/nous-sphere-logo.png';
            }}
          />
          <span className="text-sm font-black tracking-tight">SutraFlow</span>
          {liveStatus && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 truncate max-w-[130px]">
              {liveStatus}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {tab === 'agent' && chatMessages.length > 0 && (
            <button
              type="button"
              onClick={handleNewChat}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="New Chat"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setSpeakReplies((s) => !s)}
            className={cn(
              'p-1.5 rounded-lg transition-colors',
              speakReplies
                ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
            )}
            title={speakReplies ? 'Voice replies ON' : 'Voice replies OFF'}
          >
            {speakReplies ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Toggle Light / Dark"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onSwitchToDesktop}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Switch to Full Desktop UI"
          >
            <Monitor className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Scrollable Viewport */}
      <main className="flex-1 min-h-0 overflow-y-auto px-3 py-3">
        {/* ═══ TAB 1: VOICE & AGENT ═══ */}
        {tab === 'agent' && (
          <div className="flex flex-col min-h-full">
            {chatMessages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-4 space-y-5">
                {/* Big Tap-to-Speak Voice Orb */}
                <div className="flex flex-col items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleVoice('agent')}
                    aria-label={isListening ? 'Stop listening' : 'Tap to speak'}
                    className={cn(
                      'w-20 h-20 rounded-full flex items-center justify-center shadow-xl transition-all active:scale-95',
                      isListening
                        ? 'bg-gradient-to-br from-rose-500 to-red-600 text-white animate-pulse ring-8 ring-rose-500/20'
                        : 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white ring-8 ring-blue-500/15'
                    )}
                  >
                    {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                  </button>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {isListening ? 'Listening… speak now' : 'Tap to speak to SutraFlow'}
                  </p>
                </div>

                {/* 2x3 Quick Mobile Action Chips */}
                <div className="w-full grid grid-cols-2 gap-2">
                  {QUICK_ACTIONS.map((act) => {
                    const Icon = act.icon;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => {
                          if (act.prefillOnly) {
                            setInput(act.prompt);
                          } else {
                            void handleSendToAgent(act.prompt);
                          }
                        }}
                        className={cn(
                          'flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left text-xs font-semibold transition active:scale-[0.98]',
                          act.color
                        )}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{act.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-3 pb-2">
                {chatMessages.map((msg: any, idx: number) => (
                  <div
                    key={msg.id || idx}
                    className={cn('flex w-full', msg.role === 'user' ? 'justify-end' : 'justify-start')}
                  >
                    <div
                      className={cn(
                        'max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                        msg.role === 'user'
                          ? 'bg-blue-600 text-white rounded-br-sm'
                          : 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm shadow-xs'
                      )}
                    >
                      {msg.role === 'user' ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <>
                          <div className="prose prose-sm dark:prose-invert max-w-none">
                            <MarkdownMessage content={String(msg.content || '')} />
                          </div>
                          <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const key = String(msg.id || idx);
                                navigator.clipboard?.writeText(String(msg.content || '')).catch(() => {});
                                setCopiedMsgId(key);
                                setTimeout(() => setCopiedMsgId((prev) => (prev === key ? null : prev)), 1500);
                              }}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                            >
                              {copiedMsgId === String(msg.id || idx) ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-500" />
                                  <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                {isSending && (
                  <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400 px-2 py-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{liveStatus || 'Working…'}</span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}
          </div>
        )}

        {/* ═══ TAB 2: TODAY (APPROVALS, ROUTINES, CALENDAR, TASKS) ═══ */}
        {tab === 'today' && (
          <div className="space-y-4 pb-4">
            {/* Approvals */}
            <section className="space-y-2">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                Needs Approval ({pendingApprovals.length})
              </h2>
              {pendingApprovals.length === 0 ? (
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 text-xs text-slate-500">
                  All clear—no drafts waiting for sign-off.
                </div>
              ) : (
                pendingApprovals.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">{item.summary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => approveItem(item.id)}
                      className="shrink-0 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                  </div>
                ))
              )}
            </section>

            {/* Routines */}
            <section className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Autonomous Routines ({routines.filter((r) => r.isActive).length})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setTab('agent');
                    setInput('Build and save a new autonomous Quick Routine using create_quick_routine that ');
                  }}
                  className="text-[11px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-0.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Routine
                </button>
              </div>
              <div className="space-y-1.5">
                {routines.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{r.title}</p>
                      <p className="text-[10px] text-slate-500 truncate">{r.schedule}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleSendToAgent(`[AUTONOMOUS ROUTINE TRIGGER: ${r.title}]\n${r.instructionsMarkdown}`)}
                        className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400"
                        title="Run Now"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleRoutine(r.id)}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-[10px] font-bold border',
                          r.isActive
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                        )}
                      >
                        {r.isActive ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Today's Calendar */}
            <section className="space-y-2">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                Today&apos;s Schedule ({todayEvents.length})
              </h2>
              {todayEvents.length === 0 ? (
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 text-xs text-slate-500">
                  No events scheduled for today.
                </div>
              ) : (
                todayEvents.map((evt: any) => (
                  <div
                    key={evt.id}
                    className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 flex items-center gap-2.5"
                  >
                    <CalendarDays className="w-4 h-4 text-blue-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{evt.title}</p>
                      <p className="text-[10px] text-slate-500">
                        {new Date(evt.start || evt.startDate).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </section>

            {/* Quick Tasks */}
            <section className="space-y-2">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                Priority Tasks
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!quickTaskText.trim()) return;
                  addTask?.({ title: quickTaskText.trim(), priority: 'high', status: 'pending' });
                  setQuickTaskText('');
                }}
                className="flex gap-1.5"
              >
                <input
                  value={quickTaskText}
                  onChange={(e) => setQuickTaskText(e.target.value)}
                  placeholder="Add quick task…"
                  className="flex-1 rounded-xl px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
                >
                  Add
                </button>
              </form>
              {(tasks || []).slice(0, 6).map((t: any) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggleTask?.(t.id)}
                  className="w-full text-left rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2.5 flex items-center gap-2.5"
                >
                  <CheckCircle2
                    className={cn(
                      'w-4 h-4 shrink-0',
                      t.completed || t.status === 'completed' ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'
                    )}
                  />
                  <span
                    className={cn(
                      'text-xs truncate',
                      (t.completed || t.status === 'completed') && 'line-through text-slate-400'
                    )}
                  >
                    {t.title}
                  </span>
                </button>
              ))}
            </section>
          </div>
        )}

        {/* ═══ TAB 3: NOTES ON THE GO ═══ */}
        {tab === 'notes' && (
          <div className="space-y-3 pb-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2.5">
              <textarea
                rows={3}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Jot or dictate a note, case fact, exhibit idea, or action item…"
                className="w-full text-sm bg-transparent resize-none focus:outline-none placeholder:text-slate-400"
              />
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => toggleVoice('note')}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold',
                    isListening && voiceTarget === 'note'
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400'
                  )}
                >
                  {isListening && voiceTarget === 'note' ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>{isListening && voiceTarget === 'note' ? 'Stop' : 'Dictate'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveNote()}
                  disabled={!noteDraft.trim()}
                  className="px-4 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold disabled:opacity-40"
                >
                  Save Note
                </button>
              </div>
            </div>

            {notes.length === 0 ? (
              <p className="text-center text-xs text-slate-400 py-8">
                No notes yet. Tap Dictate or type above—then turn any note into a draft, exhibit, or action plan.
              </p>
            ) : (
              notes.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium whitespace-pre-wrap text-slate-800 dark:text-slate-200 flex-1">
                      {n.body}
                    </p>
                    <button
                      type="button"
                      onClick={() => setNotes((prev) => prev.filter((x) => x.id !== n.id))}
                      className="text-slate-400 hover:text-rose-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] text-slate-400 mr-auto">{n.createdAt}</span>
                    <button
                      type="button"
                      onClick={() => void handleSendToAgent(`Draft a clean document based on this note:\n\n${n.body}`)}
                      className="px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 text-[10px] font-bold"
                    >
                      Draft Doc
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSendToAgent(`Turn this note into a step-by-step Plan of Action:\n\n${n.body}`)}
                      className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold"
                    >
                      Action Plan
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveNoteToBrain(n)}
                      className="px-2 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 text-[10px] font-bold"
                    >
                      + Brain
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ═══ TAB 4: BRAIN SEARCH & INBOX ═══ */}
        {tab === 'brain' && (
          <div className="space-y-4 pb-4">
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={brainQuery}
                  onChange={(e) => setBrainQuery(e.target.value)}
                  placeholder="Search Brain, Memory Graph & Docs…"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
              {brainQuery.trim() && (
                <button
                  type="button"
                  onClick={() => void handleSendToAgent(`Search my Brain, Memory Graph, and Vault for "${brainQuery.trim()}" and summarize everything relevant.`)}
                  className="px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shrink-0"
                >
                  Ask AI
                </button>
              )}
            </div>

            {/* Memory Graph Entities */}
            <section className="space-y-1.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                Brain Entities ({filteredEntities.length})
              </h2>
              {filteredEntities.length === 0 ? (
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 text-xs text-slate-500">
                  No matching entities in local Memory Graph.
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {filteredEntities.map((ent, idx) => (
                    <button
                      key={`${ent.name}-${idx}`}
                      type="button"
                      onClick={() => void handleSendToAgent(`Pull everything from my Brain and Vault about "${ent.name}".`)}
                      className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {ent.name}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Knowledge Docs */}
            {filteredKbDocs.length > 0 && (
              <section className="space-y-1.5">
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  Vault Documents ({filteredKbDocs.length})
                </h2>
                {filteredKbDocs.map((doc: any) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => void handleSendToAgent(`Summarize vault document "${doc.title}" and list any open action items.`)}
                    className="w-full text-left rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2.5 flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                    <span className="text-xs font-semibold truncate">{doc.title}</span>
                  </button>
                ))}
              </section>
            )}

            {/* Compact Recent Inbox */}
            <section className="space-y-1.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                Recent Inbox ({recentEmails.length})
              </h2>
              {emailsLoading ? (
                <div className="flex items-center gap-2 text-xs text-slate-400 px-1 py-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Loading inbox…</span>
                </div>
              ) : recentEmails.length === 0 ? (
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 text-xs text-slate-500">
                  No recent emails loaded.
                </div>
              ) : (
                recentEmails.slice(0, 8).map((m: any) => {
                  const fromStr = typeof m.from === 'object' ? (m.from?.name || m.from?.email || 'Unknown') : String(m.from || 'Unknown');
                  return (
                    <div
                      key={m.id}
                      className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{fromStr}</p>
                        <p className="text-[11px] text-slate-500 truncate">{m.subject || '(No Subject)'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleSendToAgent(`Review this email from ${fromStr} ("${m.subject}") and draft a reply or schedule it on my calendar.`)}
                        className="shrink-0 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 text-[10px] font-bold flex items-center gap-1"
                      >
                        <Mail className="w-3 h-3" />
                        Act
                      </button>
                    </div>
                  );
                })
              )}
            </section>
          </div>
        )}
      </main>

      {/* Sleek 1-Line Mobile Composer (visible on Agent tab) */}
      {tab === 'agent' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSendToAgent();
          }}
          className="shrink-0 px-3 py-2 bg-white/95 dark:bg-slate-900/95 border-t border-slate-200/80 dark:border-slate-800 flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask, draft, plan, or search brain…"
            className="flex-1 rounded-full px-3.5 py-2 text-sm bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
          <button
            type="button"
            onClick={() => toggleVoice('agent')}
            aria-label="Voice input"
            className={cn(
              'h-9 w-9 rounded-full flex items-center justify-center shrink-0 transition',
              isListening && voiceTarget === 'agent'
                ? 'bg-rose-600 text-white animate-pulse'
                : 'bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400'
            )}
          >
            {isListening && voiceTarget === 'agent' ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label="Send"
            className="h-9 w-9 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}

      {/* Clean 4-Tab Mobile Bottom Bar */}
      <nav
        aria-label="Mobile Companion Navigation"
        className="h-14 shrink-0 bg-white dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-800 px-2 pb-[env(safe-area-inset-bottom)] flex items-center justify-around"
      >
        {[
          { id: 'agent' as const, label: 'Voice HQ', icon: Mic },
          { id: 'today' as const, label: 'Today', icon: CalendarDays, badge: pendingApprovals.length },
          { id: 'notes' as const, label: 'Notes', icon: StickyNote, badge: notes.length },
          { id: 'brain' as const, label: 'Brain', icon: Brain },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'relative flex flex-col items-center justify-center gap-0.5 min-w-[64px] py-1 rounded-xl transition-colors',
                active ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-slate-500 dark:text-slate-400'
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none">{item.label}</span>
              {item.badge ? (
                <span className="absolute top-0.5 right-3 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
