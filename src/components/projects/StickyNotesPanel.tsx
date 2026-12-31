import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit2,
  Pin,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { StickyNote } from './ProjectTypes';

interface StickyNotesPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

interface AccentTheme {
  id: string;
  label: string;
  swatch: string;
  border: string;
  glow: string;
}

const NOTE_ACCENTS: AccentTheme[] = [
  { id: 'amber', label: 'Amber', swatch: '#f59e0b', border: 'border-amber-400/50', glow: 'from-amber-500/12 via-transparent to-transparent' },
  { id: 'sky', label: 'Sky', swatch: '#0ea5e9', border: 'border-sky-400/50', glow: 'from-sky-500/12 via-transparent to-transparent' },
  { id: 'emerald', label: 'Emerald', swatch: '#10b981', border: 'border-emerald-400/50', glow: 'from-emerald-500/12 via-transparent to-transparent' },
  { id: 'violet', label: 'Violet', swatch: '#8b5cf6', border: 'border-violet-400/50', glow: 'from-violet-500/12 via-transparent to-transparent' },
  { id: 'rose', label: 'Rose', swatch: '#f43f5e', border: 'border-rose-400/50', glow: 'from-rose-500/12 via-transparent to-transparent' },
  { id: 'slate', label: 'Slate', swatch: '#64748b', border: 'border-slate-400/50', glow: 'from-slate-500/12 via-transparent to-transparent' },
];

const TAGS = ['Idea', 'Action', 'Legal', 'Content', 'Bug'];

// Map legacy pastel hex colors cleanly onto modern accent themes
function resolveAccent(color: string): AccentTheme {
  const exact = NOTE_ACCENTS.find((a) => a.swatch.toLowerCase() === (color || '').toLowerCase());
  if (exact) return exact;
  const legacyMap: Record<string, string> = {
    '#fffdd0': 'amber',
    '#ffe5cc': 'amber',
    '#ffcccc': 'rose',
    '#ccffcc': 'emerald',
    '#cce0ff': 'sky',
    '#e6ccff': 'violet',
  };
  const mappedId = legacyMap[(color || '').toLowerCase()] || 'sky';
  return NOTE_ACCENTS.find((a) => a.id === mappedId) || NOTE_ACCENTS[1];
}

export const StickyNotesPanel: React.FC<StickyNotesPanelProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [notes, setNotes] = useState<StickyNote[]>([]);
  const [currentNote, setCurrentNote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [noteColor, setNoteColor] = useState<string>(NOTE_ACCENTS[1].swatch);
  const [noteTag, setNoteTag] = useState<string>('Idea');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('stickyNotes');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setNotes(parsed);
      } catch (e) {
        console.error('Failed to parse saved notes', e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('stickyNotes', JSON.stringify(notes));
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...notes]
      .filter((n) => !q || n.content.toLowerCase().includes(q) || (n.tag || '').toLowerCase().includes(q))
      .sort((a, b) => {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
        return b.timestamp - a.timestamp;
      });
  }, [notes, search]);

  if (!isOpen) return null;

  const saveNote = () => {
    const text = currentNote.trim();
    if (!text) return;
    if (editingId !== null) {
      setNotes((prev) =>
        prev.map((n) =>
          n.id === editingId ? { ...n, content: text, color: noteColor, tag: noteTag, timestamp: Date.now() } : n
        )
      );
      setEditingId(null);
    } else {
      const next: StickyNote = {
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        content: text,
        timestamp: Date.now(),
        color: noteColor,
        tag: noteTag,
        pinned: false,
      };
      setNotes((prev) => [next, ...prev]);
    }
    setCurrentNote('');
  };

  const editNote = (note: StickyNote) => {
    setCurrentNote(note.content);
    setEditingId(note.id);
    setNoteColor(resolveAccent(note.color).swatch);
    setNoteTag(note.tag || 'Idea');
  };

  const togglePin = (id: string) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));
  };

  const deleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setCurrentNote('');
    }
  };

  const copyNote = async (note: StickyNote) => {
    try {
      await navigator.clipboard.writeText(note.content);
      setCopiedId(note.id);
      window.setTimeout(() => setCopiedId((cur) => (cur === note.id ? null : cur)), 1400);
    } catch {
      // clipboard unavailable
    }
  };

  const sendToHQ = async (note: StickyNote) => {
    try {
      await navigator.clipboard.writeText(note.content);
    } catch {
      // ignore
    }
    navigate('/hq');
    onClose();
  };

  const formatDate = (ts: number) =>
    new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  return (
    <aside
      className="fixed right-3 top-[68px] bottom-3 w-[340px] max-w-[calc(100vw-24px)] rounded-3xl z-50 flex flex-col overflow-hidden backdrop-blur-2xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-[#0b101b]/95 shadow-[0_24px_60px_-16px_rgba(15,23,42,0.35)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.75)]"
      aria-label="SutraFlow Smart Sticky Notes"
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2 bg-gradient-to-r from-blue-600/8 via-cyan-500/8 to-transparent">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white flex items-center justify-center shadow-md shadow-blue-500/25">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black tracking-tight text-slate-900 dark:text-white leading-none">
              Smart Notes
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {notes.length} {notes.length === 1 ? 'note' : 'notes'} · Local Vault
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
          aria-label="Close Smart Notes"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Composer */}
      <div className="p-3.5 border-b border-slate-200/70 dark:border-white/10 space-y-2.5">
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/90 dark:bg-white/[0.04] p-2.5 focus-within:ring-2 focus-within:ring-blue-500/40 transition">
          <textarea
            className="w-full bg-transparent text-xs sm:text-sm min-h-[76px] resize-none outline-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 leading-relaxed"
            placeholder="Capture an idea, legal point, hook, or next step… (Ctrl+Enter to save)"
            value={currentNote}
            onChange={(e) => setCurrentNote(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                saveNote();
              }
            }}
          />
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60 dark:border-white/10">
            {/* Accent Swatches */}
            <div className="flex items-center gap-1.5">
              {NOTE_ACCENTS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setNoteColor(acc.swatch)}
                  aria-label={`Select ${acc.label} accent`}
                  className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${
                    noteColor === acc.swatch ? 'scale-125 ring-2 ring-offset-1 ring-blue-500 dark:ring-offset-[#0b101b]' : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: acc.swatch }}
                />
              ))}
            </div>
            <span className="text-[10px] font-semibold text-slate-400">{currentNote.length} chars</span>
          </div>
        </div>

        {/* Tag Pills */}
        <div className="flex flex-wrap gap-1.5">
          {TAGS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setNoteTag(t)}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                noteTag === t
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                  : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-white/10'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={saveNote}
            disabled={!currentNote.trim()}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-extrabold shadow-md shadow-blue-500/20 transition disabled:opacity-45 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {editingId !== null ? 'Update Note' : 'Save Note'}
          </button>
          {editingId !== null && (
            <button
              type="button"
              onClick={() => {
                setCurrentNote('');
                setEditingId(null);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Search */}
      {notes.length > 0 && (
        <div className="px-3.5 pt-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter notes or tags…"
              className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-slate-100/90 dark:bg-white/[0.05] border border-transparent focus:border-blue-500/40 text-slate-900 dark:text-white outline-none"
            />
          </div>
        </div>
      )}

      {/* Notes Feed */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
        {filteredNotes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-white/10 p-6 text-center space-y-1.5">
            <Sparkles className="w-5 h-5 mx-auto text-blue-500/70" />
            <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {notes.length === 0 ? 'Your Smart Vault is clear' : 'No matching notes'}
            </div>
            <p className="text-[11px] text-slate-400">
              {notes.length === 0 ? 'Drop quick ideas, legal citations, or video hooks above.' : 'Try a different keyword or tag.'}
            </p>
          </div>
        ) : (
          filteredNotes.map((note) => {
            const accent = resolveAccent(note.color);
            return (
              <div
                key={note.id}
                className={`group rounded-2xl p-3 border ${accent.border} bg-gradient-to-br ${accent.glow} bg-white dark:bg-white/[0.03] shadow-sm hover:shadow-md transition`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accent.swatch }} />
                    {note.tag && (
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {note.tag}
                      </span>
                    )}
                    {note.pinned && <Pin className="w-3 h-3 text-amber-500 fill-amber-500" />}
                  </div>
                  <span className="text-[10px] text-slate-400">{formatDate(note.timestamp)}</span>
                </div>

                <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words">
                  {note.content}
                </p>

                <div className="flex items-center justify-end gap-1 mt-2 pt-2 border-t border-slate-200/50 dark:border-white/5 opacity-80 group-hover:opacity-100 transition">
                  <button
                    type="button"
                    onClick={() => togglePin(note.id)}
                    title={note.pinned ? 'Unpin note' : 'Pin to top'}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 hover:text-amber-500 cursor-pointer"
                  >
                    <Pin className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyNote(note)}
                    title="Copy note"
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 hover:text-blue-500 cursor-pointer"
                  >
                    {copiedId === note.id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void sendToHQ(note)}
                    title="Copy & open in Agent HQ"
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 hover:text-cyan-500 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => editNote(note)}
                    title="Edit note"
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNote(note.id)}
                    title="Delete note"
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-500 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
