import React, { useEffect, useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Zap,
  BookOpen,
  LayoutDashboard,
  Settings,
  ArrowRight,
  Command,
  X,
  Bot,
  Brain,
  Cpu,
  HardDrive,
  Mail,
  Calendar,
  CheckSquare,
  Sparkles,
  Play,
  Sliders,
} from 'lucide-react';
import { useQuickActions, CommandCategory } from '../../hooks/useQuickActions';
import { useNavigate } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { useAssistantStore } from '../../store/assistantStore';
import { useRoutineStore } from '../../store/routineStore';
import { useActiveContext } from '../../hooks/useActiveContext';
import { switchAIProvider } from '../../services/ai/aiServiceFactory';
import { toast } from 'sonner';

interface ActionItem {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  badge?: string;
  category: 'commands' | 'actions' | 'models';
  keywords?: string[];
  onSelect: () => void;
}

const VISIBLE_TABS: Array<{ id: CommandCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'commands', label: 'Pages' },
  { id: 'actions', label: 'Actions' },
  { id: 'models', label: 'Models' },
];

export const CommandPalette: React.FC = () => {
  const {
    isPaletteOpen,
    setPaletteOpen,
    searchTerm,
    setSearchTerm,
    activeCategory,
    setActiveCategory,
    recordActionExecution,
  } = useQuickActions();

  const [selectedIndex, setSelectedIndex] = useState(0);
  const { assistants } = useAssistantStore();
  const { routines } = useRoutineStore();
  const { activeDocument, setActiveModel } = useActiveContext();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  // Normalize any legacy category from persisted/external callers into our 4 clean tabs
  const normalizedCategory: CommandCategory =
    activeCategory === 'commands' || activeCategory === 'actions' || activeCategory === 'models'
      ? activeCategory
      : 'all';

  // Global shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(!isPaletteOpen);
      }
      if (e.key === 'Escape' && isPaletteOpen) {
        setPaletteOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPaletteOpen, setPaletteOpen]);

  // Auto-focus input when opened
  useEffect(() => {
    if (isPaletteOpen) {
      setTimeout(() => inputRef.current?.focus(), 10);
      setSelectedIndex(0);
    }
  }, [isPaletteOpen]);

  const handleAction = (item: ActionItem) => {
    recordActionExecution(item.id);
    item.onSelect();
    setPaletteOpen(false);
    setSearchTerm('');
    setActiveCategory('all');
  };

  const allItems: ActionItem[] = useMemo(() => {
    const items: ActionItem[] = [
      // QUICK ACTIONS
      ...(activeDocument
        ? [
            {
              id: 'action-analyze-active',
              title: `Analyze "${activeDocument.name}"`,
              description: 'Open in Workbench to summarize key takeaways, dates, and action items',
              icon: <Brain className="h-4 w-4 text-blue-600 dark:text-sky-400" />,
              badge: 'Active File',
              category: 'actions' as const,
              keywords: ['analyze', 'summarize', 'active', 'document', activeDocument.name.toLowerCase()],
              onSelect: () => {
                sessionStorage.setItem(
                  'sutraflow_pending_workbench_prompt',
                  `Analyze the active document "${activeDocument.name}" and summarize key facts, dates, and recommended next steps.`
                );
                navigate('/workbench');
              },
            },
          ]
        : []),
      {
        id: 'action-new-mission',
        title: 'Start New Mission in Agent HQ',
        description: 'Launch a multi-step agent mission with live tool execution',
        icon: <Zap className="h-4 w-4 text-blue-600 dark:text-sky-400" />,
        badge: 'Agent HQ',
        category: 'actions',
        keywords: ['mission', 'new', 'agent', 'hq', 'run', 'start'],
        onSelect: () => navigate('/hq'),
      },
      {
        id: 'action-new-workbench',
        title: 'Open Fresh Workbench Session',
        description: 'Start a clean chat, draft documents, or run workflows',
        icon: <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />,
        badge: 'Workbench',
        category: 'actions',
        keywords: ['chat', 'workbench', 'draft', 'write', 'new'],
        onSelect: () => navigate('/workbench'),
      },
      {
        id: 'action-open-calendar',
        title: 'View Schedule & Add Event',
        description: 'Open Calendar to review upcoming events or schedule something new',
        icon: <Calendar className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
        badge: 'Calendar',
        category: 'actions',
        keywords: ['schedule', 'event', 'meeting', 'deadline', 'calendar'],
        onSelect: () => navigate('/calendar'),
      },

      // ACTIVE ROUTINES (dynamic from routineStore)
      ...routines
        .filter((r) => r.isActive)
        .slice(0, 6)
        .map((r) => ({
          id: `routine-${r.id}`,
          title: `Run Routine: ${r.title}`,
          description: r.description || `Scheduled: ${r.schedule}`,
          icon: <Play className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
          badge: r.schedule,
          category: 'actions' as const,
          keywords: ['routine', 'workflow', 'automation', r.title.toLowerCase(), r.category],
          onSelect: () => {
            sessionStorage.setItem(
              'sutraflow_pending_workbench_prompt',
              `Execute routine "${r.title}":\n\n${r.instructionsMarkdown}`
            );
            navigate('/workbench');
          },
        })),

      // ASSISTANTS (dynamic from assistantStore)
      ...assistants.slice(0, 6).map((a) => ({
        id: `assistant-${a.id}`,
        title: `Chat with ${a.name}`,
        description: a.description || a.type || 'Custom Assistant',
        icon: <Bot className="h-4 w-4 text-blue-600 dark:text-sky-400" />,
        badge: 'Assistant',
        category: 'actions' as const,
        keywords: ['assistant', 'agent', a.name.toLowerCase(), a.type?.toLowerCase() || ''],
        onSelect: () => navigate(`/workbench?assistant=${a.id}`),
      })),

      // PAGES (Navigation)
      {
        id: 'nav-dashboard',
        title: 'Dashboard',
        description: 'Overview of schedule, routines, inbox pulse, and active work',
        icon: <LayoutDashboard className="h-4 w-4 text-blue-600 dark:text-sky-400" />,
        category: 'commands',
        keywords: ['home', 'dashboard', 'overview'],
        onSelect: () => navigate('/dashboard'),
      },
      {
        id: 'nav-hq',
        title: 'Agent HQ',
        description: 'Manage projects, missions, and autonomous agent runs',
        icon: <Zap className="h-4 w-4 text-blue-600 dark:text-sky-400" />,
        category: 'commands',
        keywords: ['hq', 'agents', 'missions', 'projects'],
        onSelect: () => navigate('/hq'),
      },
      {
        id: 'nav-workbench',
        title: 'Workbench',
        description: 'Interactive AI workspace, chat history, and pinned workflows',
        icon: <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />,
        category: 'commands',
        keywords: ['workbench', 'chat', 'draft', 'assistant'],
        onSelect: () => navigate('/workbench'),
      },
      {
        id: 'nav-calendar',
        title: 'Calendar',
        description: 'Month, week, and agenda views with external .ics sync',
        icon: <Calendar className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
        category: 'commands',
        keywords: ['calendar', 'events', 'schedule', 'dates'],
        onSelect: () => navigate('/calendar'),
      },
      {
        id: 'nav-tasks',
        title: 'Tasks',
        description: 'Track action items, follow-ups, and due dates',
        icon: <CheckSquare className="h-4 w-4 text-amber-600 dark:text-amber-400" />,
        category: 'commands',
        keywords: ['tasks', 'todo', 'checklist'],
        onSelect: () => navigate('/tasks'),
      },
      {
        id: 'nav-email',
        title: 'Email',
        description: 'Unified inbox with triage buckets, search, and AI handoff',
        icon: <Mail className="h-4 w-4 text-blue-600 dark:text-sky-400" />,
        category: 'commands',
        keywords: ['email', 'mail', 'inbox', 'imap', 'gmail'],
        onSelect: () => navigate('/email'),
      },
      {
        id: 'nav-knowledge',
        title: 'Knowledge',
        description: 'Memory vault, indexed documents, and saved references',
        icon: <BookOpen className="h-4 w-4 text-sky-600 dark:text-sky-400" />,
        category: 'commands',
        keywords: ['knowledge', 'kb', 'vault', 'memory', 'docs'],
        onSelect: () => navigate('/knowledge'),
      },
      {
        id: 'nav-drive',
        title: 'Drive',
        description: 'Browse connected local folders and cloud drives',
        icon: <HardDrive className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
        category: 'commands',
        keywords: ['drive', 'files', 'folders', 'explorer'],
        onSelect: () => navigate('/genie-drive'),
      },
      {
        id: 'nav-settings',
        title: 'Settings',
        description: 'AI providers, local GPU setup, appearance, and connected accounts',
        icon: <Settings className="h-4 w-4 text-slate-600 dark:text-slate-400" />,
        category: 'commands',
        keywords: ['settings', 'preferences', 'config', 'api', 'keys'],
        onSelect: () => navigate('/settings'),
      },

      // MODELS (Actual live local + cloud models)
      {
        id: 'model-rtx-deepseek',
        title: 'Local RTX 4090 · DeepSeek R1 32B',
        description: 'Private on-device deep reasoning via local Ollama (zero cloud cost)',
        icon: <Cpu className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
        badge: 'Local GPU',
        category: 'models',
        keywords: ['local', 'ollama', 'rtx', '4090', 'gpu', 'deepseek', 'private'],
        onSelect: () => {
          switchAIProvider('private');
          setActiveModel('deepseek-r1:32b');
          toast.success('Switched to Local RTX 4090 (deepseek-r1:32b)');
        },
      },
      {
        id: 'model-rtx-qwen',
        title: 'Local RTX 4090 · Qwen4 Fable-5 35B-A3B',
        description: '134 tok/s local Fable-5 agentic & coding MoE (3B active)',
        icon: <Cpu className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
        badge: 'Local GPU',
        category: 'models',
        keywords: ['local', 'ollama', 'rtx', '4090', 'gpu', 'qwen', 'qwen4', 'fable', 'private'],
        onSelect: () => {
          switchAIProvider('private');
          setActiveModel('qwen4-fable:35b-a3b');
          toast.success('Switched to Local RTX 4090 (qwen4-fable:35b-a3b)');
        },
      },
      {
        id: 'model-gemini-pro',
        title: 'Google Gemini 3.1 Pro',
        description: 'Flagship multimodal reasoning for complex analysis and planning',
        icon: <Brain className="h-4 w-4 text-blue-600 dark:text-sky-400" />,
        badge: 'Cloud',
        category: 'models',
        keywords: ['gemini', 'google', 'pro', '3.1', 'cloud'],
        onSelect: () => {
          switchAIProvider('gemini');
          setActiveModel('gemini-3.1-pro-preview');
          toast.success('Switched to Gemini 3.1 Pro');
        },
      },
      {
        id: 'model-gemini-flash',
        title: 'Google Gemini 3 Flash',
        description: 'High-speed multimodal responses and document processing',
        icon: <Zap className="h-4 w-4 text-blue-600 dark:text-sky-400" />,
        badge: 'Fast',
        category: 'models',
        keywords: ['gemini', 'google', 'flash', 'fast', 'cloud'],
        onSelect: () => {
          switchAIProvider('gemini');
          setActiveModel('gemini-3-flash-preview');
          toast.success('Switched to Gemini 3 Flash');
        },
      },
      {
        id: 'model-groq-llama',
        title: 'Groq · Llama 3.3 70B',
        description: 'Ultra-low latency generation for quick summaries and edits',
        icon: <Sliders className="h-4 w-4 text-amber-600 dark:text-amber-400" />,
        badge: 'Fast',
        category: 'models',
        keywords: ['groq', 'llama', 'fast', 'speed'],
        onSelect: () => {
          switchAIProvider('groq');
          setActiveModel('llama-3.3-70b-versatile');
          toast.success('Switched to Groq Llama 3.3 70B');
        },
      },
    ];

    return items;
  }, [activeDocument, routines, assistants, navigate, setActiveModel]);

  const filteredItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return allItems.filter((item) => {
      if (normalizedCategory !== 'all' && item.category !== normalizedCategory) {
        return false;
      }
      if (!query) return true;

      return (
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.badge?.toLowerCase().includes(query) ||
        item.keywords?.some((k) => k.toLowerCase().includes(query))
      );
    });
  }, [allItems, searchTerm, normalizedCategory]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (filteredItems.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + (filteredItems.length || 1)) % (filteredItems.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        handleAction(filteredItems[selectedIndex]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const ids = VISIBLE_TABS.map((t) => t.id);
      const nextIdx = (ids.indexOf(normalizedCategory) + 1) % ids.length;
      setActiveCategory(ids[nextIdx]);
      setSelectedIndex(0);
    }
  };

  return (
    <AnimatePresence>
      {isPaletteOpen && (
        <div className="fixed inset-0 z-[9999] flex items-start justify-center pt-[12vh] p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPaletteOpen(false)}
            className="fixed inset-0 bg-slate-900/40 dark:bg-slate-950/70 backdrop-blur-sm"
          />

          {/* Command Palette Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -12 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className="relative w-full max-w-xl bg-white/95 dark:bg-[#0b1120]/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 rounded-2xl shadow-2xl shadow-slate-900/15 dark:shadow-black/60 overflow-hidden flex flex-col max-h-[72vh]"
            onKeyDown={handleKeyDown}
          >
            {/* Search Header */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60">
              <Search className="h-4.5 w-4.5 text-blue-600 dark:text-sky-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSelectedIndex(0);
                }}
                placeholder="Search pages, actions, models, or routines..."
                className="flex-1 bg-transparent border-none outline-none text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedIndex(0);
                    inputRef.current?.focus();
                  }}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Clear search"
                >
                  <X size={14} />
                </button>
              )}
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                <Command size={10} />
                <span>K</span>
              </div>
            </div>

            {/* Clean 4-Tab Filter Row (no scrollbars) */}
            <div className="flex items-center gap-1.5 px-4 py-2 bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200/70 dark:border-slate-800/80">
              {VISIBLE_TABS.map((tab) => {
                const isActive = normalizedCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(tab.id);
                      setSelectedIndex(0);
                      inputRef.current?.focus();
                    }}
                    className={cn(
                      'px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                      isActive
                        ? 'bg-gradient-to-r from-[#0f172a] to-[#1e3a8a] text-white shadow-xs dark:from-blue-600 dark:to-indigo-600'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/70'
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Results List */}
            <div className="flex-1 overflow-y-auto py-2 px-2">
              {filteredItems.length === 0 ? (
                <div className="py-12 text-center">
                  <Search className="h-7 w-7 text-slate-300 dark:text-slate-600 mx-auto mb-2.5" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No matches found</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                    Try searching for Email, Calendar, RTX, Gemini, or a routine name
                  </p>
                </div>
              ) : (
                <div className="space-y-0.5">
                  {filteredItems.map((item, idx) => {
                    const isSelected = selectedIndex === idx;
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleAction(item)}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={cn(
                          'group flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-100 border',
                          isSelected
                            ? 'bg-blue-50/90 dark:bg-blue-500/15 border-blue-200/90 dark:border-blue-500/35 text-slate-900 dark:text-white'
                            : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
                        )}
                      >
                        <div
                          className={cn(
                            'h-8 w-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors',
                            isSelected
                              ? 'bg-white dark:bg-slate-900 border-blue-200 dark:border-blue-500/40 shadow-2xs'
                              : 'bg-slate-100/80 dark:bg-slate-800/80 border-slate-200/70 dark:border-slate-700/60'
                          )}
                        >
                          {item.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold truncate text-slate-900 dark:text-slate-100">
                              {item.title}
                            </span>
                            {item.badge && (
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-500 dark:text-slate-400 shrink-0">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {item.description}
                          </p>
                        </div>
                        <ArrowRight
                          className={cn(
                            'h-3.5 w-3.5 text-blue-600 dark:text-sky-400 shrink-0 transition-all',
                            isSelected ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-1'
                          )}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Clean Footer */}
            <div className="px-4 py-2 bg-slate-50/90 dark:bg-slate-950/70 border-t border-slate-200/80 dark:border-slate-800/80 flex justify-between items-center text-[10px] text-slate-500 dark:text-slate-400 font-mono">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <kbd className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1 py-0.5 rounded text-slate-600 dark:text-slate-300">
                    ↑↓
                  </kbd>
                  <span>Navigate</span>
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1 py-0.5 rounded text-slate-600 dark:text-slate-300">
                    Enter
                  </kbd>
                  <span>Open</span>
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1 py-0.5 rounded text-slate-600 dark:text-slate-300">
                    Tab
                  </kbd>
                  <span>Filter</span>
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1 py-0.5 rounded text-slate-600 dark:text-slate-300">
                    Esc
                  </kbd>
                  <span>Close</span>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-blue-600 dark:text-sky-400 font-sans font-semibold">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>SutraFlow Ready</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
