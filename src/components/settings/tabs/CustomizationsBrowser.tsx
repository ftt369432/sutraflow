import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  RefreshCw,
  Copy,
  Check,
  ChevronDown,
  Sparkles,
  Wrench,
  Cpu,
  Shield,
  GitBranch,
  ExternalLink
} from 'lucide-react';
import { skillRegistry, SkillDefinition } from '../../../cortex/SkillRegistry';
import { SOVEREIGN_TOOL_DEFINITIONS } from '../../../services/mcp/McpToolRegistry';
import { CustomToolManager, CustomToolSpec, UnifiedMcpToolSpec } from '../../../services/mcp/CustomToolManager';
import { toast } from 'sonner';

export type CustomizationCategory = 'skills' | 'workflows' | 'custom_tools' | 'mcp_tools' | 'rules';

interface BrowserItem {
  id: string;
  name: string;
  description: string;
  path?: string;
  scopeBadge: string;
  sourceBadge?: string;
  projectTag: 'sutraflow' | 'med-legal' | 'elite-law' | 'brain';
}

interface CustomizationsBrowserProps {
  projectFilter?: string | null;
  onClearProjectFilter?: () => void;
}

const STANDING_RULES: BrowserItem[] = [
  {
    id: 'rule-universal-constantprompt',
    name: 'UNIVERSAL_MASTER_CONSTANTPROMPT.md',
    description: 'Master operating directives: Truth Mandate, 500-line modularity, Proactive Bottleneck Detection (Rule 13), and Tactile Sculpted UI Craft.',
    path: 'G:\\My Drive\\.GENIEFLOW_MASTER\\UNIVERSAL_MASTER_CONSTANTPROMPT.md',
    scopeBadge: 'Global',
    sourceBadge: 'Master Brain',
    projectTag: 'brain'
  },
  {
    id: 'rule-vault-constantprompt',
    name: 'My_Memory_Vault/CONSTANTPROMPT.md',
    description: 'Workspace directives governing Zero-PHI egress, local-first verification, and clean Markdown-first deliverables.',
    path: 'C:\\00 apps\\sutraflow\\AI_GENERATED_DOCS\\My_Memory_Vault\\CONSTANTPROMPT.md',
    scopeBadge: 'Workspace',
    sourceBadge: 'SutraFlow',
    projectTag: 'sutraflow'
  },
  {
    id: 'rule-agent-core',
    name: '.agents/rules/agent-core.md',
    description: 'Core autonomous agent loop rules for SutraFlow workspace execution.',
    path: 'C:\\00 apps\\sutraflow\\.agents\\rules\\agent-core.md',
    scopeBadge: 'Project',
    sourceBadge: 'SutraFlow',
    projectTag: 'sutraflow'
  },
  {
    id: 'rule-unified-manifest',
    name: 'SOVEREIGN_BRAINS/MASTER_MANIFEST.md',
    description: 'Single unified brain registry indexing all integrated domain packs, rules, and unpacked skills.',
    path: 'C:\\00 apps\\sutraflow\\AI_GENERATED_DOCS\\SOVEREIGN_BRAINS\\MASTER_MANIFEST.md',
    scopeBadge: 'Unified Brain',
    sourceBadge: 'Genesis',
    projectTag: 'brain'
  }
];

function inferProjectTag(name: string, pathStr = ''): BrowserItem['projectTag'] {
  const hay = `${name} ${pathStr}`.toLowerCase();
  if (/(wcab|qme|pqme|lien|pleading|med-legal|depo|trial|eams|pd-rating|case-law|civil)/.test(hay)) {
    return 'med-legal';
  }
  if (/elite|genieflow-law/.test(hay)) return 'elite-law';
  if (/sovereign_brains|master_manifest|vault|snapspot/.test(hay)) return 'brain';
  return 'sutraflow';
}

export const CustomizationsBrowser: React.FC<CustomizationsBrowserProps> = ({
  projectFilter = null,
  onClearProjectFilter
}) => {
  const [category, setCategory] = useState<CustomizationCategory>('skills');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const [diskEntries, setDiskEntries] = useState<SkillDefinition[]>([]);
  const [customTools, setCustomTools] = useState<CustomToolSpec[]>([]);
  const [pythonMcpTools, setPythonMcpTools] = useState<UnifiedMcpToolSpec[]>([]);

  const loadAll = useCallback(async (force = false) => {
    setIsSyncing(true);
    try {
      if (force) {
        await skillRegistry.discover(true);
      } else if (skillRegistry.getSkills().length === 0) {
        await skillRegistry.discover();
      }
      setDiskEntries(skillRegistry.getSkills());
      const [ct, mcp] = await Promise.all([
        CustomToolManager.refreshCustomTools(force),
        CustomToolManager.refreshUnifiedMcpTools(force)
      ]);
      setCustomTools(ct);
      setPythonMcpTools(mcp);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  const itemsByCategory = useMemo<Record<CustomizationCategory, BrowserItem[]>>(() => {
    const skills: BrowserItem[] = [];
    const workflows: BrowserItem[] = [];

    for (const s of diskEntries) {
      const isWf = s.path.includes('workflows') || s.metadata?.type === 'workflow';
      const item: BrowserItem = {
        id: `${isWf ? 'wf' : 'sk'}-${s.path}`,
        name: s.metadata?.name || s.path.split(/[/\\]/).pop() || 'Unnamed',
        description: s.metadata?.description || 'Markdown skill/workflow definition loaded from workspace.',
        path: s.path,
        scopeBadge: s.path.includes('SOVEREIGN_BRAINS') ? 'Brain Pack' : 'Global',
        sourceBadge: isWf ? 'Workflow' : s.type === 'external' ? 'External' : 'Skill',
        projectTag: inferProjectTag(s.metadata?.name || '', s.path)
      };
      if (isWf) workflows.push(item);
      else skills.push(item);
    }

    const customItems: BrowserItem[] = customTools.map((t) => ({
      id: `ct-${t.name}`,
      name: t.name,
      description: t.description,
      path: `.agents/tools/${t.scriptFile}`,
      scopeBadge: 'Custom Tool',
      sourceBadge: t.runtime,
      projectTag: inferProjectTag(t.name, t.description)
    }));

    const mcpItems: BrowserItem[] = [
      ...SOVEREIGN_TOOL_DEFINITIONS.filter((t) => t.function.name !== 'write_file').map((t) => ({
        id: `mcp-native-${t.function.name}`,
        name: t.function.name,
        description: t.function.description,
        path: 'src/services/mcp/McpToolRegistry.ts',
        scopeBadge: 'Global',
        sourceBadge: 'Built-in MCP',
        projectTag: inferProjectTag(t.function.name, t.function.description)
      })),
      ...pythonMcpTools.map((t) => ({
        id: `mcp-py-${t.name}`,
        name: t.name,
        description: (t.description || '').split('\n')[0] || 'Python Unified MCP Server tool.',
        path: 'src/mcp_servers/sutra_mcp_unified.py',
        scopeBadge: 'Global',
        sourceBadge: 'Python MCP',
        projectTag: inferProjectTag(t.name, t.description)
      }))
    ];

    return {
      skills: skills.sort((a, b) => a.name.localeCompare(b.name)),
      workflows: workflows.sort((a, b) => a.name.localeCompare(b.name)),
      custom_tools: customItems.sort((a, b) => a.name.localeCompare(b.name)),
      mcp_tools: mcpItems.sort((a, b) => a.name.localeCompare(b.name)),
      rules: STANDING_RULES
    };
  }, [diskEntries, customTools, pythonMcpTools]);

  const categories: Array<{ id: CustomizationCategory; label: string; icon: React.ElementType }> = [
    { id: 'skills', label: 'Skills', icon: Sparkles },
    { id: 'workflows', label: 'Workflows', icon: GitBranch },
    { id: 'custom_tools', label: 'Custom Tools', icon: Wrench },
    { id: 'mcp_tools', label: 'MCP Tools', icon: Cpu },
    { id: 'rules', label: 'Rules', icon: Shield }
  ];

  const activeCategoryMeta = categories.find((c) => c.id === category) || categories[0];
  const rawList = itemsByCategory[category] || [];

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rawList.filter((item) => {
      if (projectFilter && projectFilter !== 'all' && item.projectTag !== projectFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.path || '').toLowerCase().includes(q) ||
        (item.sourceBadge || '').toLowerCase().includes(q)
      );
    });
  }, [rawList, search, projectFilter]);

  const handleCopyPath = (item: BrowserItem) => {
    const text = item.path || item.name;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(item.id);
    toast.success(`Copied: ${text}`);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-4">
      {/* Top Antigravity-Style Category Dropdown + Search + Sync */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative">
          <button
            type="button"
            onClick={() => setDropdownOpen((v) => !v)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0f1422] border border-emerald-500/40 text-sm font-bold text-slate-900 dark:text-white shadow-2xs hover:border-emerald-500 transition cursor-pointer"
          >
            <span>{activeCategoryMeta.label}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[11px] font-mono font-bold">
              {filteredList.length}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {dropdownOpen && (
            <div className="absolute left-0 top-10 w-52 bg-white dark:bg-[#0f1422] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl p-1.5 z-30">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const count = itemsByCategory[cat.id]?.length || 0;
                const active = cat.id === category;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategory(cat.id);
                      setDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="w-3.5 h-3.5" />
                      {cat.label}
                    </span>
                    <span className="font-mono text-[10px] opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${activeCategoryMeta.label.toLowerCase()}...`}
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white dark:bg-[#0f1422] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {projectFilter && projectFilter !== 'all' && onClearProjectFilter && (
          <button
            type="button"
            onClick={onClearProjectFilter}
            className="px-2.5 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/30 text-[11px] font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-100 transition cursor-pointer"
          >
            Project: {projectFilter} ×
          </button>
        )}

        <button
          type="button"
          onClick={() => void loadAll(true)}
          disabled={isSyncing}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0f1422] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500/50 transition cursor-pointer"
          title="Re-scan .agents/skills, .agents/workflows, .agents/tools, and Python MCP server"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 ${isSyncing ? 'animate-spin' : ''}`} />
          Sync
        </button>
      </div>

      {/* Clean Antigravity-Style Cards */}
      <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06] bg-white dark:bg-[#0f1422] border border-slate-200 dark:border-white/10 rounded-2xl overflow-hidden shadow-2xs">
        {filteredList.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No {activeCategoryMeta.label.toLowerCase()} matched your filter.
            {category === 'custom_tools' && (
              <div className="mt-1.5 text-[11px] text-emerald-700 dark:text-emerald-400">
                Ask Agent HQ or Workbench to run <code>create_custom_tool</code> and it will appear here immediately.
              </div>
            )}
          </div>
        ) : (
          filteredList.map((item) => (
            <div
              key={item.id}
              title={item.path || item.name}
              className="group flex items-start justify-between gap-4 px-4 py-3.5 hover:bg-slate-50/90 dark:hover:bg-white/[0.03] transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                    {item.name}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-500/25">
                    {item.scopeBadge}
                  </span>
                  {item.sourceBadge && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/25">
                      {item.sourceBadge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
                {item.path && (
                  <div className="text-[10px] font-mono text-slate-400 dark:text-slate-500 mt-1 truncate opacity-0 group-hover:opacity-100 transition-opacity">
                    {item.path}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                <button
                  type="button"
                  onClick={() => handleCopyPath(item)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition cursor-pointer"
                  title={item.path ? `Copy path: ${item.path}` : `Copy ${item.name}`}
                >
                  {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                {item.path && item.path.endsWith('.md') && (
                  <button
                    type="button"
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('sutraflow:open-artifact', {
                        detail: { path: item.path, title: item.name }
                      }));
                      toast.success(`Opened ${item.name}`);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/10 transition cursor-pointer"
                    title="Open in Artifact Viewport"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
