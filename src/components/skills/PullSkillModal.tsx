import React, { useState, useMemo } from 'react';
import {
  Search,
  Download,
  Sparkles,
  X,
  CheckCircle2,
  Globe,
  Cpu,
  Layers,
  FileCode,
  ExternalLink,
  Loader2,
  Wand2
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import {
  PullableSkill,
  PullableSkillSource,
  searchPullableSkills,
  pullSkillFromUrlOrSlug,
  installSkillToActiveBrain,
  resolveActiveBrainRoot
} from '../../services/skills/SkillPullService';

interface PullSkillModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSkillInstalled?: (installedPath: string, skill: PullableSkill) => void;
}

export const PullSkillModal: React.FC<PullSkillModalProps> = ({
  isOpen,
  onClose,
  onSkillInstalled
}) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | PullableSkillSource>('all');
  const [remoteInput, setRemoteInput] = useState('');
  const [isFetchingRemote, setIsFetchingRemote] = useState(false);

  const [selectedSkill, setSelectedSkill] = useState<PullableSkill | null>(null);
  const [editableMarkdown, setEditableMarkdown] = useState('');
  const [isInstalling, setIsInstalling] = useState(false);
  const [installedPath, setInstalledPath] = useState<string | null>(null);

  const activeBrainRoot = useMemo(() => resolveActiveBrainRoot(), [isOpen]);

  const filteredSkills = useMemo(
    () => searchPullableSkills(searchQuery, sourceFilter),
    [searchQuery, sourceFilter]
  );

  if (!isOpen) return null;

  const handleSelectSkill = (skill: PullableSkill) => {
    setSelectedSkill(skill);
    setEditableMarkdown(skill.markdownContent);
    setInstalledPath(null);
  };

  const handleFetchRemote = async () => {
    if (!remoteInput.trim()) return;
    setIsFetchingRemote(true);
    try {
      const res = await pullSkillFromUrlOrSlug(remoteInput);
      if (res.success && res.skill) {
        handleSelectSkill(res.skill);
        toast.success(`Fetched "${res.skill.name}" — customize it below and install to your Brain.`);
      } else {
        toast.error(res.error || 'Could not fetch remote SKILL.md');
      }
    } finally {
      setIsFetchingRemote(false);
    }
  };

  const handleInstall = async (mode: 'install' | 'open-viewport' | 'customize-ai') => {
    if (!selectedSkill) return;
    setIsInstalling(true);
    try {
      const res = await installSkillToActiveBrain(selectedSkill, editableMarkdown);
      if (!res.success || !res.installedPath) {
        toast.error(res.error || 'Failed to install skill.');
        return;
      }

      setInstalledPath(res.installedPath);
      toast.success(`Installed "${selectedSkill.name}" into your Brain!`);
      onSkillInstalled?.(res.installedPath, selectedSkill);

      if (mode === 'open-viewport') {
        window.dispatchEvent(
          new CustomEvent('genieflow:create-canvas', {
            detail: {
              id: res.installedPath,
              title: `${selectedSkill.slug}/SKILL.md`,
              content: editableMarkdown,
              type: 'document'
            }
          })
        );
        onClose();
      } else if (mode === 'customize-ai') {
        const improvePrompt = `I just pulled and installed the "${selectedSkill.name}" skill at \`${res.installedPath}\`. Review it against my active Brain (BUSINESS.md, AGENTS.md, RULES.md) and help me customize, expand, and improve this SKILL.md for my exact workflow.`;
        try {
          sessionStorage.setItem('sutraflow_pending_hq_prompt', improvePrompt);
        } catch {}
        window.dispatchEvent(
          new CustomEvent('genieflow:create-canvas', {
            detail: {
              id: res.installedPath,
              title: `${selectedSkill.slug}/SKILL.md`,
              content: editableMarkdown,
              type: 'document'
            }
          })
        );
        onClose();
        navigate('/hq');
      }
    } finally {
      setIsInstalling(false);
    }
  };

  const sourceBadge = (src: PullableSkillSource) => {
    if (src === 'skills.sh') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
          <Globe className="w-2.5 h-2.5" /> skills.sh
        </span>
      );
    }
    if (src === 'nvidia-build') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-lime-100 dark:bg-lime-500/20 text-lime-800 dark:text-lime-300">
          <Cpu className="w-2.5 h-2.5" /> NVIDIA Build
        </span>
      );
    }
    if (src === 'nvidia-blueprint') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300">
          <Layers className="w-2.5 h-2.5" /> NIM Blueprint
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300">
        <FileCode className="w-2.5 h-2.5" /> Imported URL
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#0d111d] border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-5xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden text-slate-900 dark:text-white">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Pull & Customize Skills for Your Brain</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Target Brain: <code className="font-mono text-blue-600 dark:text-blue-400">{activeBrainRoot}/.agents/skills/</code>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Direct skills.sh / GitHub Pull Bar */}
        <div className="px-6 py-3 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Globe className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={remoteInput}
              onChange={(e) => setRemoteInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleFetchRemote()}
              placeholder="Pull directly from skills.sh or GitHub (e.g. owner/repo or raw SKILL.md URL)..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-blue-500"
            />
          </div>
          <button
            onClick={() => void handleFetchRemote()}
            disabled={isFetchingRemote || !remoteInput.trim()}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-900 dark:bg-blue-600 hover:opacity-90 text-white flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
          >
            {isFetchingRemote ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Fetch SKILL.md
          </button>
        </div>

        {/* Body: Left Catalog + Right Customizable SKILL.md Editor */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left Column: Search & List */}
          <div className="md:col-span-5 border-r border-slate-200 dark:border-white/10 flex flex-col min-h-0">
            <div className="p-3 border-b border-slate-200 dark:border-white/10 space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search skills (pdf, audit, research, rag, code)..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'skills.sh', label: 'skills.sh' },
                    { id: 'nvidia-build', label: 'NVIDIA Build' },
                    { id: 'nvidia-blueprint', label: 'Blueprints' }
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setSourceFilter(tab.id)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition ${
                      sourceFilter === tab.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {filteredSkills.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No catalog matches. Paste any GitHub <code>owner/repo</code> or raw <code>SKILL.md</code> URL above to pull it in.
                </div>
              ) : (
                filteredSkills.map((sk) => {
                  const isSelected = selectedSkill?.id === sk.id;
                  return (
                    <button
                      key={sk.id}
                      onClick={() => handleSelectSkill(sk)}
                      className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-400 dark:border-blue-500/50'
                          : 'bg-white dark:bg-white/[0.02] border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-bold truncate">{sk.name}</span>
                        {sourceBadge(sk.source)}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                        {sk.description}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Live Editable SKILL.md Preview & Install Actions */}
          <div className="md:col-span-7 flex flex-col min-h-0 bg-slate-50/50 dark:bg-black/20">
            {!selectedSkill ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
                <Sparkles className="w-8 h-8 text-blue-500/60 mb-3" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Select a skill or pull one from skills.sh / GitHub
                </p>
                <p className="text-xs mt-1 max-w-sm">
                  You can edit the <code>SKILL.md</code> directly before installing, or unpack it into your Brain and have your AI customize and improve it for your workflow.
                </p>
              </div>
            ) : (
              <>
                <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-2 bg-white dark:bg-white/[0.02]">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold truncate">{selectedSkill.name}</span>
                      {sourceBadge(selectedSkill.source)}
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono truncate mt-0.5">
                      .agents/skills/{selectedSkill.slug}/SKILL.md
                    </p>
                  </div>
                  {selectedSkill.sourceUrl && (
                    <a
                      href={selectedSkill.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 shrink-0"
                    >
                      Source <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="flex-1 min-h-0 p-3 flex flex-col">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                    Customize SKILL.md (edit freely before installing into your Brain)
                  </label>
                  <textarea
                    value={editableMarkdown}
                    onChange={(e) => setEditableMarkdown(e.target.value)}
                    className="flex-1 w-full p-3 rounded-xl font-mono text-xs bg-white dark:bg-[#090d16] border border-slate-200 dark:border-white/10 focus:outline-none focus:border-blue-500 resize-none"
                  />
                </div>

                {installedPath && (
                  <div className="mx-3 mb-2 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span className="truncate">Installed at <code>{installedPath}</code></span>
                  </div>
                )}

                <div className="px-4 py-3 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02] flex flex-wrap items-center justify-end gap-2">
                  <button
                    onClick={() => void handleInstall('install')}
                    disabled={isInstalling}
                    className="px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isInstalling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                    Install to Brain
                  </button>
                  <button
                    onClick={() => void handleInstall('open-viewport')}
                    disabled={isInstalling}
                    className="px-3.5 py-2 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <FileCode className="w-3.5 h-3.5" />
                    Install & Open in Viewport
                  </button>
                  <button
                    onClick={() => void handleInstall('customize-ai')}
                    disabled={isInstalling}
                    className="px-3.5 py-2 rounded-lg text-xs font-bold bg-gradient-to-r from-violet-600 to-blue-600 hover:opacity-95 text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    Install & Customize with AI
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PullSkillModal;
