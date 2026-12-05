/**
 * 🎒 SkillStackPanel
 * ==================
 * The visual "Connected Skills" panel — exactly like Claude Desktop's MCP tools list.
 * Shows all currently loaded .gpack skills, their active tools, and lets users
 * toggle packs on/off or remove them without uninstalling.
 *
 * Used in: WorkspaceChatPanel sidebar, CreatorDashboard, Settings
 */
import React, { useState, useEffect } from 'react';
import { skillStack, LoadedSkill, gpackService } from '../../services/GpackService';
import { skillRegistry, SkillDefinition } from '../../cortex/SkillRegistry';
import { SOVEREIGN_TOOL_DEFINITIONS } from '../../services/mcp/McpToolRegistry';
import { mcpPolicyStore } from '../../services/mcp/McpPolicyStore';
import { domainPackRegistry, DomainPackId } from '../../services/packs/DomainPackRegistry';
import {
  Package, Zap, Pause, Play, Trash2, ChevronDown, ChevronRight, Shield,
  PlusCircle, FileCode, RefreshCw, Download, Search, Layers, Sparkles
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { PullSkillModal } from './PullSkillModal';

interface SkillStackPanelProps {
  compact?: boolean;
}

export const SkillStackPanel: React.FC<SkillStackPanelProps> = ({ compact = false }) => {
  const [skills, setSkills] = useState<LoadedSkill[]>([]);
  const [sovereignSkills, setSovereignSkills] = useState<SkillDefinition[]>([]);
  const [mdSkills, setMdSkills] = useState<Array<{ name: string; description: string; path: string; domain?: string }>>([]);
  const [skillSearch, setSkillSearch] = useState('');
  const [activePack, setActivePack] = useState<DomainPackId>(() => domainPackRegistry.getActivePackId());
  const [toggleTick, setToggleTick] = useState(0);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ 'core-mcp-stack': true });
  const [showPullModal, setShowPullModal] = useState(false);
  const navigate = useNavigate();

  const readSkillIndex = () => {
    const reg = skillRegistry as typeof skillRegistry & {
      getSkillIndex?: () => Array<{ name: string; description: string; path: string; domain?: string }>;
    };
    if (typeof reg.getSkillIndex === 'function') {
      return reg.getSkillIndex();
    }
    return skillRegistry.getSkills().map((sk) => ({
      name: sk.metadata.name,
      description: sk.metadata.description || '',
      path: sk.path,
      domain: sk.metadata.domain || sk.metadata.type || sk.type,
    }));
  };

  const refresh = () => {
    setSkills(skillStack.getStack());
    setSovereignSkills(skillRegistry.getSkills());
    setMdSkills(readSkillIndex());
  };

  useEffect(() => {
    refresh();
    void skillRegistry.discover().then(refresh).catch(() => {});
    const t = setInterval(refresh, 3000);
    return () => clearInterval(t);
  }, []);

  const handleToggleMdSkill = (name: string) => {
    const next = !mcpPolicyStore.isSkillEnabled(name);
    mcpPolicyStore.setSkillEnabled(name, next);
    setToggleTick(v => v + 1);
    toast.success(`${next ? 'Enabled' : 'Disabled'} /${name}`);
  };

  const handlePackSelect = (packId: DomainPackId) => {
    domainPackRegistry.setActivePackId(packId);
    setActivePack(packId);
    toast.success(`Domain Pack set to ${packId}`);
  };

  const filteredMdSkills = mdSkills.filter(s => {
    if (!skillSearch.trim()) return true;
    const q = skillSearch.toLowerCase();
    return s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
  });

  void toggleTick;

  const gpackToolsCount = skills.reduce((sum, s) => sum + (s.status === 'active' ? s.tools.length : 0), 0);
  const totalTools = SOVEREIGN_TOOL_DEFINITIONS.length + sovereignSkills.length + gpackToolsCount;

  const togglePack = (slug: string, currentStatus: string) => {
    const active = currentStatus !== 'active';
    skillStack.togglePack(slug, active);
    toast.success(`${active ? 'Activated' : 'Paused'} skill pack`);
    refresh();
  };

  const removePack = async (skill: LoadedSkill) => {
    if (!confirm(`Remove "${skill.packName}" from your skill stack?`)) return;
    await gpackService.uninstallPack(skill.slug);
    refresh();
  };

  const toggleExpand = (slug: string) => {
    setExpanded(prev => ({ ...prev, [slug]: !prev[slug] }));
  };

  if (compact) {
    return (
      <div className="skill-stack-compact bg-white dark:bg-[#0d111d] text-slate-900 dark:text-white">
        <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-200 dark:border-white/10">
          <Zap className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
            Active Skills & MCP
          </span>
          <span className="ml-auto text-xs bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 px-1.5 py-0.5 rounded-full font-mono font-bold">
            {totalTools}
          </span>
        </div>
        <div className="p-2 space-y-1">
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20">
            <Shield className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate flex-1">Core Sovereign MCP</span>
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-mono font-bold">{SOVEREIGN_TOOL_DEFINITIONS.length}t</span>
          </div>
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20">
            <FileCode className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate flex-1">.agents/ Skills & Workflows</span>
            <span className="text-xs text-blue-700 dark:text-blue-400 font-mono font-bold">{sovereignSkills.length}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ─── DOMAIN PACKS (PLUGGABLE VERTICALS) ─── */}
      <div className="bg-white dark:bg-[#0d111d] border border-slate-200 dark:border-white/10 rounded-xl p-4 space-y-3 text-slate-900 dark:text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Installed Domain Packs</h3>
          </div>
          <span className="text-[10px] text-slate-500 dark:text-white/40 font-mono">Active: {activePack}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {(
            [
              { id: 'auto', label: 'Auto-Detect' },
              { id: 'universal-core', label: 'Universal Core' },
              { id: 'business-agentification', label: 'Business Ops' },
              { id: 'legal-sovereign', label: 'Legal Sovereign' },
              { id: 'healthcare-clinical', label: 'Healthcare' },
            ] as Array<{ id: DomainPackId; label: string }>
          ).map((p) => {
            const isSelected = activePack === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePackSelect(p.id)}
                className={`px-2.5 py-2 rounded-lg text-xs font-semibold border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/20'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── SKILLS & RULES (SKILL.MD PROGRESSIVE LIBRARY) ─── */}
      <div className="bg-white dark:bg-[#0d111d] border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden text-slate-900 dark:text-white">
        <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02]">
          <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Skills &amp; Rules</h3>
          <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-white/70 font-mono font-bold">
            {filteredMdSkills.length}
          </span>
          <div className="relative ml-auto">
            <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={skillSearch}
              onChange={(e) => setSkillSearch(e.target.value)}
              placeholder="Search skills..."
              className="pl-7 pr-2.5 py-1 rounded-lg text-xs bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-white/30 w-44 focus:outline-none focus:border-cyan-500/50"
            />
          </div>
          <button
            type="button"
            onClick={() => navigate('/skill-creator')}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-cyan-50 dark:bg-cyan-500/20 hover:bg-cyan-100 dark:hover:bg-cyan-500/30 text-cyan-700 dark:text-cyan-300 rounded-lg border border-cyan-300 dark:border-cyan-500/30 transition-all cursor-pointer"
            title="Create new SKILL.md playbook"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            New
          </button>
        </div>

        <div className="max-h-60 overflow-y-auto divide-y divide-slate-200/70 dark:divide-white/5">
          {filteredMdSkills.length === 0 ? (
            <div className="py-6 px-4 text-center text-xs text-slate-500 dark:text-white/40">
              No matching SKILL.md playbooks found. Add skills in <code>.agents/skills/</code> or click New.
            </div>
          ) : (
            filteredMdSkills.map((sk) => {
              const enabled = mcpPolicyStore.isSkillEnabled(sk.name);
              return (
                <div
                  key={sk.name}
                  className={`flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-all ${
                    enabled ? '' : 'opacity-50'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <code className="text-xs font-bold text-cyan-700 dark:text-cyan-300">/{sk.name}</code>
                      <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-white/50">
                        {sk.domain || 'SKILL.md'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-white/50 truncate mt-0.5">{sk.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleMdSkill(sk.name)}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                    title={enabled ? 'Disable skill' : 'Enable skill'}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        enabled ? 'translate-x-4' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ─── SOVEREIGN MCP + DISK SKILLS + GPACK SKILL STACK (NOV 28 PRESERVED) ─── */}
      <div className="skill-stack-panel bg-white dark:bg-[#0d111d] border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden text-slate-900 dark:text-white">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-violet-950/20">
        <div className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-500/20 border border-violet-200 dark:border-violet-500/30 flex items-center justify-center shrink-0">
          <Zap className="w-4 h-4 text-violet-700 dark:text-violet-400" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Active Skill & MCP Stack</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {SOVEREIGN_TOOL_DEFINITIONS.length} Core MCP Tools · {sovereignSkills.length} Disk Skills/Workflows (.md) · {skills.length} Packs
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setShowPullModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all shadow-2xs cursor-pointer"
            title="Search skills.sh / NVIDIA Build or pull a SKILL.md directly into your Brain"
          >
            <Download className="w-3.5 h-3.5" />
            Pull / Search Skills
          </button>
          <button
            onClick={() => void skillRegistry.discover(true).then(refresh)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 rounded-lg transition-all border border-slate-300 dark:border-white/10 cursor-pointer"
            title="Re-scan .agents/skills and .agents/workflows on disk"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Disk
          </button>
          <button
            onClick={() => navigate('/assistant-store')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-lg transition-all shadow-2xs cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Add Pack
          </button>
        </div>
      </div>

      <div className="divide-y divide-slate-200 dark:divide-white/10">
        {/* 1. Core Sovereign MCP Tool Stack (25 Tools) */}
        <div>
          <div className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
            <button
              onClick={() => toggleExpand('core-mcp-stack')}
              className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
            >
              {expanded['core-mcp-stack']
                ? <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                : <ChevronRight className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              }
              <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white truncate">Sovereign Core MCP Registry</span>
                  <span className="shrink-0 text-[11px] bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full font-mono font-bold">
                    {SOVEREIGN_TOOL_DEFINITIONS.length} Tools Active
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  File system, legal citations, Python/PowerShell execution, memory graph, and Word (.docx) compiler
                </p>
              </div>
            </button>
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.6)] shrink-0" />
          </div>

          {expanded['core-mcp-stack'] && (
            <div className="px-5 pb-4 pt-1 bg-slate-50/70 dark:bg-black/20">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pl-6 border-l-2 border-emerald-500/30">
                {SOVEREIGN_TOOL_DEFINITIONS.map((t: any) => (
                  <div key={t.function.name} className="p-2 rounded-lg bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                    <code className="text-xs font-bold text-emerald-700 dark:text-emerald-400 font-mono">
                      {t.function.name}()
                    </code>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-1 mt-0.5">
                      {t.function.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 2. Disk-Backed .agents/skills & .agents/workflows */}
        <div>
          <div className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
            <button
              onClick={() => toggleExpand('disk-skills-stack')}
              className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
            >
              {expanded['disk-skills-stack']
                ? <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                : <ChevronRight className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              }
              <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-500/20 border border-blue-200 dark:border-blue-500/30 flex items-center justify-center shrink-0">
                <FileCode className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white truncate">Local Markdown Skills & Workflows (.agents/)</span>
                  <span className="shrink-0 text-[11px] bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 px-2 py-0.5 rounded-full font-mono font-bold">
                    {sovereignSkills.length} Loaded
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Discovered from .agents/skills/ and .agents/workflows/ across attached vaults
                </p>
              </div>
            </button>
            <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_6px_rgba(59,130,246,0.6)] shrink-0" />
          </div>

          {expanded['disk-skills-stack'] && (
            <div className="px-5 pb-4 pt-1 bg-slate-50/70 dark:bg-black/20 max-h-72 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pl-6 border-l-2 border-blue-500/30">
                {sovereignSkills.map((sk) => (
                  <button
                    key={sk.metadata.name}
                    onClick={() => {
                      window.dispatchEvent(
                        new CustomEvent('genieflow:create-canvas', {
                          detail: {
                            id: sk.path,
                            title: `${sk.metadata.name}/SKILL.md`,
                            content: sk.instructions,
                            type: 'document'
                          }
                        })
                      );
                    }}
                    title="Click to inspect or customize this skill in the Artifact Viewport"
                    className="text-left p-2 rounded-lg bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 hover:border-blue-400 dark:hover:border-blue-500/50 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <code className="text-xs font-bold text-blue-700 dark:text-blue-400 font-mono truncate">
                        {sk.metadata.name}
                      </code>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 font-mono">
                        {sk.type}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-1 mt-0.5">
                      {sk.metadata.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 3. Optional Installed .gpack Packs */}
        {skills.map(skill => (
          <div key={skill.slug} className={`transition-all ${skill.status !== 'active' ? 'opacity-60' : ''}`}>
            <div className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
              <button
                onClick={() => toggleExpand(skill.slug)}
                className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
              >
                {expanded[skill.slug]
                  ? <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  : <ChevronRight className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                }
                <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-500/20 border border-violet-200 dark:border-violet-500/30 flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4 text-violet-700 dark:text-violet-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{skill.packName}</span>
                    <span className="shrink-0 text-xs bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded font-mono">
                      v{skill.manifest.version}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Shield className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      {skill.tools.length} tools · {skill.manifest.category}
                    </span>
                  </div>
                </div>
              </button>

              <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                skill.status === 'active' ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.6)]' : 'bg-slate-300 dark:bg-white/20'
              }`} />

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => togglePack(skill.slug, skill.status)}
                  title={skill.status === 'active' ? 'Pause pack' : 'Activate pack'}
                  className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition-all cursor-pointer"
                >
                  {skill.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => removePack(skill)}
                  title="Remove pack"
                  className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-500/20 text-slate-500 hover:text-red-600 dark:hover:text-red-400 transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {expanded[skill.slug] && (
              <div className="px-5 pb-3 bg-slate-50 dark:bg-black/20">
                <div className="pl-6 space-y-1 border-l-2 border-violet-500/30">
                  {skill.tools.map(tool => (
                    <div key={tool.name} className="flex items-start gap-2 py-1.5">
                      <Zap className="w-3 h-3 text-violet-600 dark:text-violet-400 mt-0.5 shrink-0" />
                      <div>
                        <code className="text-xs font-bold text-violet-700 dark:text-violet-300 font-mono">
                          {skill.slug}.{tool.name}()
                        </code>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{tool.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <PullSkillModal
        isOpen={showPullModal}
        onClose={() => setShowPullModal(false)}
        onSkillInstalled={() => refresh()}
      />
      </div>
    </div>
  );
};

export default SkillStackPanel;
