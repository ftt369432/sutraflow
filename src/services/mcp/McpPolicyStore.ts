/**
 * McpPolicyStore.ts
 * ============================================================================
 * Compact, localStorage-persisted policy & toggle store for SutraFlow's
 * Antigravity-style Customizations & Gearbox Settings:
 * - Hook / unhook MCP servers (1-click ON/OFF)
 * - Per-tool execution policy ('allow' | 'ask' | 'deny')
 * - Enable / disable discovered SKILL.md playbooks
 * - Custom user-added MCP server entries
 * - Interface Layout mode ('knowledge-work' | 'engineering')
 * - Local vs Cloud execution permission levels ('turbo' | 'ask' | 'read-only')
 * ============================================================================
 */

export type ToolPolicyMode = 'allow' | 'ask' | 'deny';
export type InterfaceLayoutMode = 'knowledge-work' | 'engineering';
export type ExecutionPermissionTier = 'turbo' | 'ask' | 'read-only';

export interface CustomMcpServerEntry {
  id: string;
  name: string;
  pack: string;
  transport: 'sse' | 'stdio';
  url?: string;
  command?: string;
  args?: string[];
  description?: string;
}

export interface ExecutionPermissions {
  local: ExecutionPermissionTier;
  cloud: ExecutionPermissionTier;
}

const KEYS = {
  disabledServers: 'sutraflow_disabled_mcp_servers',
  toolPolicies: 'sutraflow_mcp_tool_policies',
  disabledSkills: 'sutraflow_disabled_skills',
  customServers: 'sutraflow_custom_mcp_servers',
  layoutMode: 'sutraflow_layout_mode',
  execPermissions: 'sutraflow_exec_permissions',
} as const;

export const MCP_POLICY_CHANGED_EVENT = 'sutraflow:mcp-policy-changed';

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(MCP_POLICY_CHANGED_EVENT, { detail: { key } }));
    }
  } catch {
    // ignore storage quota errors
  }
}

export const mcpPolicyStore = {
  // ── MCP Server Hook / Unhook ─────────────────────────────
  getDisabledServers(): string[] {
    return safeReadJson<string[]>(KEYS.disabledServers, []);
  },

  isServerEnabled(serverId: string): boolean {
    const disabled = this.getDisabledServers();
    return !disabled.includes(serverId);
  },

  setServerEnabled(serverId: string, enabled: boolean): void {
    const current = new Set(this.getDisabledServers());
    if (enabled) current.delete(serverId);
    else current.add(serverId);
    safeWriteJson(KEYS.disabledServers, Array.from(current));
  },

  // ── Per-Tool Allow / Ask / Deny Policies ─────────────────
  getAllToolPolicies(): Record<string, ToolPolicyMode> {
    return safeReadJson<Record<string, ToolPolicyMode>>(KEYS.toolPolicies, {});
  },

  getToolPolicy(toolKey: string): ToolPolicyMode {
    const policies = this.getAllToolPolicies();
    if (policies[toolKey]) return policies[toolKey];
    // Also check unqualified tool name if key is server/tool
    const shortName = toolKey.includes('/') ? toolKey.split('/').pop()! : toolKey;
    return policies[shortName] || 'allow';
  },

  setToolPolicy(toolKey: string, mode: ToolPolicyMode): void {
    const policies = this.getAllToolPolicies();
    if (mode === 'allow') {
      delete policies[toolKey];
    } else {
      policies[toolKey] = mode;
    }
    safeWriteJson(KEYS.toolPolicies, policies);
  },

  resetAllToolPolicies(): void {
    safeWriteJson(KEYS.toolPolicies, {});
  },

  // ── SKILL.md Enable / Disable ────────────────────────────
  getDisabledSkills(): string[] {
    return safeReadJson<string[]>(KEYS.disabledSkills, []);
  },

  isSkillEnabled(skillName: string): boolean {
    return !this.getDisabledSkills().includes(skillName);
  },

  setSkillEnabled(skillName: string, enabled: boolean): void {
    const current = new Set(this.getDisabledSkills());
    if (enabled) current.delete(skillName);
    else current.add(skillName);
    safeWriteJson(KEYS.disabledSkills, Array.from(current));
  },

  // ── Custom MCP Servers ───────────────────────────────────
  getCustomServers(): CustomMcpServerEntry[] {
    return safeReadJson<CustomMcpServerEntry[]>(KEYS.customServers, []);
  },

  addCustomServer(entry: CustomMcpServerEntry): void {
    const list = this.getCustomServers().filter(s => s.id !== entry.id);
    list.push(entry);
    safeWriteJson(KEYS.customServers, list);
  },

  removeCustomServer(id: string): void {
    const list = this.getCustomServers().filter(s => s.id !== id);
    safeWriteJson(KEYS.customServers, list);
  },

  // ── Interface Layout & Execution Permissions ─────────────
  getLayoutMode(): InterfaceLayoutMode {
    try {
      const val = typeof localStorage !== 'undefined' ? localStorage.getItem(KEYS.layoutMode) : null;
      return val === 'knowledge-work' ? 'knowledge-work' : 'engineering';
    } catch {
      return 'engineering';
    }
  },

  setLayoutMode(mode: InterfaceLayoutMode): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(KEYS.layoutMode, mode);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(MCP_POLICY_CHANGED_EVENT, { detail: { key: KEYS.layoutMode, mode } }));
      }
    } catch {}
  },

  getExecutionPermissions(): ExecutionPermissions {
    return safeReadJson<ExecutionPermissions>(KEYS.execPermissions, {
      local: 'turbo',
      cloud: 'turbo',
    });
  },

  setExecutionPermissions(perms: Partial<ExecutionPermissions>): ExecutionPermissions {
    const next = { ...this.getExecutionPermissions(), ...perms };
    safeWriteJson(KEYS.execPermissions, next);
    // Keep legacy genieflow_agent_trust_level in sync for SkillExecutor / Guardrails
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(
          'genieflow_agent_trust_level',
          next.local === 'read-only' ? 'read-only' : next.local === 'ask' ? 'standard' : 'full'
        );
      }
    } catch {}
    return next;
  },
};
