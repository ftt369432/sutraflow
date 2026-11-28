import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Trash2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';
import { EmailMessage, EmailFolder } from '../../services/email/types';
import { cn } from '../../lib/utils';

export type TriageCategory = 'all' | 'action' | 'update' | 'noise';

export interface EmailRowIntelligence {
  category: Exclude<TriageCategory, 'all'>;
  detectedDateLabel?: string;
  detectedDateIso?: string;
  suggestedFolder?: string;
}

const NOISE_SENDER_RE =
  /(noreply|no-reply|marketing|promo|offers|deals|newsletter|notifications|groupon|etsy|alibaba|amazon|ebay|linkedin|facebook|instagram|uber|doordash|sofi|paypal|stripe|shopify|mailchimp|sendgrid|klaviyo|bloomreach)/i;
const NOISE_SUBJECT_RE =
  /(\b\d+%\s*off\b|sitewide|sale|unsubscribe|deal|reward|cashback|promo|coupon|gratitude|new device login|security alert|thank you for your purchase|order confirmed|shipped|delivery|save on what you favorited|earn \$|add funds|fdic insurance)/i;
const ACTION_RE =
  /(\b(deadline|due|urgent|action required|please review|please sign|hearing|deposition|meeting|schedule|calendar|confirm|invoice|response needed|reply|proposal|contract|agreement|notice|objection|appointment|call tomorrow)\b)/i;

const MONTH_DATE_RE =
  /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})(?:(?:,)?\s+(\d{4}))?\b/i;

const SYSTEM_FOLDERS = new Set([
  'inbox', 'sent', 'sent mail', 'drafts', 'trash', 'bin', 'spam', 'junk', 'all mail', 'starred', 'important', 'archive',
]);

export function analyzeEmailRow(
  email: EmailMessage,
  folders: EmailFolder[] = []
): EmailRowIntelligence {
  const fromStr =
    typeof email.from === 'string'
      ? email.from
      : `${email.from?.name || ''} ${email.from?.email || ''}`;
  const subject = email.subject || '';
  const body = email.snippet || email.preview || '';
  const combined = `${subject} ${body}`;

  // 1. Detect explicit date mention for inline "+ Docket" chip
  let detectedDateLabel: string | undefined;
  let detectedDateIso: string | undefined;
  const dateMatch = MONTH_DATE_RE.exec(combined);
  if (dateMatch) {
    const year = dateMatch[3] ? Number(dateMatch[3]) : new Date().getFullYear();
    const parsed = new Date(`${dateMatch[1]} ${dateMatch[2]}, ${year} 09:00:00`);
    if (!isNaN(parsed.getTime())) {
      detectedDateLabel = parsed.toLocaleDateString([], { month: 'short', day: 'numeric' });
      detectedDateIso = parsed.toISOString();
    }
  }

  // 2. Match against user's custom IMAP folders (e.g. "allen", client/project folders)
  let suggestedFolder: string | undefined;
  const lowerCombined = `${fromStr} ${combined}`.toLowerCase();
  for (const f of folders) {
    const fname = (f.name || f.id || '').trim();
    const lowerName = fname.toLowerCase();
    if (lowerName.length < 3 || SYSTEM_FOLDERS.has(lowerName) || lowerName.startsWith('[gmail]')) continue;
    if (lowerCombined.includes(lowerName)) {
      suggestedFolder = fname;
      break;
    }
  }

  // 3. Classify: action vs update vs noise
  const isNoise = NOISE_SENDER_RE.test(fromStr) || NOISE_SUBJECT_RE.test(subject);
  const isAction = !isNoise && (ACTION_RE.test(combined) || Boolean(detectedDateLabel) || Boolean(suggestedFolder));

  return {
    category: isAction ? 'action' : isNoise ? 'noise' : 'update',
    detectedDateLabel,
    detectedDateIso,
    suggestedFolder,
  };
}

interface InboxTriageBarProps {
  messages: EmailMessage[];
  folders: EmailFolder[];
  activeCategory: TriageCategory;
  onSelectCategory: (cat: TriageCategory) => void;
  onSweepNoise: (noiseIds: string[]) => Promise<void>;
  isSweeping?: boolean;
}

export const InboxTriageBar: React.FC<InboxTriageBarProps> = ({
  messages,
  folders,
  activeCategory,
  onSelectCategory,
  onSweepNoise,
  isSweeping = false,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const buckets = useMemo(() => {
    const action: EmailMessage[] = [];
    const update: EmailMessage[] = [];
    const noise: EmailMessage[] = [];
    for (const m of messages) {
      const intel = analyzeEmailRow(m, folders);
      if (intel.category === 'action') action.push(m);
      else if (intel.category === 'noise') noise.push(m);
      else update.push(m);
    }
    return { action, update, noise };
  }, [messages, folders]);

  if (messages.length === 0) return null;

  return (
    <div className="mx-4 mt-3 mb-1 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-gradient-to-r from-slate-900 via-[#0f1f4b] to-slate-900 text-white shadow-sm overflow-hidden">
      <div className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-tight text-slate-100">
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            <span>Inbox Triage</span>
          </div>

          <div className="h-3.5 w-px bg-white/15 hidden sm:block" />

          {/* Bucket Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => onSelectCategory(activeCategory === 'all' ? 'all' : 'all')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer',
                activeCategory === 'all'
                  ? 'bg-white/20 text-white shadow-xs'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              )}
            >
              All ({messages.length})
            </button>

            <button
              type="button"
              onClick={() => onSelectCategory(activeCategory === 'action' ? 'all' : 'action')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-all cursor-pointer',
                activeCategory === 'action'
                  ? 'bg-rose-500/30 text-rose-100 ring-1 ring-rose-400/50'
                  : 'bg-white/5 text-slate-200 hover:bg-white/10'
              )}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
              Needs Action ({buckets.action.length})
            </button>

            <button
              type="button"
              onClick={() => onSelectCategory(activeCategory === 'update' ? 'all' : 'update')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-all cursor-pointer',
                activeCategory === 'update'
                  ? 'bg-amber-500/30 text-amber-100 ring-1 ring-amber-400/50'
                  : 'bg-white/5 text-slate-200 hover:bg-white/10'
              )}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              Updates ({buckets.update.length})
            </button>

            <button
              type="button"
              onClick={() => onSelectCategory(activeCategory === 'noise' ? 'all' : 'noise')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-all cursor-pointer',
                activeCategory === 'noise'
                  ? 'bg-slate-500/40 text-white ring-1 ring-slate-400/50'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              )}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
              Promo & Noise ({buckets.noise.length})
            </button>
          </div>
        </div>

        {/* Right: 1-Click Sweep Noise + Collapse */}
        <div className="flex items-center gap-2">
          {buckets.noise.length > 0 && (
            <button
              type="button"
              disabled={isSweeping}
              onClick={() => onSweepNoise(buckets.noise.map((m) => m.id))}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/10 hover:bg-rose-500/80 text-slate-100 hover:text-white border border-white/15 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="Bulk-delete promotional & automated noise emails"
            >
              {isSweeping ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Trash2 className="h-3 w-3" />
              )}
              <span>Sweep Noise ({buckets.noise.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title={collapsed ? 'Expand summary' : 'Collapse summary'}
          >
            {collapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {!collapsed && buckets.action.length > 0 && (
        <div className="px-3.5 py-1.5 bg-black/20 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
          <span className="flex items-center gap-1.5 truncate">
            <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" />
            <span className="truncate">
              Top priority: <strong className="text-white">{buckets.action[0].subject}</strong>
              {buckets.action.length > 1 ? ` + ${buckets.action.length - 1} more requiring attention` : ''}
            </span>
          </span>
          <span className="text-[10px] text-sky-300/80 font-mono shrink-0 ml-2">Local Private Triage</span>
        </div>
      )}
    </div>
  );
};
