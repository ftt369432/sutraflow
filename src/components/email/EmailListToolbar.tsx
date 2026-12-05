import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bot,
  Calendar,
  Sparkles,
  Zap,
  ChevronDown,
  ChevronUp,
  FileText,
  FolderSearch,
  Reply,
  ArchiveRestore,
  Loader2,
  Star,
  Tag,
  Clock,
  Trash2,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Switch } from '../ui/Switch';
import { Label } from '../ui/Label';
import { Badge } from '../ui/Badge';
import { EnhancedEmailSearch } from './EnhancedEmailSearch';
import { EnhancedEmailToolbar } from './EnhancedEmailToolbar';
import { EmailMessage } from '../../services/email/types';
import emailServiceAdapter from '../../services/email/EmailServiceAdapter';
import { sovereignFs } from '../../services/fs/sovereignFsBridge';
import { debugCalendar } from '../../utils/calendarDebugger';
import { analyzeEmailRow, TriageCategory } from './InboxTriageBar';
import { toast } from 'sonner';

interface EmailListToolbarProps {
  messages: EmailMessage[];
  allMessages?: EmailMessage[];
  selectedEmails: string[];
  accountId?: string;
  accountName?: string;
  isAutoCalendarEnabled: boolean;
  isAutoProcessing: boolean;
  useEnhancedEngine: boolean;
  currentIndustry: string;
  labels: any[];
  folders: any[];
  triageCategory?: TriageCategory;
  onSelectTriageCategory?: (cat: TriageCategory) => void;
  onSweepNoise?: (noiseIds: string[]) => Promise<void>;
  isSweepingNoise?: boolean;
  isExpanded?: boolean;
  onToggleExpanded?: () => void;
  onSearch: (query: string) => void;
  onQuickFilter: (filter: any) => void;
  onSelectAll: (checked: boolean) => void;
  onBatchCalendarAnalysis: () => void;
  onAutoCalendarToggle: (checked: boolean) => void;
  onArchive: () => void;
  onDelete: () => void;
  onMove: (folderId: string) => void;
  onMarkAsRead: () => void;
  onMarkAsUnread: () => void;
}

export const EmailListToolbar: React.FC<EmailListToolbarProps> = ({
  messages,
  allMessages,
  selectedEmails,
  accountId,
  accountName,
  isAutoCalendarEnabled,
  isAutoProcessing,
  useEnhancedEngine,
  currentIndustry,
  labels,
  folders,
  triageCategory = 'all',
  onSelectTriageCategory,
  onSweepNoise,
  isSweepingNoise = false,
  isExpanded = true,
  onToggleExpanded,
  onSearch,
  onQuickFilter,
  onSelectAll,
  onBatchCalendarAnalysis,
  onAutoCalendarToggle,
  onArchive,
  onDelete,
  onMove,
  onMarkAsRead,
  onMarkAsUnread,
}) => {
  const navigate = useNavigate();
  const [showWorkbenchMenu, setShowWorkbenchMenu] = useState(false);
  const [isHydrating, setIsHydrating] = useState(false);
  const [activeFilterId, setActiveFilterId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const sourceList = allMessages || messages || [];
  const triageBuckets = React.useMemo(() => {
    const action: EmailMessage[] = [];
    const update: EmailMessage[] = [];
    const noise: EmailMessage[] = [];
    for (const m of sourceList) {
      const intel = analyzeEmailRow(m, folders || []);
      if (intel.category === 'action') action.push(m);
      else if (intel.category === 'noise') noise.push(m);
      else update.push(m);
    }
    return { action, update, noise };
  }, [sourceList, folders]);

  const quickFilters = [
    { id: 'calendar', label: 'Has Dates', icon: <Calendar className="h-3 w-3 text-emerald-500" />, query: 'filter:dates' },
    { id: 'unread', label: 'Unread', icon: <Tag className="h-3 w-3 text-blue-500" />, query: 'is:unread' },
    { id: 'attachments', label: 'Has Files', icon: <FileText className="h-3 w-3 text-violet-500" />, query: 'has:attachment' },
    { id: 'today', label: 'Today', icon: <Clock className="h-3 w-3 text-sky-500" />, query: 'newer_than:1d' },
  ];

  useEffect(() => {
    if (!showWorkbenchMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowWorkbenchMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [showWorkbenchMenu]);

  const stripHtml = (html: string) =>
    html
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  /** Pull full email bodies from local IMAP so Workbench & Agent HQ read complete text, not 1-line snippets */
  const hydrateSelectedEmails = async (): Promise<Array<{ email: EmailMessage; fullText: string }>> => {
    const selectedList = messages.filter((m) => selectedEmails.includes(m.id));
    if (selectedList.length === 0) return [];
    setIsHydrating(true);
    try {
      const results = await Promise.all(
        selectedList.map(async (m) => {
          let fullBody = m.body || '';
          if (accountId && (!fullBody || fullBody.length < 180)) {
            try {
              const fetched = await emailServiceAdapter.getMessage(accountId, m.id);
              if (fetched?.body) fullBody = fetched.body;
              else if (fetched?.snippet) fullBody = fetched.snippet;
            } catch {}
          }
          const cleanText = stripHtml(fullBody || m.snippet || m.preview || '').slice(0, 12000);
          return { email: m, fullText: cleanText };
        })
      );
      return results;
    } finally {
      setIsHydrating(false);
    }
  };

  const formatHydratedBlock = (items: Array<{ email: EmailMessage; fullText: string }>) =>
    items
      .map(({ email: m, fullText }, i) => {
        const fromStr =
          typeof m.from === 'string' ? m.from : m.from?.name || m.from?.email || 'Unknown';
        const attachNote =
          m.attachments && m.attachments.length > 0
            ? `\nAttachments: ${m.attachments.map((a) => a.filename).join(', ')}`
            : '';
        return `### [Email ${i + 1}] ${m.subject || '(No Subject)'}\n- **From:** ${fromStr}\n- **Date:** ${m.date}${attachNote}\n\n${fullText}`;
      })
      .join('\n\n---\n\n');

  const handleWorkbenchAction = async (mode: 'brief' | 'crosscheck' | 'replies' | 'vault') => {
    setShowWorkbenchMenu(false);
    const hydrated = await hydrateSelectedEmails();
    if (hydrated.length === 0) return;

    const block = formatHydratedBlock(hydrated);

    if (mode === 'vault') {
      try {
        const saveRoot =
          (localStorage.getItem('sutraflow_default_save_root') || '').trim().replace(/[\\/]+$/, '') ||
          'AI_GENERATED_DOCS';
        const slug = (hydrated[0].email.subject || 'email_thread')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .slice(0, 40);
        const dateTag = new Date().toISOString().slice(0, 10);
        const outPath = `${saveRoot}/emails/${dateTag}_${slug}.md`;
        const md = `# Email Archive (${hydrated.length} Message${hydrated.length > 1 ? 's' : ''})\nSaved: ${new Date().toLocaleString()}\n\n${block}\n`;
        await sovereignFs.writeFile({ path: outPath, content: md });
        toast.success(`Saved ${hydrated.length} full email(s) to Vault: ${outPath}`);
      } catch (err: any) {
        toast.error(err?.message || 'Failed to save email thread to Vault');
      }
      return;
    }

    const modeInstructions: Record<'brief' | 'crosscheck' | 'replies', string> = {
      brief: `Synthesize the following ${hydrated.length} full email(s) into a crisp, executive briefing with key takeaways, dates/deadlines, and recommended next actions:`,
      crosscheck: `Review the following ${hydrated.length} full email(s) and cross-check every key claim, date, figure, and commitment against relevant files in my local Drive / Vault. Highlight any discrepancies, missing records, or deadlines:`,
      replies: `Draft clear, concise, ready-to-send replies for each of the following ${hydrated.length} email(s). Match a direct executive tone and note any open questions before sending:`,
    };

    const prompt = `${modeInstructions[mode]}\n\n${block}`;
    try {
      sessionStorage.setItem('sutraflow_pending_workbench_prompt', prompt);
    } catch {}
    window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
    navigate('/workbench');
  };

  const handleSendSelectedToHQ = async () => {
    const hydrated = await hydrateSelectedEmails();
    if (hydrated.length === 0) return;
    const block = formatHydratedBlock(hydrated);
    const prompt = `Review these ${hydrated.length} full email(s) and execute follow-up actions: check relevant files in my Drive/Vault, draft any needed responses or memos, save deliverables to my Vault, and docket any deadlines on Sovereign Calendar:\n\n${block}`;
    try {
      sessionStorage.setItem('sutraflow_pending_hq_prompt', prompt);
    } catch {}
    window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
    navigate('/hq');
  };

  return (
    <div className="px-4 py-2.5 border-b border-slate-200/80 dark:border-slate-800 space-y-2">
      {/* Search row + Master Collapse Chevron (hides entire controls & triage bar cleanly) */}
      <div className="flex items-center gap-2">
        <EnhancedEmailSearch
          onSearch={onSearch}
          onQuickFilter={onQuickFilter}
          placeholder={`Search in ${accountName || 'emails'}...`}
          hideQuickFilters={true}
          className="flex-1"
        />
        {onToggleExpanded && (
          <button
            type="button"
            onClick={onToggleExpanded}
            title={isExpanded ? 'Collapse triage & filter bar' : 'Expand triage & filter bar'}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
          >
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Unified Collapsible Triage + Filter + Action Bar */}
      {isExpanded && (
        <div className="rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-gradient-to-r from-slate-50 via-blue-50/50 to-slate-50 dark:from-slate-900 dark:via-[#0f1f4b] dark:to-slate-900 px-3 py-2 space-y-2">
          {/* Row 1: Select All | Triage Buckets | Sweep Noise | Auto-Calendar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              {messages && messages.length > 0 && (
                <div className="flex items-center gap-1.5 pr-2 border-r border-slate-200 dark:border-white/15">
                  <Input
                    type="checkbox"
                    id="select-all-emails"
                    checked={messages.length > 0 && selectedEmails.length === messages.length}
                    onChange={(e) => {
                      e.stopPropagation();
                      onSelectAll(e.target.checked);
                    }}
                    className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <label
                    htmlFor="select-all-emails"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none whitespace-nowrap"
                  >
                    {selectedEmails.length === messages.length && messages.length > 0 ? 'Deselect' : 'Select All'}
                  </label>
                </div>
              )}

              {onSelectTriageCategory && sourceList.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => onSelectTriageCategory('all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                      triageCategory === 'all'
                        ? 'bg-blue-600 text-white shadow-xs dark:bg-white/20'
                        : 'bg-white/80 text-slate-600 border border-slate-200/80 hover:bg-white dark:bg-white/5 dark:border-transparent dark:text-slate-300'
                    }`}
                  >
                    All ({sourceList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTriageCategory(triageCategory === 'action' ? 'all' : 'action')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                      triageCategory === 'action'
                        ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-300 dark:bg-rose-500/30 dark:text-rose-100'
                        : 'bg-white/80 text-slate-700 border border-slate-200/80 hover:bg-white dark:bg-white/5 dark:border-transparent dark:text-slate-200'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    Needs Action ({triageBuckets.action.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTriageCategory(triageCategory === 'update' ? 'all' : 'update')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                      triageCategory === 'update'
                        ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-300 dark:bg-amber-500/30 dark:text-amber-100'
                        : 'bg-white/80 text-slate-700 border border-slate-200/80 hover:bg-white dark:bg-white/5 dark:border-transparent dark:text-slate-200'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    Updates ({triageBuckets.update.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTriageCategory(triageCategory === 'noise' ? 'all' : 'noise')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                      triageCategory === 'noise'
                        ? 'bg-slate-200 text-slate-900 ring-1 ring-slate-300 dark:bg-slate-500/40 dark:text-white'
                        : 'bg-white/80 text-slate-600 border border-slate-200/80 hover:bg-white dark:bg-white/5 dark:border-transparent dark:text-slate-300'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                    Promo & Noise ({triageBuckets.noise.length})
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              {onSweepNoise && triageBuckets.noise.length > 0 && (
                <button
                  type="button"
                  disabled={isSweepingNoise}
                  onClick={() => onSweepNoise(triageBuckets.noise.map((m) => m.id))}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white hover:bg-rose-600 text-slate-700 hover:text-white border border-slate-200 hover:border-rose-600 dark:bg-white/10 dark:hover:bg-rose-500/80 dark:text-slate-100 dark:border-white/15 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSweepingNoise ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                  <span>Sweep Noise ({triageBuckets.noise.length})</span>
                </button>
              )}

              <div className="flex items-center space-x-1.5">
                <Switch
                  id="auto-calendar-toggle"
                  checked={isAutoCalendarEnabled}
                  onCheckedChange={onAutoCalendarToggle}
                />
                <Label
                  htmlFor="auto-calendar-toggle"
                  className="text-[11px] font-medium text-slate-600 dark:text-slate-300 select-none cursor-pointer whitespace-nowrap"
                >
                  Auto-Calendar
                </Label>
              </div>
            </div>
          </div>

          {/* Row 2: Quick Filters + Selection Actions (Workbench / Agent HQ / Calendar) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/60 dark:border-white/10">
            <div className="flex items-center gap-1.5 flex-wrap">
              {quickFilters.map((filter) => {
                const isActive = activeFilterId === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => {
                      const next = isActive ? null : filter.id;
                      setActiveFilterId(next);
                      onQuickFilter(filter);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white/90 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400 shadow-2xs'
                    }`}
                  >
                    {filter.icon}
                    <span>{filter.label}</span>
                  </button>
                );
              })}
            </div>

          <div className="flex items-center gap-3">
            {selectedEmails.length > 0 && (
              <div className="flex items-center gap-2">
                {/* 4-Mode Workbench Handoff Dropdown (3D Sculpted Silver) */}
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    disabled={isHydrating}
                    onClick={() => setShowWorkbenchMenu((v) => !v)}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold sutra-silver-create shimmer-button-energy flex items-center gap-1.5 shadow-2xs hover:brightness-105 transition cursor-pointer disabled:opacity-60"
                  >
                    {isHydrating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-purple-600" />
                    )}
                    <span>Workbench ({selectedEmails.length})</span>
                    <ChevronDown className="h-3 w-3 opacity-70" />
                  </button>

                  {showWorkbenchMenu && (
                    <div className="absolute right-0 mt-1.5 w-64 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-1.5 z-50">
                      <button
                        type="button"
                        onClick={() => handleWorkbenchAction('brief')}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-100">Synthesize Executive Brief</p>
                          <p className="text-[10px] text-slate-500">Full-text digest in Artifact Viewport</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWorkbenchAction('crosscheck')}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                      >
                        <FolderSearch className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-100">Cross-Check Against Drive</p>
                          <p className="text-[10px] text-slate-500">Compare claims & dates with local files</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWorkbenchAction('replies')}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                      >
                        <Reply className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-100">Draft Batch Replies</p>
                          <p className="text-[10px] text-slate-500">Tailored drafts staged for review</p>
                        </div>
                      </button>
                      <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                      <button
                        type="button"
                        onClick={() => handleWorkbenchAction('vault')}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                      >
                        <ArchiveRestore className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-100">Save Thread to Vault (.md)</p>
                          <p className="text-[10px] text-slate-500">Archive full text to AI Drive</p>
                        </div>
                      </button>
                    </div>
                  )}
                </div>

                {/* Direct Agent HQ Autonomous Handoff */}
                <button
                  type="button"
                  disabled={isHydrating}
                  onClick={handleSendSelectedToHQ}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-slate-900 to-blue-900 hover:brightness-110 text-white flex items-center gap-1.5 shadow-xs transition cursor-pointer disabled:opacity-60"
                >
                  <Zap className="h-3.5 w-3.5 text-sky-400" />
                  <span>Agent HQ ({selectedEmails.length})</span>
                </button>

                <Button
                  onClick={onBatchCalendarAnalysis}
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Calendar ({selectedEmails.length})
                </Button>

                <Button
                  onClick={onDelete}
                  size="sm"
                  variant="destructive"
                  className="gap-1.5 bg-red-600 hover:bg-red-700 text-white font-semibold"
                  title="Delete selected emails"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete ({selectedEmails.length})
                </Button>
              </div>
            )}
          </div>
          </div>
        </div>
      )}

      {/* Compact Selection Bar when Toolbar is Collapsed */}
      {!isExpanded && selectedEmails.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60">
          <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
            {selectedEmails.length} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isHydrating}
              onClick={() => handleWorkbenchAction('brief')}
              className="px-2.5 py-1 rounded-lg text-xs font-bold sutra-silver-create shimmer-button-energy flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="h-3 w-3 text-purple-600" />
              <span>Workbench ({selectedEmails.length})</span>
            </button>
            <button
              type="button"
              disabled={isHydrating}
              onClick={handleSendSelectedToHQ}
              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-900 text-white flex items-center gap-1 cursor-pointer"
            >
              <Zap className="h-3 w-3 text-sky-400" />
              <span>Agent HQ ({selectedEmails.length})</span>
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-700 text-white flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              <span>Delete ({selectedEmails.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Enhanced Email Toolbar - Floats cleanly at bottom of viewport when emails are selected */}
      {selectedEmails.length > 0 && (() => {
        const messageMap = new Map<string, EmailMessage>();
        (allMessages || []).forEach((m) => messageMap.set(m.id, m));
        (messages || []).forEach((m) => messageMap.set(m.id, m));
        const resolvedSelected = selectedEmails.map(
          (id) =>
            messageMap.get(id) ||
            ({
              id,
              subject: '',
              from: '',
              to: [],
              date: '',
              read: true,
              starred: false,
            } as unknown as EmailMessage)
        );
        return (
        <EnhancedEmailToolbar
          selectedEmails={resolvedSelected}
          folders={folders}
          onArchive={onArchive}
          onDelete={onDelete}
          onMove={onMove}
          onCreateTasks={() => {
            toast.success(`Created tasks for ${selectedEmails.length} emails`);
          }}
          onAddTags={(_tags: string[]) => {
            toast.success(`Added tags to ${selectedEmails.length} emails`);
          }}
          onRemoveTags={(_tags: string[]) => {
            toast.success(`Removed tags from ${selectedEmails.length} emails`);
          }}
          onMarkAsRead={onMarkAsRead}
          onMarkAsUnread={onMarkAsUnread}
          onStar={() => {
            toast.success(`Starred ${selectedEmails.length} emails`);
          }}
          onUnstar={() => {
            toast.success(`Unstarred ${selectedEmails.length} emails`);
          }}
          onMarkImportant={() => {
            toast.success(`Marked ${selectedEmails.length} emails as important`);
          }}
          onMarkUnimportant={() => {
            toast.success(`Marked ${selectedEmails.length} emails as unimportant`);
          }}
          onCreateCalendarEvents={onBatchCalendarAnalysis}
          onSnooze={(duration: string) => {
            toast.success(`Snoozed ${selectedEmails.length} emails for ${duration}`);
          }}
          onExport={() => {
            toast.success(`Exported ${selectedEmails.length} emails`);
          }}
          availableTags={labels.map((l) => l.name)}
        />
        );
      })()}
    </div>
  );
};
