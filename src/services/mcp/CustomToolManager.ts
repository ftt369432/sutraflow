/**
 * CustomToolManager — Dynamic Hot-Registerable Custom Tool & Python MCP Bridge
 * ============================================================================
 * Loads user/agent-created tools persisted in `.agents/tools/` via Vite's
 * `/api/custom-tools/*` middleware and bridges all 29 Python tools from
 * `src/mcp_servers/sutra_mcp_unified.py` via `/api/mcp/*`.
 * ============================================================================
 */

import type { ToolDefinition } from './McpToolRegistry';

export interface CustomToolSpec {
  name: string;
  description: string;
  parameters: Record<string, any>;
  runtime: 'python' | 'node' | 'powershell';
  scriptFile: string;
  createdAt?: string;
  author?: string;
}

export interface UnifiedMcpToolSpec {
  name: string;
  description: string;
  parameters?: Record<string, any>;
}

class CustomToolManagerImpl {
  private customTools = new Map<string, CustomToolSpec>();
  private mcpTools = new Map<string, UnifiedMcpToolSpec>();
  private lastCustomSync = 0;
  private lastMcpSync = 0;

  public async refreshCustomTools(force = false): Promise<CustomToolSpec[]> {
    if (!force && this.lastCustomSync > 0 && Date.now() - this.lastCustomSync < 15_000) {
      return Array.from(this.customTools.values());
    }
    if (typeof fetch === 'undefined') return Array.from(this.customTools.values());
    try {
      const res = await fetch('/api/custom-tools/list', { signal: AbortSignal.timeout(5000) });
      if (!res.ok) return Array.from(this.customTools.values());
      const data = await res.json();
      if (data?.success && Array.isArray(data.tools)) {
        this.customTools.clear();
        for (const t of data.tools) {
          if (t?.name) this.customTools.set(t.name, t);
        }
        this.lastCustomSync = Date.now();
      }
    } catch {
      // Dev middleware may be unavailable in static/unit test mode
    }
    return Array.from(this.customTools.values());
  }

  public async refreshUnifiedMcpTools(force = false): Promise<UnifiedMcpToolSpec[]> {
    if (!force && this.lastMcpSync > 0 && Date.now() - this.lastMcpSync < 120_000) {
      return Array.from(this.mcpTools.values());
    }
    if (typeof fetch === 'undefined') return Array.from(this.mcpTools.values());
    try {
      const res = await fetch(`/api/mcp/tools${force ? '?refresh=1' : ''}`, { signal: AbortSignal.timeout(15_000) });
      if (!res.ok) return Array.from(this.mcpTools.values());
      const data = await res.json();
      if (data?.success && Array.isArray(data.tools)) {
        this.mcpTools.clear();
        for (const t of data.tools) {
          if (t?.name) this.mcpTools.set(t.name, t);
        }
        this.lastMcpSync = Date.now();
      }
    } catch {}
    return Array.from(this.mcpTools.values());
  }

  public getDynamicToolDefinitions(): ToolDefinition[] {
    return Array.from(this.customTools.values()).map((spec) => ({
      type: 'function',
      function: {
        name: spec.name,
        description: `[Custom Tool · ${spec.runtime}] ${spec.description}`,
        parameters: spec.parameters && typeof spec.parameters === 'object'
          ? spec.parameters
          : { type: 'object', properties: {} }
      }
    }));
  }

  public hasCustomTool(name: string): boolean {
    return this.customTools.has(name);
  }

  public hasMcpTool(name: string): boolean {
    return this.mcpTools.has(name);
  }

  public listLoadedCustomTools(): CustomToolSpec[] {
    return Array.from(this.customTools.values());
  }

  public async saveCustomTool(input: {
    name: string;
    description: string;
    parameters?: Record<string, any>;
    runtime?: 'python' | 'node' | 'powershell';
    code: string;
    author?: string;
  }): Promise<{ success: boolean; manifest?: CustomToolSpec; scriptPath?: string; error?: string }> {
    try {
      const res = await fetch('/api/custom-tools/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(10_000)
      });
      const data = await res.json();
      if (data?.success && data.manifest) {
        this.customTools.set(data.manifest.name, data.manifest);
        this.lastCustomSync = Date.now();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('sutraflow:custom-tools-updated', {
            detail: { action: 'saved', tool: data.manifest }
          }));
        }
        return { success: true, manifest: data.manifest, scriptPath: data.scriptPath };
      }
      return { success: false, error: data?.error || `HTTP ${res.status}` };
    } catch (err: any) {
      return { success: false, error: err?.message || String(err) };
    }
  }

  public async runCustomTool(name: string, args: Record<string, any>): Promise<string> {
    try {
      const res = await fetch('/api/custom-tools/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, args }),
        signal: AbortSignal.timeout(35_000)
      });
      const data = await res.json();
      if (data?.success) {
        return `[Custom Tool '${name}' (${data.durationMs}ms)]\n${data.output || '(no output)'}`;
      }
      return `[Custom Tool '${name}' Error (exit ${data?.exitCode ?? '?'}):]\n${data?.error || data?.stderr || data?.output || 'Execution failed'}`;
    } catch (err: any) {
      return `Error executing custom tool '${name}': ${err?.message || String(err)}`;
    }
  }

  public async callUnifiedMcpTool(tool: string, args: Record<string, any>): Promise<string> {
    try {
      const res = await fetch('/api/mcp/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool, args }),
        signal: AbortSignal.timeout(50_000)
      });
      const data = await res.json();
      if (data?.success) {
        return typeof data.result === 'string' ? data.result : JSON.stringify(data.result, null, 2);
      }
      return `[Unified MCP '${tool}' Error]: ${data?.error || `HTTP ${res.status}`}`;
    } catch (err: any) {
      return `Error calling Unified MCP tool '${tool}': ${err?.message || String(err)}`;
    }
  }
}

export const CustomToolManager = new CustomToolManagerImpl();
