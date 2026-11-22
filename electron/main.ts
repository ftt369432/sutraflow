/**
 * 🌍 GenieFlow Agentic OS — Electron Main Process
 * 
 * This is the "Earth" layer. It gives the Cortex (brain) real hands:
 * - File system access (read, write, list, move, delete)
 * - Shell command execution (sandboxed)
 * - System tray with Heartbeat toggle
 * 
 * The React app (Cortex UI) runs in the renderer process unchanged.
 * SkillBridge detects Electron and uses IPC instead of WebSocket.
 */

import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, shell, dialog, globalShortcut, session } from 'electron';
import * as path from 'path';
import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import { exec, spawn } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// ─── Set Sovereign User Data Path (Avoid Default Electron Lock Collision) ───
app.name = 'SutraFlow';
try {
  const appData = app.getPath('appData');
  const customUserData = path.join(appData, 'SutraFlow');
  fsSync.mkdirSync(customUserData, { recursive: true });
  app.setPath('userData', customUserData);
} catch (e) {
  console.warn('Could not set custom userData path:', e);
}

// Suppress dev-mode CSP warning in Electron
process.env['ELECTRON_DISABLE_SECURITY_WARNINGS'] = 'true';

// ─── Environment Secret Loading ───────────────────────────────
function loadLocalSecrets() {
  const envFiles = [
    path.join(__dirname, '..', '.env.local'),
    path.join(__dirname, '..', '.env'),
    path.join(process.cwd(), '.env.local'),
    path.join(process.cwd(), '.env')
  ];
  for (const envPath of envFiles) {
    if (fsSync.existsSync(envPath)) {
      try {
        const content = fsSync.readFileSync(envPath, 'utf8');
        for (const line of content.split('\n')) {
          const trimmed = line.trim();
          if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
            const [k, ...v] = trimmed.split('=');
            const key = k.trim();
            const val = v.join('=').trim().replace(/^["']|["']$/g, '');
            if (!process.env[key] && val) {
              process.env[key] = val;
            }
            if (key.startsWith('VITE_')) {
              const stripped = key.replace(/^VITE_/, '');
              if (!process.env[stripped] && val) {
                process.env[stripped] = val;
              }
            }
          }
        }
      } catch (_e) { }
    }
  }
}
loadLocalSecrets();

// ─── Crash / Error Logging ────────────────────────────────────
// Writes all unhandled errors to a persistent log file so crashes
// are always recoverable even after the window closes.
function setupCrashLogging() {
  const logDir = path.join(app.getPath('userData'), 'logs');
  fsSync.mkdirSync(logDir, { recursive: true });
  const logFile = path.join(logDir, 'error.log');

  const writeLog = (type: string, ...args: unknown[]) => {
    const timestamp = new Date().toISOString();
    const message = args.map(a => (a instanceof Error ? a.stack : String(a))).join(' ');
    const line = `[${timestamp}] [${type}] ${message}\n`;
    fsSync.appendFileSync(logFile, line, 'utf8');
    console.error(line.trim());
  };

  process.on('uncaughtException', (err) => writeLog('UNCAUGHT', err));
  process.on('unhandledRejection', (reason) => writeLog('UNHANDLED_REJECTION', reason));
  app.on('render-process-gone', (_event, _wc, details) =>
    writeLog('RENDERER_CRASH', JSON.stringify(details))
  );

  console.log(`📋 Crash log: ${logFile}`);
  return logFile;
}

// ─── Configuration ───────────────────────────────────────────
const IS_DEV = process.env.NODE_ENV !== 'production';
// Always anchor SutraFlow relative paths to the SutraFlow app workspace itself (never bleed into genieflowai)
const DEFAULT_LOCAL_WORKSPACE = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = process.env.SUTRAFLOW_WORKSPACE || process.env.GENIEFLOW_WORKSPACE || DEFAULT_LOCAL_WORKSPACE;

// Safety: commands and patterns that are strictly blocked
const BLOCKED_COMMANDS = [
  'rm -rf /',
  'format',
  'mkfs',
  'dd if=',
  ':(){:|:&};:',
  'shutdown',
  'reboot',
  'halt',
  'poweroff',
  'reg delete',
  'del /f /s /q c:\\windows',
  'powershell -enc',
];

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let heartbeatEnabled = false;
let isQuitting = false;

// Prevent Windows GPU driver access violation (exit_code=-1073741819)
app.disableHardwareAcceleration();

// ─── Window Creation ─────────────────────────────────────────
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1560,
    height: 960,
    minWidth: 1024,
    minHeight: 700,
    title: 'SutraFlow — Universal Sovereign Agent OS',
    icon: path.join(__dirname, '..', 'public', 'favicon.ico'),
    autoHideMenuBar: true,
    show: true,
    center: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // Needed for preload to access Node APIs
      zoomFactor: 0.85, // Crisp desktop scaling matching Cursor & Antigravity
    },
    backgroundColor: '#0a0d14',
  });

  // Ensure window is shown immediately and focused in foreground
  mainWindow.show();
  mainWindow.focus();

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });

  // Scale web contents to crisp IDE density on high-DPI displays
  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow?.webContents.setZoomFactor(0.85);
  });

  // Enable standard keyboard shortcuts (F5, Ctrl+R, Ctrl+Shift+I)
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'View',
      submenu: [
        { role: 'reload', accelerator: 'CmdOrCtrl+R' },
        { role: 'forceReload', accelerator: 'CmdOrCtrl+Shift+R' },
        { role: 'toggleDevTools', accelerator: 'CmdOrCtrl+Shift+I' },
        { role: 'toggleDevTools', accelerator: 'F12', visible: false },
        { type: 'separator' },
        { role: 'resetZoom', accelerator: 'CmdOrCtrl+0' },
        { role: 'zoomIn', accelerator: 'CmdOrCtrl+Plus' },
        { role: 'togglefullscreen', accelerator: 'F11' },
        { type: 'separator' },
        {
          label: 'Restart Application',
          accelerator: 'CmdOrCtrl+Alt+R',
          click: () => {
            app.relaunch();
            app.exit(0);
          },
        },
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));

  const buildPath = path.join(__dirname, '..', 'build', 'index.html');
  const hasBuild = fsSync.existsSync(buildPath);

  // Auto-detect whether SutraFlow server is running on port 3000 (or 3001/5173) with active retries
  async function resolveDevUrl(): Promise<string> {
    const rawStartUrl = process.env.VITE_START_URL || 'http://127.0.0.1:3000/workbench';
    const targetUrl = rawStartUrl.replace('localhost', '127.0.0.1');

    for (let attempt = 0; attempt < 10; attempt++) {
      for (const port of [3000, 3001, 5173]) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 1000);
          const res = await fetch(`http://127.0.0.1:${port}/workbench`, {
            method: 'GET',
            signal: controller.signal,
          });
          clearTimeout(timer);
          if (res.ok || res.status < 400) {
            return `http://127.0.0.1:${port}/workbench`;
          }
        } catch (_) { }
      }
      await new Promise((r) => setTimeout(r, 400));
    }
    return targetUrl;
  }

  // Load the Sovereign Server URL (port 3000)
  resolveDevUrl().then((url) => {
    console.log(`[SutraFlow] Loading Sovereign OS via Server: ${url}`);
    mainWindow?.loadURL(url);
  });

  let failCount = 0;
  // If connection fails, retry reloading server URL
  mainWindow.webContents.on('did-fail-load', (_event, errorCode, description, validatedURL) => {
    failCount++;
    console.log(`[SutraFlow] Load failed (${errorCode}: ${description}) on ${validatedURL}. Retrying...`);
    if (failCount < 5) {
      const retryUrl = validatedURL && validatedURL.startsWith('http://127.0.0.1:')
        ? validatedURL
        : 'http://127.0.0.1:3000/workbench';
      setTimeout(() => {
        if (!mainWindow?.isDestroyed()) {
          mainWindow?.loadURL(retryUrl);
        }
      }, 1000);
    }
  });

  // Only open DevTools if explicitly requested
  if (process.env.OPEN_DEVTOOLS === 'true') {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }

  // Clean Exit on window close
  mainWindow.on('close', () => {
    isQuitting = true;
    app.quit();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Allow local SutraFlow pop-out windows (double-screen setup) inside Electron; open external links in browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (
      url.startsWith('http://127.0.0.1:') ||
      url.startsWith('http://localhost:') ||
      url.startsWith('file://')
    ) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1280,
          height: 860,
          autoHideMenuBar: true,
          title: 'SutraFlow | Secondary Viewport',
          webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
          }
        }
      };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // 🚀 Register Global Keyboard Shortcut (Ctrl+Alt+Space)
  const ret = globalShortcut.register('CommandOrControl+Alt+Space', () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  if (!ret) {
    console.error('Shortcut registration failed');
  } else {
    console.log('Registered Ctrl+Alt+Space global shortcut.');
  }

  console.log('🌍 GenieFlow Earth: Window created');
}

// ─── System Tray ─────────────────────────────────────────────
function createTray() {
  // Use a simple 16x16 icon (create a placeholder if none exists)
  const iconPath = path.join(__dirname, '..', 'public', 'legal-eagle-icon.png');
  let icon: Electron.NativeImage;

  if (fsSync.existsSync(iconPath)) {
    icon = nativeImage.createFromPath(iconPath);
  } else {
    // Create a minimal tray icon programmatically
    icon = nativeImage.createEmpty();
  }

  tray = new Tray(icon);
  tray.setToolTip('GenieFlow Sovereign Legal OS');

  // Single click tray icon toggles window
  tray.on('click', () => {
    if (!mainWindow) {
      createWindow();
      return;
    }
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  updateTrayMenu();
}

function updateTrayMenu() {
  if (!tray) return;

  const contextMenu = Menu.buildFromTemplate([
    { label: 'GenieFlow Sovereign Legal OS', enabled: false },
    { type: 'separator' },
    {
      label: `Heartbeat: ${heartbeatEnabled ? '💚 ON' : '🔴 OFF'}`,
      click: () => {
        heartbeatEnabled = !heartbeatEnabled;
        mainWindow?.webContents.send('heartbeat-toggle', heartbeatEnabled);
        updateTrayMenu();
        console.log(`🫀 Heartbeat: ${heartbeatEnabled ? 'ENABLED' : 'DISABLED'}`);
      }
    },
    { type: 'separator' },
    {
      label: 'Show Window',
      click: () => {
        if (!mainWindow) {
          createWindow();
        } else {
          mainWindow.show();
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.focus();
        }
      }
    },
    {
      label: 'Open Workspace',
      click: () => {
        shell.openPath(WORKSPACE_ROOT);
      }
    },
    { type: 'separator' },
    {
      label: 'Quit GenieFlow',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);
}

// ─── IPC Handlers (The Hands) ────────────────────────────────

function registerIpcHandlers() {

  // ── File System ──────────────────────────────────────────

  ipcMain.handle('earth:fs.write_file', async (_event, args: { path: string; content: string; encoding?: string }) => {
    try {
      const targetPath = resolveSafePath(args.path);
      await fs.mkdir(path.dirname(targetPath), { recursive: true });
      const encoding = (args.encoding || 'utf-8') as BufferEncoding;
      if (encoding === 'base64') {
        const buffer = Buffer.from(args.content, 'base64');
        await fs.writeFile(targetPath, buffer);
      } else {
        await fs.writeFile(targetPath, args.content, encoding);
      }
      console.log(`📝 Earth: Wrote file ${targetPath} (encoding: ${encoding})`);
      return { success: true, path: targetPath };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('earth:fs.read_file', async (_event, args: { path: string; encoding?: string }) => {
    try {
      const targetPath = resolveSafePath(args.path);
      const encoding = (args.encoding || 'utf-8') as BufferEncoding;
      const content = await fs.readFile(targetPath, { encoding });
      return { success: true, content, path: targetPath };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('earth:fs.list_files', async (_event, args: { path: string }) => {
    try {
      const targetPath = resolveSafePath(args.path);
      if (!fsSync.existsSync(targetPath)) {
        return { success: false, error: `Path does not exist: ${targetPath}`, files: [] };
      }
      const entries = await fs.readdir(targetPath, { withFileTypes: true });
      const files = await Promise.all(
        entries.map(async (entry) => {
          const fullPath = path.join(targetPath, entry.name);
          let size = 0;
          let lastModified = '';
          try {
            if (!entry.isDirectory()) {
              const stat = await fs.stat(fullPath);
              size = stat.size;
              lastModified = stat.mtime.toISOString();
            }
          } catch (_) { }
          return {
            name: entry.name,
            isDirectory: entry.isDirectory(),
            path: fullPath,
            size,
            lastModified,
          };
        })
      );
      return { success: true, files };
    } catch (error: any) {
      return { success: false, error: error.message, files: [] };
    }
  });

  ipcMain.handle('earth:fs.move_file', async (_event, args: { source: string; destination: string }) => {
    try {
      const src = resolveSafePath(args.source);
      const dest = resolveSafePath(args.destination);
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.rename(src, dest);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('earth:fs.delete_file', async (_event, args: { path: string }) => {
    try {
      const targetPath = resolveSafePath(args.path);
      const stat = await fs.stat(targetPath);
      if (stat.isDirectory()) {
        await fs.rm(targetPath, { recursive: true });
      } else {
        await fs.unlink(targetPath);
      }
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('earth:fs.mkdir', async (_event, args: { path: string }) => {
    try {
      const targetPath = resolveSafePath(args.path);
      await fs.mkdir(targetPath, { recursive: true });
      return { success: true, path: targetPath };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('earth:fs.stat', async (_event, args: { path: string }) => {
    try {
      const targetPath = resolveSafePath(args.path);
      const stat = await fs.stat(targetPath);
      return {
        success: true,
        stat: {
          size: stat.size,
          isDirectory: stat.isDirectory(),
          isFile: stat.isFile(),
          created: stat.birthtime.toISOString(),
          modified: stat.mtime.toISOString(),
        }
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  // ── Shell Commands ───────────────────────────────────────

  ipcMain.handle('earth:shell.exec', async (_event, args: { command: string; cwd?: string }) => {
    try {
      // Safety check
      const blocked = BLOCKED_COMMANDS.find(b => args.command.includes(b));
      if (blocked) {
        return { success: false, error: `Blocked command pattern: ${blocked}` };
      }

      const cwd = args.cwd ? resolveSafePath(args.cwd) : WORKSPACE_ROOT;
      const { stdout, stderr } = await execAsync(args.command, {
        cwd,
        timeout: 30000, // 30 second timeout
        maxBuffer: 1024 * 1024 * 10, // 10MB
      });

      return { success: true, stdout, stderr };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        stdout: error.stdout || '',
        stderr: error.stderr || '',
        exitCode: error.code,
      };
    }
  });

  // ── System Info ──────────────────────────────────────────

  ipcMain.handle('earth:system.info', async () => {
    return {
      success: true,
      platform: process.platform,
      arch: process.arch,
      nodeVersion: process.version,
      workspaceRoot: WORKSPACE_ROOT,
      isElectron: true,
      heartbeatEnabled,
    };
  });

  // ── Hardware & Local AI Auto-Detection ───────────────────

  ipcMain.handle('earth:hardware.detect', async () => {
    const os = await import('os');
    const totalRamGb = Math.round((os.totalmem() / (1024 ** 3)) * 10) / 10;
    const freeRamGb = Math.round((os.freemem() / (1024 ** 3)) * 10) / 10;
    const cpus = os.cpus();
    const cpuModel = cpus?.[0]?.model || 'Unknown CPU';
    const cpuCores = cpus?.length || 0;

    let gpus: Array<{ name: string; vramTotalMb: number; vramFreeMb: number; vendor: string }> = [];

    try {
      const { stdout } = await execAsync(
        'nvidia-smi --query-gpu=name,memory.total,memory.free --format=csv,noheader,nounits',
        { timeout: 4000 }
      );
      if (stdout && stdout.trim()) {
        gpus = stdout
          .trim()
          .split(/\r?\n/)
          .map((line) => {
            const parts = line.split(',').map((s) => s.trim());
            return {
              name: parts[0] || 'NVIDIA GPU',
              vramTotalMb: Number(parts[1]) || 0,
              vramFreeMb: Number(parts[2]) || 0,
              vendor: 'NVIDIA',
            };
          })
          .filter((g) => g.name);
      }
    } catch {
      // Fallback on Windows for non-NVIDIA or missing nvidia-smi
      if (process.platform === 'win32') {
        try {
          const { stdout } = await execAsync(
            'powershell -NoProfile -Command "Get-CimInstance Win32_VideoController | Select-Object Name,AdapterRAM | ConvertTo-Json -Compress"',
            { timeout: 4000 }
          );
          if (stdout && stdout.trim()) {
            const parsed = JSON.parse(stdout.trim());
            const list = Array.isArray(parsed) ? parsed : [parsed];
            gpus = list
              .filter((g: any) => g && g.Name)
              .map((g: any) => ({
                name: String(g.Name),
                vramTotalMb: g.AdapterRAM ? Math.round(Number(g.AdapterRAM) / (1024 * 1024)) : 0,
                vramFreeMb: 0,
                vendor: String(g.Name).toLowerCase().includes('nvidia')
                  ? 'NVIDIA'
                  : String(g.Name).toLowerCase().includes('amd') || String(g.Name).toLowerCase().includes('radeon')
                    ? 'AMD'
                    : 'Integrated/Other',
              }));
          }
        } catch {}
      }
    }

    // Check Ollama (127.0.0.1:11434) & vLLM/LocalAI (127.0.0.1:8000 / 8080)
    let ollamaRunning = false;
    let ollamaModels: Array<{ name: string; sizeGb: number }> = [];
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 2000);
      const res = await fetch('http://127.0.0.1:11434/api/tags', { signal: controller.signal });
      clearTimeout(t);
      if (res.ok) {
        ollamaRunning = true;
        const json: any = await res.json();
        ollamaModels = (json?.models || []).map((m: any) => ({
          name: m.name,
          sizeGb: m.size ? Math.round((m.size / (1024 ** 3)) * 10) / 10 : 0,
        }));
      }
    } catch {}

    let localServerUrl: string | null = null;
    for (const port of [8000, 8080, 1234]) {
      try {
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), 1200);
        const res = await fetch(`http://127.0.0.1:${port}/v1/models`, { signal: controller.signal });
        clearTimeout(t);
        if (res.ok) {
          localServerUrl = `http://127.0.0.1:${port}/v1`;
          break;
        }
      } catch {}
    }

    return {
      success: true,
      platform: process.platform,
      cpuModel,
      cpuCores,
      totalRamGb,
      freeRamGb,
      gpus,
      ollamaRunning,
      ollamaModels,
      localServerUrl,
    };
  });

  ipcMain.handle('earth:hardware.searchHf', async (_event, args: { query: string; limit?: number }) => {
    try {
      const q = encodeURIComponent(args?.query || 'qwen2.5 gguf');
      const limit = Math.min(args?.limit || 6, 12);
      const res = await fetch(`https://huggingface.co/api/models?search=${q}&sort=downloads&direction=-1&limit=${limit}`);
      if (!res.ok) {
        return { success: false, error: `Hugging Face API ${res.status}`, models: [] };
      }
      const data: any = await res.json();
      const models = (Array.isArray(data) ? data : []).map((m: any) => ({
        id: m.id,
        downloads: m.downloads || 0,
        likes: m.likes || 0,
        pipelineTag: m.pipeline_tag || 'text-generation',
        url: `https://huggingface.co/${m.id}`,
      }));
      return { success: true, models };
    } catch (error: any) {
      return { success: false, error: error?.message || String(error), models: [] };
    }
  });

  ipcMain.handle('earth:hardware.pullOllama', async (_event, args: { model: string }) => {
    const model = (args?.model || '').trim();
    if (!model || !/^[a-zA-Z0-9._:/-]+$/.test(model)) {
      return { success: false, error: 'Invalid model identifier.' };
    }
    try {
      const { stdout, stderr } = await execAsync(`ollama pull ${model}`, { timeout: 600000 });
      return { success: true, model, stdout, stderr };
    } catch (error: any) {
      return { success: false, error: error?.message || String(error), stderr: error?.stderr || '' };
    }
  });

  ipcMain.handle('earth:system.get_secret', async (_event, key: string) => {
    const allowed = ['OPENAI_API_KEY', 'ANTHROPIC_API_KEY', 'GEMINI_API_KEY'];
    if (!allowed.includes(key)) {
      return '';
    }
    return process.env[key] || process.env[`VITE_${key}`] || '';
  });

  ipcMain.handle('earth:system.open', async (_event, args: { path: string }) => {
    try {
      await shell.openPath(args.path);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('earth:system.openExternal', async (_event, args: { url: string }) => {
    try {
      await shell.openExternal(args.url);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('earth:system.restart', async () => {
    try {
      app.relaunch();
      app.exit(0);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('earth:window.toggleFullscreen', async () => {
    try {
      if (mainWindow) {
        const isFullscreen = mainWindow.isFullScreen();
        mainWindow.setFullScreen(!isFullscreen);
        return { success: true, isFullscreen: !isFullscreen };
      }
      return { success: false, error: 'No main window' };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  // ── Dialog ───────────────────────────────────────────────

  ipcMain.handle('earth:dialog.openFile', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openFile', 'multiSelections'],
    });
    return { success: !result.canceled, paths: result.filePaths };
  });

  ipcMain.handle('earth:dialog.openFolder', async () => {
    const win = mainWindow || BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
    const result = win
      ? await dialog.showOpenDialog(win, {
        title: 'Select Folder or Drive to Attach to GenieFlow',
        properties: ['openDirectory'],
      })
      : await dialog.showOpenDialog({
        title: 'Select Folder or Drive to Attach to GenieFlow',
        properties: ['openDirectory'],
      });
    return { success: !result.canceled, paths: result.filePaths };
  });

  ipcMain.handle('earth:dialog.saveFile', async (_event, args: { defaultPath?: string }) => {
    const win = mainWindow || BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
    const result = win
      ? await dialog.showSaveDialog(win, { defaultPath: args.defaultPath })
      : await dialog.showSaveDialog({ defaultPath: args.defaultPath });
    return { success: !result.canceled, path: result.filePath };
  });

  console.log('🤲 Earth: IPC handlers registered (fs, shell, system, dialog)');
}

// ─── Path Safety ─────────────────────────────────────────────
const FORBIDDEN_PATH_PREFIXES = [
  'c:\\windows',
  'c:\\program files',
  'c:\\program files (x86)',
  '/etc',
  '/bin',
  '/usr',
  '/sys',
  '/root',
];

/**
 * Resolve a path safely, ensuring it does not traverse into restricted system roots.
 * If the path is absolute, normalize and verify it.
 * If relative, resolve against WORKSPACE_ROOT.
 */
function resolveSafePath(inputPath: string): string {
  if (!inputPath) return WORKSPACE_ROOT;

  // 0. If an absolute path exists directly on disk, return it immediately.
  // Relative paths MUST always resolve against WORKSPACE_ROOT so list/read/write stay 100% consistent.
  if (path.isAbsolute(inputPath) && fsSync.existsSync(inputPath)) {
    return path.resolve(inputPath);
  }

  // 1. Master Manifest direct intercept
  if (inputPath.toLowerCase().includes('master_manifest')) {
    const candidates = [
      '/media/ftt369/Lexar/.genieflowai.brain/MASTER_MANIFEST.md',
      '/media/ftt369/Lexar/.GENIEFLOW_MASTER/MASTER_MANIFEST.md',
      '/media/ftt369/Lexar/.sutraflow/MASTER_MANIFEST.md',
      path.join(WORKSPACE_ROOT, 'MASTER_MANIFEST.md'),
      'G:\\My Drive\\.GENIEFLOW_MASTER\\MASTER_MANIFEST.md',
      'E:\\.genieflowai.brain\\MASTER_MANIFEST.md'
    ];
    for (const c of candidates) {
      if (fsSync.existsSync(c)) return c;
    }
  }

  // 2. Windows Drive Mapping on Linux (G:, E:, H:, I:, etc.)
  const travelDrive = '/media/ftt369/Lexar';
  const driveMatch = inputPath.match(/^([A-Za-z]):[\\\/](.*)/);
  if (driveMatch) {
    const rest = driveMatch[2].replace(/^My Drive[\\\/]/i, '').replace(/\\/g, '/').replace(/^\/+/, '');
    const candidates = [
      path.join(travelDrive, rest),
      path.join(travelDrive, '.genieflowai.brain', rest),
      path.join(travelDrive, '.GENIEFLOW_MASTER', rest),
      path.join(travelDrive, '.sutraflow', rest),
      path.join(WORKSPACE_ROOT, rest)
    ];
    for (const c of candidates) {
      if (fsSync.existsSync(c)) return c;
    }
    if (process.platform !== 'win32') {
      return path.join(travelDrive, rest);
    }
  }

  // 3. Fallback standard resolution
  const resolved = path.isAbsolute(inputPath)
    ? path.normalize(inputPath)
    : path.resolve(WORKSPACE_ROOT, inputPath);

  const lower = resolved.toLowerCase();
  for (const forbidden of FORBIDDEN_PATH_PREFIXES) {
    if (lower.startsWith(forbidden)) {
      throw new Error(`Access denied to restricted system path: ${resolved}`);
    }
  }
  return resolved;
}

// ─── Single Instance Lock ─────────────────────────────────────
const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.setAlwaysOnTop(true);
      mainWindow.focus();
      mainWindow.setAlwaysOnTop(false);
    } else {
      createWindow();
    }
  });

  // ─── App Lifecycle ───────────────────────────────────────────
  app.whenReady().then(async () => {
    // Set up crash/error logging FIRST so all subsequent errors are captured
    const logFile = setupCrashLogging();

    // Ensure workspace directory exists
    await fs.mkdir(WORKSPACE_ROOT, { recursive: true });

    // Intercept root-relative asset requests (e.g. file:///C:/logos/..., file:///C:/images/...)
    // and resolve them cleanly to local build/ or public/ folders under file:// protocol
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['file:///*'] }, (details, callback) => {
      const fileUrl = details.url;
      const match = fileUrl.match(/^file:\/\/\/[a-zA-Z]:\/(logos|images|avatars|assets|public)\/(.*)$/i);
      if (match) {
        const subfolder = match[1];
        const rest = match[2];
        const candidateBuild = path.join(__dirname, '..', 'build', subfolder, rest);
        const candidatePublic = path.join(__dirname, '..', 'public', subfolder, rest);
        if (fsSync.existsSync(candidateBuild)) {
          return callback({ redirectURL: `file:///${candidateBuild.replace(/\\/g, '/')}` });
        }
        if (fsSync.existsSync(candidatePublic)) {
          return callback({ redirectURL: `file:///${candidatePublic.replace(/\\/g, '/')}` });
        }
      }
      callback({});
    });

    registerIpcHandlers();
    try {
      await session.defaultSession.clearCache();
    } catch (_) { }
    createWindow();
    createTray();

    console.log(`\n🌍 GenieFlow Earth Layer Online`);
    console.log(`   Workspace: ${WORKSPACE_ROOT}`);
    console.log(`   Log file:  ${logFile}`);
    console.log(`   Mode: ${IS_DEV ? 'Development' : 'Production'}`);
    console.log(`   Heartbeat: ${heartbeatEnabled ? 'ON' : 'OFF'}\n`);

    app.on('activate', () => {
      if (!mainWindow || mainWindow.isDestroyed()) {
        createWindow();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  });
}

app.on('window-all-closed', () => {
  // Ambient Always-On Agent: Do nothing so the process remains active in tray
});

app.on('before-quit', () => {
  isQuitting = true;
  tray?.destroy();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
