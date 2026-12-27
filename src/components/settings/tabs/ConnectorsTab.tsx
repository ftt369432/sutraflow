import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail, Calendar, Cloud, MessageSquare, Code, CheckCircle, AlertCircle,
  RefreshCw, Scale, ExternalLink, Plug, Plus, Search, Trash2, Copy, Shield, RotateCcw,
  Database, HardDrive, FolderSync, Layers, Video, Zap, KeyRound, X
} from 'lucide-react';
import { connectorService, ConnectorInfo, ConnectorCategory } from '../../../services/connectorService';
import { mcpPolicyStore, ToolPolicyMode, CustomMcpServerEntry } from '../../../services/mcp/McpPolicyStore';
import { SOVEREIGN_TOOL_DEFINITIONS } from '../../../services/mcp/McpToolRegistry';
import { toast } from 'sonner';

const ICON_MAP = {
  Mail,
  Calendar,
  Cloud,
  MessageSquare,
  Code,
  Database,
  HardDrive,
  FolderSync,
  Layers,
  Video,
  Zap,
};

const CATEGORY_TABS: Array<{ id: 'all' | ConnectorCategory; label: string }> = [
  { id: 'all', label: 'All Plugins' },
  { id: 'storage', label: 'Cloud Drives' },
  { id: 'workspace', label: 'Workspace' },
  { id: 'comms', label: 'Comms' },
  { id: 'dev', label: 'Dev & Automation' },
];

interface DiscoveredMcpServer {
  id: string;
  pack: string;
  command?: string;
  url?: string;
  remoteUrl?: string;
  connected?: boolean;
  isCustom?: boolean;
}

interface DiscoveredMcpTool {
  server: string;
  name: string;
  description?: string;
  pack?: string;
}

const DEFAULT_FALLBACK_SERVERS: DiscoveredMcpServer[] = [
  { id: 'sutraflow-sovereign-vault', pack: 'core', url: 'http://127.0.0.1:8000/sse', remoteUrl: 'https://sutraflow.us/mcp' },
  { id: 'sutra-legal', pack: 'legal', command: 'python src/mcp_servers/legal_mcp.py' },
  { id: 'sutra-medical', pack: 'legal', command: 'python src/mcp_servers/medical_mcp.py' },
  { id: 'sutra-finance', pack: 'legal', command: 'python src/mcp_servers/finance_mcp.py' },
  { id: 'reddit-intent-radar', pack: 'business', command: 'python 03_APPS/reddit_intent_radar/radar_mcp.py' },
];

export const ConnectorsTab: React.FC = () => {
  const [connectors, setConnectors] = useState<ConnectorInfo[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ConnectorCategory>('all');
  const [editingTokenId, setEditingTokenId] = useState<string | null>(null);
  const [tokenInput, setTokenInput] = useState('');

  // MCP Servers & Per-Tool Policies
  const [mcpServers, setMcpServers] = useState<DiscoveredMcpServer[]>([]);
  const [mcpTools, setMcpTools] = useState<DiscoveredMcpTool[]>([]);
  const [loadingMcp, setLoadingMcp] = useState(false);
  const [toolSearch, setToolSearch] = useState('');
  const [policyVersion, setPolicyVersion] = useState(0);

  // Add Custom MCP inline form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newServerId, setNewServerId] = useState('');
  const [newServerPack, setNewServerPack] = useState('core');
  const [newServerEndpoint, setNewServerEndpoint] = useState('');

  const refreshMcp = useCallback(async () => {
    setLoadingMcp(true);
    try {
      const bridge = (window as any).electronBridge;
      let serverList: DiscoveredMcpServer[] = [];
      let discoveredTools: DiscoveredMcpTool[] = [];

      if (bridge?.mcp?.listServers) {
        const res = await bridge.mcp.listServers();
        if (res?.success && Array.isArray(res.servers)) {
          serverList = res.servers.map((s: any) => ({
            id: s.id || s.name,
            pack: s.pack || 'core',
            command: s.command,
            url: s.url,
            remoteUrl: s.remoteUrl,
            connected: Boolean(s.connected),
          }));
        }
      }
      if (serverList.length === 0) {
        serverList = [...DEFAULT_FALLBACK_SERVERS];
      }

      // Append user-added custom MCP servers
      const custom = mcpPolicyStore.getCustomServers().map((c: CustomMcpServerEntry) => ({
        id: c.id,
        pack: c.pack || 'custom',
        command: c.command,
        url: c.url,
        isCustom: true,
      }));
      const mergedServers = [
        ...serverList,
        ...custom.filter(c => !serverList.some(s => s.id === c.id)),
      ];
      setMcpServers(mergedServers);

      if (bridge?.mcp?.listTools) {
        const tRes = await bridge.mcp.listTools();
        if (tRes?.success && Array.isArray(tRes.tools)) {
          discoveredTools = tRes.tools.map((t: any) => ({
            server: t.server || 'mcp',
            name: t.name,
            description: t.description || '',
            pack: t.pack || 'core',
          }));
        }
      }

      // Always include core sovereign tools so Allow/Ask/Deny works in both Electron & Browser
      const existingNames = new Set(discoveredTools.map(t => t.name));
      for (const def of SOVEREIGN_TOOL_DEFINITIONS) {
        if (!existingNames.has(def.function.name)) {
          discoveredTools.push({
            server: def.function.name.includes('labor') || def.function.name.includes('8ccr') || def.function.name.includes('med_legal') || def.function.name.includes('pleading') || def.function.name.includes('courtlistener')
              ? 'sutra-legal'
              : 'sutra-core',
            name: def.function.name,
            description: def.function.description,
          });
        }
      }
      setMcpTools(discoveredTools);
    } catch (err) {
      console.warn('MCP discovery fallback:', err);
      setMcpServers(DEFAULT_FALLBACK_SERVERS);
    } finally {
      setLoadingMcp(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = connectorService.subscribe((list) => {
      setConnectors(list);
    });
    refreshMcp();
    return () => unsubscribe();
  }, [refreshMcp]);

  const handleToggleServer = (serverId: string) => {
    const next = !mcpPolicyStore.isServerEnabled(serverId);
    mcpPolicyStore.setServerEnabled(serverId, next);
    setPolicyVersion(v => v + 1);
    toast.success(`${next ? 'Hooked' : 'Unhooked'} MCP server "${serverId}"`);
  };

  const handleToolPolicyChange = (toolKey: string, mode: ToolPolicyMode) => {
    mcpPolicyStore.setToolPolicy(toolKey, mode);
    setPolicyVersion(v => v + 1);
    toast.success(`Policy set to ${mode.toUpperCase()} for ${toolKey}`);
  };

  const handleAddCustomServer = () => {
    const id = newServerId.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    const endpoint = newServerEndpoint.trim();
    if (!id || !endpoint) {
      toast.error('Enter a server ID and URL or command');
      return;
    }
    const isUrl = endpoint.startsWith('http://') || endpoint.startsWith('https://');
    mcpPolicyStore.addCustomServer({
      id,
      name: id,
      pack: newServerPack,
      transport: isUrl ? 'sse' : 'stdio',
      url: isUrl ? endpoint : undefined,
      command: isUrl ? undefined : endpoint,
    });
    setNewServerId('');
    setNewServerEndpoint('');
    setShowAddForm(false);
    toast.success(`Added MCP server "${id}"`);
    refreshMcp();
  };

  const handleRemoveCustomServer = (id: string) => {
    mcpPolicyStore.removeCustomServer(id);
    toast.success(`Removed custom MCP "${id}"`);
    refreshMcp();
  };

  const handleCopySutraMcpSnippet = () => {
    const snippet = JSON.stringify(
      {
        mcpServers: {
          'sutraflow-cloud': {
            url: 'https://sutraflow.us/mcp',
          },
        },
      },
      null,
      2
    );
    navigator.clipboard?.writeText(snippet);
    toast.success('Copied SutraFlow MCP config for Antigravity / Claude / Cursor!');
  };

  const handleAction = async (connector: ConnectorInfo) => {
    const { id, status, authMode } = connector;
    if (status === 'connected') {
      setLoadingId(id);
      try {
        const success = await connectorService.disconnect(id);
        if (success) {
          toast.success(`Disconnected from ${connector.name}`);
        } else {
          toast.error(`Failed to disconnect from ${connector.name}`);
        }
      } catch (e) {
        console.error(e);
        toast.error('An error occurred during connector toggle');
      } finally {
        setLoadingId(null);
      }
      return;
    }

    if (authMode === 'token') {
      setEditingTokenId(id);
      setTokenInput(connectorService.getToken(id) || '');
      return;
    }

    setLoadingId(id);
    try {
      const success = await connectorService.connect(id);
      if (success) {
        toast.success(`Connection process started for ${connector.name}`);
      } else {
        toast.error(`Failed to connect to ${connector.name}`);
      }
    } catch (e) {
      console.error(e);
      toast.error('An error occurred during connector toggle');
    } finally {
      setLoadingId(null);
    }
  };

  const handleSaveToken = async (connector: ConnectorInfo) => {
    const trimmed = tokenInput.trim();
    if (!trimmed) {
      toast.error(`Enter a valid ${connector.tokenLabel || 'token'}`);
      return;
    }
    setLoadingId(connector.id);
    try {
      const ok = await connectorService.saveToken(connector.id, trimmed);
      if (ok) {
        toast.success(`Connected ${connector.name} (stored locally in BYOK vault)`);
        setEditingTokenId(null);
        setTokenInput('');
      } else {
        toast.error(`Could not save credentials for ${connector.name}`);
      }
    } finally {
      setLoadingId(null);
    }
  };

  const visibleConnectors = connectors.filter(c =>
    categoryFilter === 'all' ? true : c.category === categoryFilter
  );

  const filteredTools = mcpTools.filter(t => {
    if (!toolSearch.trim()) return true;
    const q = toolSearch.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      t.server.toLowerCase().includes(q) ||
      (t.description || '').toLowerCase().includes(q)
    );
  });

  // Reference policyVersion so React re-renders switches & selects cleanly
  void policyVersion;

  return (
    <div className="space-y-6">
      {/* ─── SECTION 1: MCP SERVERS (1-CLICK HOOK / UNHOOK) ─── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Plug className="w-4 h-4 text-emerald-500" />
              MCP Servers
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
              Hook or unhook Model Context Protocol servers in 1 click. Changes apply on the very next agent turn.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopySutraMcpSnippet}
              className="px-2.5 py-1.5 rounded-lg text-[10px] font-semibold border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 flex items-center gap-1 transition-all cursor-pointer"
              title="Copy JSON config to plug SutraFlow into Antigravity, Claude Desktop, or Cursor"
            >
              <Copy className="w-3 h-3 text-emerald-500" />
              Export MCP
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(v => !v)}
              className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 transition-all cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              Add
            </button>
            <button
              type="button"
              onClick={refreshMcp}
              disabled={loadingMcp}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              title="Refresh MCP servers & tools"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingMcp ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {showAddForm && (
          <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 grid grid-cols-1 md:grid-cols-12 gap-2">
            <input
              type="text"
              value={newServerId}
              onChange={(e) => setNewServerId(e.target.value)}
              placeholder="server-id (e.g. hubspot-mcp)"
              className="md:col-span-3 px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={newServerEndpoint}
              onChange={(e) => setNewServerEndpoint(e.target.value)}
              placeholder="https://.../sse or npx -y @modelcontextprotocol/server-memory"
              className="md:col-span-5 px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-mono"
            />
            <select
              value={newServerPack}
              onChange={(e) => setNewServerPack(e.target.value)}
              className="md:col-span-2 px-2 py-1.5 rounded-lg text-xs bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
            >
              <option value="core">Core</option>
              <option value="business">Business</option>
              <option value="legal">Legal</option>
              <option value="custom">Custom</option>
            </select>
            <button
              type="button"
              onClick={handleAddCustomServer}
              className="md:col-span-2 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
            >
              Save
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {mcpServers.map((srv) => {
            const enabled = mcpPolicyStore.isServerEnabled(srv.id);
            return (
              <div
                key={srv.id}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl border transition-all ${
                  enabled
                    ? 'bg-white dark:bg-[#0d1322]/80 border-slate-200 dark:border-white/10'
                    : 'bg-slate-100/60 dark:bg-white/[0.02] border-slate-200/60 dark:border-white/5 opacity-60'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${enabled ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{srv.id}</span>
                    <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300 font-semibold">
                      {srv.pack}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate font-mono mt-0.5">
                    {srv.url || srv.command || 'stdio MCP server'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {srv.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomServer(srv.id)}
                      className="p-1 text-slate-400 hover:text-red-400 cursor-pointer"
                      title="Remove custom server"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleServer(srv.id)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                      enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                    title={enabled ? 'Unhook MCP server' : 'Hook MCP server'}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        enabled ? 'translate-x-4' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── SECTION 2: PER-TOOL ALLOW / ASK / DENY (ANTIGRAVITY STYLE) ─── */}
      <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-blue-500" />
              MCP Tools Policy ({filteredTools.length})
            </h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Control external and sovereign tools individually (`Allow`, `Ask`, or `Deny`).
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="relative">
              <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={toolSearch}
                onChange={(e) => setToolSearch(e.target.value)}
                placeholder="Filter tools..."
                className="pl-7 pr-2.5 py-1 rounded-lg text-[11px] bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white w-44"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                mcpPolicyStore.resetAllToolPolicies();
                setPolicyVersion(v => v + 1);
                toast.info('Reset all tool policies to Allow');
              }}
              className="px-2 py-1 rounded-lg text-[10px] border border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
              title="Reset all policies to Allow"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>
        </div>

        <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
          {filteredTools.map((tool) => {
            const qualified = `${tool.server}/${tool.name}`;
            const policy = mcpPolicyStore.getToolPolicy(qualified);
            return (
              <div
                key={qualified}
                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0d1322]/70 border border-slate-200 dark:border-white/10"
              >
                <select
                  value={policy}
                  onChange={(e) => handleToolPolicyChange(qualified, e.target.value as ToolPolicyMode)}
                  className={`text-[11px] font-semibold rounded-md px-2 py-1 border focus:outline-none ${
                    policy === 'deny'
                      ? 'bg-red-500/10 border-red-500/30 text-red-500'
                      : policy === 'ask'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-500'
                        : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <option value="allow">Allow</option>
                  <option value="ask">Ask</option>
                  <option value="deny">Deny</option>
                </select>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-mono text-slate-800 dark:text-slate-200 truncate">{qualified}</div>
                  {tool.description && (
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{tool.description}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── SECTION 3: INTEGRATIONS & CLOUD CONNECTORS (NOV 28 PRESERVED) ─── */}
      <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-white/10">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">Integrations &amp; Cloud Connectors</h4>
          <p className="text-slate-600 dark:text-slate-400 text-xs mt-0.5">
            Expose external databases, mail clients, and file system hubs to the Sovereign AI Cortex.
          </p>
        </div>

        <div className="grid gap-3">
          {/* Elite Law (elite.sutraflow.us / local genieflow-law port 3002 MCP bridge) */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-gradient-to-r from-emerald-50/70 via-white to-teal-50/50 dark:from-emerald-950/20 dark:via-[#0f1422] dark:to-teal-950/20 border border-emerald-200/80 dark:border-emerald-500/30 rounded-xl shadow-xs">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400">
                <Scale className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">Elite Law — Practice Intelligence</h4>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    Netlify Live
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 text-xs mt-0.5 truncate">
                  https://elite.sutraflow.us · Local repo: C:\00 apps\genieflow-law · MCP Bridge: localhost:3002
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  window.open('https://elite.sutraflow.us/', '_blank', 'noopener,noreferrer');
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold border border-emerald-500/40 bg-white dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/25 transition flex items-center gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Live Site
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-1">
            {CATEGORY_TABS.map(tab => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-[#0f1422] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {visibleConnectors.map((c) => {
            const Icon = ICON_MAP[c.iconName] || Code;
            const isConnected = c.status === 'connected';
            const isLoading = loadingId === c.id;
            const isEditing = editingTokenId === c.id;

            return (
              <div
                key={c.id}
                className="p-4 bg-white dark:bg-[#0f1422] border border-slate-200 dark:border-white/10 rounded-xl shadow-xs hover:border-slate-300 dark:hover:border-white/20 transition-all space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isConnected
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">{c.name}</h4>
                      <p className="text-slate-600 dark:text-slate-400 text-xs mt-0.5">{c.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                        isConnected
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-white/10 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {isConnected ? <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <AlertCircle className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />}
                      {isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                    <button
                      onClick={() => handleAction(c)}
                      disabled={isLoading}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 min-w-[92px] justify-center cursor-pointer ${
                        isConnected
                          ? 'border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/50'
                          : 'border-emerald-600 dark:border-emerald-500/40 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600/20 dark:hover:bg-emerald-600/30 text-white dark:text-emerald-300 shadow-2xs'
                      }`}
                    >
                      {isLoading ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : isConnected ? (
                        'Disconnect'
                      ) : (
                        'Connect'
                      )}
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        value={tokenInput}
                        onChange={(e) => setTokenInput(e.target.value)}
                        placeholder={c.tokenPlaceholder || `Paste ${c.name} token or webhook URL`}
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleSaveToken(c);
                        }}
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      {c.docsUrl && (
                        <button
                          type="button"
                          onClick={() => window.open(c.docsUrl, '_blank', 'noopener,noreferrer')}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Get Key
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleSaveToken(c)}
                        disabled={isLoading}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                      >
                        Save &amp; Connect
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTokenId(null);
                          setTokenInput('');
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                        aria-label="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
