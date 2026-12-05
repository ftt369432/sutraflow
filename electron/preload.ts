/**
 * 🔌 GenieFlow Agentic OS — Electron Preload Script
 * 
 * This is the secure bridge between the renderer (React app) and 
 * the main process (Earth layer). It exposes a safe `window.electronBridge`
 * API that the SkillBridge can detect and use instead of WebSocket.
 * 
 * Context isolation is ON — the renderer can only call what's exposed here.
 */

import { contextBridge, ipcRenderer } from 'electron';

// ─── Expose the Earth Bridge to the Renderer ─────────────────

contextBridge.exposeInMainWorld('electronBridge', {

  // ── Identity ─────────────────────────────────────────────
  isElectron: true,

  // ── File System ──────────────────────────────────────────
  fs: {
    writeFile: (args: { path: string; content: string; encoding?: string }) =>
      ipcRenderer.invoke('earth:fs.write_file', args),

    readFile: (args: { path: string; encoding?: string }) =>
      ipcRenderer.invoke('earth:fs.read_file', args),

    listFiles: (args: { path: string }) =>
      ipcRenderer.invoke('earth:fs.list_files', args),

    moveFile: (args: { source: string; destination: string }) =>
      ipcRenderer.invoke('earth:fs.move_file', args),

    deleteFile: (args: { path: string }) =>
      ipcRenderer.invoke('earth:fs.delete_file', args),

    mkdir: (args: { path: string }) =>
      ipcRenderer.invoke('earth:fs.mkdir', args),

    stat: (args: { path: string }) =>
      ipcRenderer.invoke('earth:fs.stat', args),
  },

  // ── Shell ────────────────────────────────────────────────
  shell: {
    exec: (args: { command: string; cwd?: string }) =>
      ipcRenderer.invoke('earth:shell.exec', args),
  },

  // ── System ───────────────────────────────────────────────
  system: {
    info: () =>
      ipcRenderer.invoke('earth:system.info'),

    openPath: (args: { path: string }) =>
      ipcRenderer.invoke('earth:system.open', args),

    openExternal: (args: { url: string }) =>
      ipcRenderer.invoke('earth:system.openExternal', args),

    toggleFullscreen: () =>
      ipcRenderer.invoke('earth:window.toggleFullscreen'),

    restart: () =>
      ipcRenderer.invoke('earth:system.restart'),

    getSecret: (key: string) =>
      ipcRenderer.invoke('earth:system.get_secret', key),
  },

  // ── Hardware & Local AI Discovery ────────────────────────
  hardware: {
    detect: () =>
      ipcRenderer.invoke('earth:hardware.detect'),

    searchHf: (args: { query: string; limit?: number }) =>
      ipcRenderer.invoke('earth:hardware.searchHf', args),

    pullOllama: (args: { model: string }) =>
      ipcRenderer.invoke('earth:hardware.pullOllama', args),
  },

  // ── GPU & Local Inference Telemetry ──────────────────────
  gpu: {
    detect: () =>
      ipcRenderer.invoke('earth:gpu.detect'),
  },

  // ── Universal MCP Client Hub ─────────────────────────────
  mcp: {
    listServers: (args?: { pack?: string }) =>
      ipcRenderer.invoke('earth:mcp.list_servers', args),

    listTools: (args?: { pack?: string; server?: string }) =>
      ipcRenderer.invoke('earth:mcp.list_tools', args),

    callTool: (args: { server?: string; name: string; arguments?: Record<string, any> }) =>
      ipcRenderer.invoke('earth:mcp.call_tool', args),

    // Snake-case aliases for universal bridge compatibility
    list_servers: (args?: { pack?: string }) =>
      ipcRenderer.invoke('earth:mcp.list_servers', args),

    list_tools: (args?: { pack?: string; server?: string }) =>
      ipcRenderer.invoke('earth:mcp.list_tools', args),

    call_tool: (args: { server?: string; name: string; arguments?: Record<string, any> }) =>
      ipcRenderer.invoke('earth:mcp.call_tool', args),
  },

  // ── Dialogs ──────────────────────────────────────────────
  dialog: {
    openFile: () =>
      ipcRenderer.invoke('earth:dialog.openFile'),

    openFolder: () =>
      ipcRenderer.invoke('earth:dialog.openFolder'),

    saveFile: (args: { defaultPath?: string }) =>
      ipcRenderer.invoke('earth:dialog.saveFile', args),
  },

  // ── Events (Main → Renderer) ─────────────────────────────
  on: (channel: string, callback: (...args: any[]) => void) => {
    const validChannels = ['heartbeat-toggle', 'earth-status'];
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (_event, ...args) => callback(...args));
    }
  },

  removeListener: (channel: string, callback: (...args: any[]) => void) => {
    const validChannels = ['heartbeat-toggle', 'earth-status'];
    if (validChannels.includes(channel)) {
      ipcRenderer.removeListener(channel, callback);
    }
  },
});

console.log('🔌 GenieFlow Earth Bridge: Preload initialized');
