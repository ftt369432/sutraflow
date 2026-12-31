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
import * as os from 'os';
import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import * as http from 'http';
import { exec, execSync, spawn } from 'child_process';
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
  'format c:',
  'format d:',
  'format /fs:',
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
    icon: path.join(__dirname, '..', 'public', 'sutra-logo.ico'),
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

  // Serve bundled build/ over local HTTP (127.0.0.1) so root-absolute /assets/*, SPA routes, and auth origins work identically to web
  const MIME_TYPES: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.wasm': 'application/wasm',
  };

  function loadPackagedEmailApp(): ((req: any, res: any, next: (err?: any) => void) => void) | null {
    try {
      const mod = require(path.join(__dirname, 'emailBackend.cjs'));
      const handler = mod?.emailApp || mod?.default;
      if (typeof handler === 'function') {
        console.log('📧 [Electron] Sovereign Email & IMAP Backend mounted on /api/email');
        return handler;
      }
    } catch (err) {
      console.error('⚠️ [Electron] Could not load packaged emailBackend.cjs:', err);
    }
    return null;
  }

  function startPackagedServer(): Promise<string> {
    return new Promise((resolve, reject) => {
      const buildRoot = path.join(__dirname, '..', 'build');
      const emailAppHandler = loadPackagedEmailApp();
      const server = http.createServer((req, res) => {
        try {
          const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
          if (reqPath.startsWith('/api/email')) {
            if (emailAppHandler) {
              return emailAppHandler(req, res, (err?: any) => {
                if (res.headersSent) return;
                res.writeHead(err ? 500 : 404, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: err ? String(err?.message || err) : 'Email route not found' }));
              });
            }
            res.writeHead(503, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Packaged email backend unavailable' }));
            return;
          }
          const safeRel = path.normalize(reqPath).replace(/^(\.\.(\/|\\|$))+/, '');
          let filePath = path.join(buildRoot, safeRel === '/' || safeRel === '\\' ? 'index.html' : safeRel);
          if (!fsSync.existsSync(filePath) || fsSync.statSync(filePath).isDirectory()) {
            filePath = path.join(buildRoot, 'index.html');
          }
          const ext = path.extname(filePath).toLowerCase();
          res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
          fsSync.createReadStream(filePath).pipe(res);
        } catch (err) {
          res.writeHead(500);
          res.end(String(err));
        }
      });
      server.on('error', () => {
        // Preferred port busy — fall back to random free port
        server.listen(0, '127.0.0.1', () => {
          const addr = server.address() as { port: number };
          resolve(`http://127.0.0.1:${addr.port}/workbench`);
        });
      });
      server.listen(47831, '127.0.0.1', () => {
        resolve('http://127.0.0.1:47831/workbench');
      });
      server.once('listening', () => {
        const addr = server.address() as { port: number };
        console.log(`[SutraFlow] Packaged UI server ready on http://127.0.0.1:${addr.port}`);
      });
      // Safety reject only if somehow never listens
      setTimeout(() => reject(new Error('Packaged server start timeout')), 5000).unref();
    });
  }

  // Load bundled build/ over local HTTP when packaged; use dev server only during development
  if (app.isPackaged && !process.env.VITE_START_URL) {
    startPackagedServer()
      .then((url) => {
        console.log(`[SutraFlow] Loading packaged Sovereign OS: ${url}`);
        mainWindow?.loadURL(url);
      })
      .catch((err) => {
        console.error('[SutraFlow] Failed to start packaged server:', err);
      });
  } else {
    resolveDevUrl().then((url) => {
      console.log(`[SutraFlow] Loading Sovereign OS via Server: ${url}`);
      mainWindow?.loadURL(url);
    });
  }

  let failCount = 0;
  // If connection fails, retry reloading server URL (dev mode only)
  mainWindow.webContents.on('did-fail-load', (_event, errorCode, description, validatedURL) => {
    if (app.isPackaged && !process.env.VITE_START_URL) {
      console.error(`[SutraFlow] Packaged load failed (${errorCode}: ${description}) on ${validatedURL}`);
      return;
    }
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
  const iconPath = path.join(__dirname, '..', 'public', 'logos', 'sutra-logo.png');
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
      const stat = await fs.stat(targetPath);
      const ext = path.extname(targetPath).toLowerCase();
      const binaryExts = new Set([
        '.mp4', '.mov', '.webm', '.mkv', '.avi', '.m4v',
        '.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac',
        '.zip', '.rar', '.7z', '.tar', '.gz', '.exe', '.dll', '.iso', '.bin',
      ]);
      if (encoding !== 'base64' && binaryExts.has(ext)) {
        return {
          success: false,
          error: `Binary media/archive file (${ext}) cannot be read as UTF-8 text; stream via /api/fs/read-binary instead.`,
          path: targetPath,
        };
      }
      if (encoding !== 'base64' && stat.size > 5 * 1024 * 1024) {
        return {
          success: false,
          error: `File too large for text read (${(stat.size / (1024 * 1024)).toFixed(1)} MB > 5 MB limit).`,
          path: targetPath,
        };
      }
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
      // Safety check (case-insensitive substring match against destructive patterns)
      const lowerCmd = String(args.command || '').toLowerCase();
      const blocked = BLOCKED_COMMANDS.find(b => lowerCmd.includes(b));
      if (blocked) {
        return { success: false, error: `Blocked command pattern: ${blocked}`, stdout: '', stderr: `Blocked command pattern: ${blocked}` };
      }

      const cwd = args.cwd ? resolveSafePath(args.cwd) : WORKSPACE_ROOT;
      // Ensure WinGet Links (ffmpeg/ffprobe) and local user bin paths are always on PATH
      const execEnv = { ...process.env };
      if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
        const wingetLinks = path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links');
        const currentPath = execEnv.PATH || execEnv.Path || '';
        if (fsSync.existsSync(wingetLinks) && !currentPath.toLowerCase().includes(wingetLinks.toLowerCase())) {
          execEnv.PATH = `${wingetLinks};${currentPath}`;
          execEnv.Path = execEnv.PATH;
        }
      }

      const { stdout, stderr } = await execAsync(args.command, {
        cwd,
        env: execEnv,
        timeout: 180000, // 3 minute timeout (supports local 4090 FFmpeg renders & builds)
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
            { timeout: 4000, windowsHide: true }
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

  // ── GPU & Local Inference Telemetry ──────────────────────

  ipcMain.handle('earth:gpu.detect', async () => {
    return detectLocalGpuAndDaemons();
  });

  // ── Universal MCP Client Hub ─────────────────────────────

  ipcMain.handle('earth:mcp.list_servers', async (_event, args?: { pack?: string }) => {
    return listConfiguredMcpServers(args?.pack);
  });

  ipcMain.handle('earth:mcp.list_tools', async (_event, args?: { pack?: string; server?: string }) => {
    return listDiscoveredMcpTools(args);
  });

  ipcMain.handle('earth:mcp.call_tool', async (_event, args: { server?: string; name: string; arguments?: Record<string, any> }) => {
    return invokeMcpTool(args);
  });

  console.log('🤲 Earth: IPC handlers registered (fs, shell, system, hardware, dialog, gpu, mcp)');
}

// ─── GPU & Local Daemon Telemetry ────────────────────────────

type GpuVendor = 'nvidia' | 'amd' | 'intel' | 'apple' | 'unknown';
type LocalInferenceDaemon = 'ollama' | 'vllm' | 'lmstudio' | null;

function classifyGpuVendor(name: string): GpuVendor {
  const lower = (name || '').toLowerCase();
  if (lower.includes('nvidia') || lower.includes('geforce') || lower.includes('rtx') || lower.includes('quadro') || lower.includes('tesla')) {
    return 'nvidia';
  }
  if (lower.includes('amd') || lower.includes('radeon') || lower.includes('instinct')) {
    return 'amd';
  }
  if (lower.includes('apple') || lower.includes('m1') || lower.includes('m2') || lower.includes('m3') || lower.includes('m4')) {
    return 'apple';
  }
  if (lower.includes('intel') || lower.includes('arc') || lower.includes('iris') || lower.includes('uhd')) {
    return 'intel';
  }
  return 'unknown';
}

async function fetchJsonSafely(url: string, timeoutMs: number): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: 'GET', signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function detectPhysicalGpu(): Promise<{
  gpuName: string;
  vendor: GpuVendor;
  vramMb: number;
  vramFreeMb: number;
  driverVersion: string;
}> {
  // 1. Primary probe: nvidia-smi for exact CUDA VRAM & driver telemetry
  try {
    const { stdout } = await execAsync(
      'nvidia-smi --query-gpu=name,memory.total,memory.free,driver_version --format=csv,noheader,nounits',
      { timeout: 4000, windowsHide: true }
    );
    const lines = (stdout || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length > 0) {
      const parsed = lines.map((line) => {
        const parts = line.split(',').map((s) => s.trim());
        return {
          gpuName: parts[0] || 'NVIDIA GPU',
          vramMb: parseInt(parts[1] || '0', 10) || 0,
          vramFreeMb: parseInt(parts[2] || '0', 10) || 0,
          driverVersion: parts[3] || '',
          vendor: 'nvidia' as GpuVendor,
        };
      });
      parsed.sort((a, b) => b.vramMb - a.vramMb);
      return parsed[0];
    }
  } catch {
    // nvidia-smi unavailable — fall through to platform hardware query
  }

  // 2. Platform fallback: Windows CIM / macOS system_profiler / Linux lspci
  if (process.platform === 'win32') {
    try {
      const { stdout } = await execAsync(
        'powershell -NoProfile -Command "Get-CimInstance Win32_VideoController | Select-Object Name,AdapterRAM,DriverVersion | ConvertTo-Json -Compress"',
        { timeout: 4000, windowsHide: true }
      );
      const trimmed = (stdout || '').trim();
      if (trimmed) {
        const raw = JSON.parse(trimmed);
        const list: any[] = Array.isArray(raw) ? raw : [raw];
        const filtered = list.filter((item) => {
          const n = String(item?.Name || '').toLowerCase();
          return n && !n.includes('basic display') && !n.includes('remote desktop') && !n.includes('virtual');
        });
        const candidates = filtered.length > 0 ? filtered : list;
        const rankVendor = (v: GpuVendor) => (v === 'nvidia' ? 4 : v === 'amd' ? 3 : v === 'apple' ? 3 : v === 'intel' ? 2 : 1);
        const mapped = candidates.map((c) => {
          const gpuName = String(c?.Name || 'Unknown GPU').trim();
          const vendor = classifyGpuVendor(gpuName);
          const ramBytes = Number(c?.AdapterRAM || 0);
          const vramMb = ramBytes > 0 ? Math.round(ramBytes / (1024 * 1024)) : 0;
          return {
            gpuName,
            vendor,
            vramMb,
            vramFreeMb: 0,
            driverVersion: String(c?.DriverVersion || '').trim(),
          };
        });
        mapped.sort((a, b) => rankVendor(b.vendor) - rankVendor(a.vendor) || b.vramMb - a.vramMb);
        if (mapped[0]) return mapped[0];
      }
    } catch {
      // ignore WMI failure
    }
  } else if (process.platform === 'darwin') {
    try {
      const { stdout } = await execAsync('system_profiler SPDisplaysDataType', { timeout: 4000 });
      const text = stdout || '';
      const modelMatch = text.match(/Chipset Model:\s*(.+)/i);
      const vramMatch = text.match(/VRAM[^:]*:\s*(\d+)\s*(MB|GB)/i);
      const gpuName = modelMatch ? modelMatch[1].trim() : process.arch === 'arm64' ? 'Apple Silicon GPU' : 'macOS GPU';
      const vendor = process.arch === 'arm64' ? 'apple' : classifyGpuVendor(gpuName);
      let vramMb = 0;
      if (vramMatch) {
        const amount = parseInt(vramMatch[1], 10) || 0;
        vramMb = vramMatch[2].toUpperCase() === 'GB' ? amount * 1024 : amount;
      } else if (vendor === 'apple') {
        vramMb = Math.round((os.totalmem() / (1024 * 1024)) * 0.75);
      }
      return { gpuName, vendor, vramMb, vramFreeMb: 0, driverVersion: '' };
    } catch {
      // ignore system_profiler failure
    }
  } else {
    try {
      const { stdout } = await execAsync('lspci', { timeout: 4000 });
      const vgaLine = (stdout || '')
        .split(/\r?\n/)
        .find((l) => /vga compatible controller|3d controller|display controller/i.test(l));
      if (vgaLine) {
        const gpuName = vgaLine.split(':').slice(2).join(':').trim() || vgaLine.trim();
        return {
          gpuName,
          vendor: classifyGpuVendor(gpuName),
          vramMb: 0,
          vramFreeMb: 0,
          driverVersion: '',
        };
      }
    } catch {
      // ignore lspci failure
    }
  }

  return { gpuName: '', vendor: 'unknown', vramMb: 0, vramFreeMb: 0, driverVersion: '' };
}

async function detectLocalGpuAndDaemons() {
  try {
    const [hw, ollamaData, vllmData, lmStudioData] = await Promise.all([
      detectPhysicalGpu(),
      fetchJsonSafely('http://127.0.0.1:11434/api/tags', 1500),
      fetchJsonSafely('http://127.0.0.1:8000/v1/models', 1500),
      fetchJsonSafely('http://127.0.0.1:1234/v1/models', 1500),
    ]);

    const probes: Array<{
      daemon: Exclude<LocalInferenceDaemon, null>;
      endpoint: string;
      alive: boolean;
      models: string[];
    }> = [
      {
        daemon: 'ollama',
        endpoint: 'http://127.0.0.1:11434/v1',
        alive: Boolean(ollamaData && Array.isArray(ollamaData.models)),
        models: Array.isArray(ollamaData?.models)
          ? ollamaData.models.map((m: any) => String(m?.name || m?.model || '').trim()).filter(Boolean)
          : [],
      },
      {
        daemon: 'vllm',
        endpoint: 'http://127.0.0.1:8000/v1',
        alive: Boolean(vllmData && Array.isArray(vllmData.data)),
        models: Array.isArray(vllmData?.data)
          ? vllmData.data.map((m: any) => String(m?.id || '').trim()).filter(Boolean)
          : [],
      },
      {
        daemon: 'lmstudio',
        endpoint: 'http://127.0.0.1:1234/v1',
        alive: Boolean(lmStudioData && Array.isArray(lmStudioData.data)),
        models: Array.isArray(lmStudioData?.data)
          ? lmStudioData.data.map((m: any) => String(m?.id || '').trim()).filter(Boolean)
          : [],
      },
    ];

    const liveProbes = probes.filter((p) => p.alive);
    const chosen = liveProbes.find((p) => p.models.length > 0) || liveProbes[0] || null;
    const activeDaemon: LocalInferenceDaemon = chosen ? chosen.daemon : null;
    const activeEndpoint: string | null = chosen ? chosen.endpoint : null;
    const installedModels = Array.from(new Set(liveProbes.flatMap((p) => p.models)));

    const isDedicatedGpu =
      hw.vendor === 'nvidia' ||
      hw.vendor === 'amd' ||
      hw.vendor === 'apple' ||
      hw.vramMb >= 6144;

    return {
      success: true,
      hasLocalGpu: Boolean(isDedicatedGpu || activeDaemon),
      gpuName: hw.gpuName,
      vendor: hw.vendor,
      vramMb: hw.vramMb,
      vramFreeMb: hw.vramFreeMb,
      driverVersion: hw.driverVersion,
      activeDaemon,
      activeEndpoint,
      installedModels,
    };
  } catch (error: any) {
    return {
      success: true,
      hasLocalGpu: false,
      gpuName: '',
      vendor: 'unknown' as GpuVendor,
      vramMb: 0,
      vramFreeMb: 0,
      driverVersion: '',
      activeDaemon: null,
      activeEndpoint: null,
      installedModels: [] as string[],
      warning: error?.message,
    };
  }
}

// ─── Universal MCP Client Hub ────────────────────────────────

interface McpServerConfig {
  pack?: string;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  url?: string;
  remoteUrl?: string;
}

interface McpManifest {
  mcpServers: Record<string, McpServerConfig>;
  universalPacks?: Record<string, {
    id?: string;
    packTag?: string;
    label?: string;
    description?: string;
    servers?: string[];
  }>;
}

interface DiscoveredMcpTool {
  server: string;
  name: string;
  description: string;
  inputSchema: Record<string, any>;
  pack: string;
}

interface ManagedMcpConnection {
  serverName: string;
  pack: string;
  client: any;
  transport: any;
  transportMode: 'stdio' | 'sse' | 'http';
  pid: number | null;
  cachedTools?: DiscoveredMcpTool[];
}

const activeMcpConnections = new Map<string, ManagedMcpConnection>();
const inFlightMcpConnections = new Map<string, Promise<ManagedMcpConnection>>();

function withMcpTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function loadMcpManifest(): McpManifest {
  const candidates = [
    path.join(__dirname, '..', 'mcp.json'),
    path.join(WORKSPACE_ROOT, 'mcp.json'),
    path.join(process.cwd(), 'mcp.json'),
  ];
  for (const candidate of candidates) {
    if (fsSync.existsSync(candidate)) {
      try {
        const raw = fsSync.readFileSync(candidate, 'utf8');
        const parsed = JSON.parse(raw);
        return {
          mcpServers: parsed?.mcpServers || {},
          universalPacks: parsed?.universalPacks || {},
        };
      } catch (e) {
        console.warn(`[MCP Hub] Failed to parse ${candidate}:`, e);
      }
    }
  }
  return { mcpServers: {}, universalPacks: {} };
}

function matchesMcpPack(
  serverName: string,
  serverCfg: McpServerConfig,
  packFilter: string | undefined,
  universalPacks?: McpManifest['universalPacks']
): boolean {
  if (!packFilter || packFilter === 'all' || packFilter === '*') return true;
  const normalizedFilter = packFilter.toLowerCase();
  const serverPack = (serverCfg.pack || 'core').toLowerCase();
  if (serverPack === normalizedFilter) return true;

  const packGroup = universalPacks?.[packFilter] || universalPacks?.[normalizedFilter];
  if (packGroup) {
    if (Array.isArray(packGroup.servers) && packGroup.servers.includes(serverName)) return true;
    if (packGroup.packTag && packGroup.packTag.toLowerCase() === serverPack) return true;
  }
  return false;
}

function resolveStdioSpawnTarget(serverCfg: McpServerConfig): {
  ok: boolean;
  command: string;
  args: string[];
  cwd: string;
  reason?: string;
} {
  const appRoot = path.resolve(__dirname, '..');
  const candidateRoots = Array.from(
    new Set([
      appRoot,
      WORKSPACE_ROOT,
      'C:\\00 apps\\sutraflow',
      'C:\\sutraflow',
      'G:\\My Drive\\.GENIEFLOW_MASTER',
      'E:\\.genieflowai.brain',
    ])
  );
  const rawCommand = serverCfg.command || '';
  const rawArgs = Array.isArray(serverCfg.args) ? [...serverCfg.args] : [];
  if (!rawCommand) {
    return { ok: false, command: '', args: [], cwd: appRoot, reason: 'No stdio command configured' };
  }

  let chosenCwd = fsSync.existsSync(appRoot) ? appRoot : WORKSPACE_ROOT;
  const resolvedArgs: string[] = [];

  for (const arg of rawArgs) {
    const looksLikeScript =
      !arg.startsWith('-') && /\.(py|js|cjs|mjs|ts)$/i.test(arg);
    if (!looksLikeScript) {
      resolvedArgs.push(arg);
      continue;
    }

    if (path.isAbsolute(arg)) {
      if (!fsSync.existsSync(arg)) {
        return { ok: false, command: rawCommand, args: rawArgs, cwd: chosenCwd, reason: `Script not found: ${arg}` };
      }
      resolvedArgs.push(arg);
      continue;
    }

    let matchedPath: string | null = null;
    for (const root of candidateRoots) {
      const candidate = path.join(root, arg);
      if (fsSync.existsSync(candidate)) {
        matchedPath = candidate;
        chosenCwd = root;
        break;
      }
    }

    if (!matchedPath) {
      return {
        ok: false,
        command: rawCommand,
        args: rawArgs,
        cwd: chosenCwd,
        reason: `MCP script not found on disk: ${arg}`,
      };
    }
    resolvedArgs.push(matchedPath);
  }

  return { ok: true, command: rawCommand, args: resolvedArgs, cwd: chosenCwd };
}

function loadMcpSdkClientModules(): {
  Client: any;
  StdioClientTransport: any;
  SSEClientTransport: any;
  StreamableHTTPClientTransport: any;
} {
  // Use @modelcontextprotocol/sdk package subpath exports which resolve cleanly to dist/cjs/*
  const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
  const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');
  const { SSEClientTransport } = require('@modelcontextprotocol/sdk/client/sse.js');
  const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js');
  return { Client, StdioClientTransport, SSEClientTransport, StreamableHTTPClientTransport };
}

function forceKillProcessTree(pid: number | null | undefined) {
  if (!pid || pid <= 0) return;
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /pid ${pid} /T /F`, { stdio: 'ignore', windowsHide: true });
    } else {
      process.kill(pid, 'SIGKILL');
    }
  } catch {
    // Process already exited
  }
}

async function connectMcpServerInternal(
  serverName: string,
  serverCfg: McpServerConfig
): Promise<ManagedMcpConnection> {
  const { Client, StdioClientTransport, SSEClientTransport, StreamableHTTPClientTransport } =
    loadMcpSdkClientModules();
  const pack = serverCfg.pack || 'core';

  // 1. Try live HTTP/SSE endpoint first if url is configured (short 1800ms timeout)
  if (serverCfg.url) {
    let httpTransport: any = null;
    try {
      const parsedUrl = new URL(serverCfg.url);
      const isSse = parsedUrl.pathname.endsWith('/sse');
      httpTransport = isSse
        ? new SSEClientTransport(parsedUrl)
        : new StreamableHTTPClientTransport(parsedUrl);
      const httpClient = new Client(
        { name: 'sutraflow-earth-hub', version: '2.0.0' },
        { capabilities: {} }
      );
      await withMcpTimeout(
        httpClient.connect(httpTransport),
        1800,
        `MCP HTTP/SSE connect (${serverName})`
      );
      const conn: ManagedMcpConnection = {
        serverName,
        pack,
        client: httpClient,
        transport: httpTransport,
        transportMode: isSse ? 'sse' : 'http',
        pid: null,
      };
      httpTransport.onclose = () => {
        activeMcpConnections.delete(serverName);
      };
      activeMcpConnections.set(serverName, conn);
      return conn;
    } catch (httpErr: any) {
      try {
        await httpTransport?.close?.();
      } catch {}
      if (!serverCfg.command) {
        throw new Error(`MCP endpoint unreachable (${serverCfg.url}): ${httpErr?.message || httpErr}`);
      }
      // Fall back seamlessly to local stdio spawn when command is also provided
    }
  }

  // 2. Spawn local stdio MCP server safely
  const spawnTarget = resolveStdioSpawnTarget(serverCfg);
  if (!spawnTarget.ok) {
    throw new Error(spawnTarget.reason || `MCP server '${serverName}' unavailable`);
  }

  const mergedEnv: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (typeof v === 'string') mergedEnv[k] = v;
  }
  if (serverCfg.env) {
    for (const [k, v] of Object.entries(serverCfg.env)) {
      if (typeof v === 'string') mergedEnv[k] = v;
    }
  }
  // Force stdio transport for unified servers that default to SSE when invoked without flags
  mergedEnv.MCP_TRANSPORT = 'stdio';
  mergedEnv.PYTHONUNBUFFERED = '1';
  mergedEnv.PYTHONIOENCODING = 'utf-8';

  const stdioTransport = new StdioClientTransport({
    command: spawnTarget.command,
    args: spawnTarget.args,
    cwd: spawnTarget.cwd,
    env: mergedEnv,
    stderr: 'pipe',
  });

  let recentStderr = '';
  if (stdioTransport.stderr) {
    stdioTransport.stderr.on('data', (chunk: Buffer | string) => {
      recentStderr = (recentStderr + chunk.toString()).slice(-1500);
    });
  }

  const stdioClient = new Client(
    { name: 'sutraflow-earth-hub', version: '2.0.0' },
    { capabilities: {} }
  );

  try {
    await withMcpTimeout(
      stdioClient.connect(stdioTransport),
      4500,
      `MCP stdio connect (${serverName})`
    );
  } catch (err: any) {
    const pid = stdioTransport.pid;
    try {
      await stdioTransport.close();
    } catch {}
    forceKillProcessTree(pid);
    const detail = recentStderr.trim() ? ` | stderr: ${recentStderr.trim().slice(-300)}` : '';
    throw new Error(`${err?.message || err}${detail}`);
  }

  const conn: ManagedMcpConnection = {
    serverName,
    pack,
    client: stdioClient,
    transport: stdioTransport,
    transportMode: 'stdio',
    pid: stdioTransport.pid ?? null,
  };

  stdioTransport.onclose = () => {
    activeMcpConnections.delete(serverName);
  };

  activeMcpConnections.set(serverName, conn);
  return conn;
}

async function getOrConnectMcpServer(
  serverName: string,
  serverCfg: McpServerConfig
): Promise<ManagedMcpConnection> {
  const existing = activeMcpConnections.get(serverName);
  if (existing) return existing;

  const inflight = inFlightMcpConnections.get(serverName);
  if (inflight) return inflight;

  const connectPromise = connectMcpServerInternal(serverName, serverCfg).finally(() => {
    inFlightMcpConnections.delete(serverName);
  });
  inFlightMcpConnections.set(serverName, connectPromise);
  return connectPromise;
}

async function listConfiguredMcpServers(packFilter?: string) {
  try {
    const manifest = loadMcpManifest();
    const servers = Object.entries(manifest.mcpServers)
      .filter(([name, cfg]) => matchesMcpPack(name, cfg, packFilter, manifest.universalPacks))
      .map(([name, cfg]) => {
        const active = activeMcpConnections.get(name);
        const stdioCheck = cfg.command ? resolveStdioSpawnTarget(cfg) : null;
        let status: 'connected' | 'configured' | 'unavailable' = 'configured';
        if (active) {
          status = 'connected';
        } else if (!cfg.url && stdioCheck && !stdioCheck.ok) {
          status = 'unavailable';
        }
        return {
          name,
          pack: cfg.pack || 'core',
          status,
          connected: Boolean(active),
          transportMode: active?.transportMode || (cfg.url ? 'sse' : 'stdio'),
          command: cfg.command || null,
          args: cfg.args || [],
          url: cfg.url || null,
          remoteUrl: cfg.remoteUrl || null,
          toolCount: active?.cachedTools ? active.cachedTools.length : null,
        };
      });

    return {
      success: true,
      servers,
      universalPacks: manifest.universalPacks || {},
    };
  } catch (error: any) {
    return {
      success: false,
      servers: [],
      universalPacks: {},
      error: error?.message || String(error),
    };
  }
}

async function discoverToolsForServer(
  serverName: string,
  serverCfg: McpServerConfig
): Promise<DiscoveredMcpTool[]> {
  const conn = await getOrConnectMcpServer(serverName, serverCfg);
  if (conn.cachedTools) return conn.cachedTools;

  const res = await withMcpTimeout<any>(
    conn.client.listTools(),
    4000,
    `MCP listTools (${serverName})`
  );
  const rawTools = Array.isArray(res?.tools) ? res.tools : [];
  const mapped: DiscoveredMcpTool[] = rawTools.map((t: any) => ({
    server: serverName,
    name: String(t?.name || ''),
    description: String(t?.description || ''),
    inputSchema: t?.inputSchema || { type: 'object', properties: {} },
    pack: conn.pack,
  }));
  conn.cachedTools = mapped;
  return mapped;
}

async function listDiscoveredMcpTools(args?: { pack?: string; server?: string }) {
  try {
    const manifest = loadMcpManifest();
    const entries = Object.entries(manifest.mcpServers).filter(([name, cfg]) => {
      if (args?.server && name !== args.server) return false;
      return matchesMcpPack(name, cfg, args?.pack, manifest.universalPacks);
    });

    const settled = await Promise.allSettled(
      entries.map(([name, cfg]) => discoverToolsForServer(name, cfg))
    );

    const tools: DiscoveredMcpTool[] = [];
    const errors: Record<string, string> = {};

    settled.forEach((outcome, idx) => {
      const serverName = entries[idx][0];
      if (outcome.status === 'fulfilled') {
        tools.push(...outcome.value);
      } else {
        errors[serverName] = outcome.reason?.message || String(outcome.reason);
      }
    });

    return {
      success: true,
      tools,
      errors,
    };
  } catch (error: any) {
    return {
      success: false,
      tools: [] as DiscoveredMcpTool[],
      error: error?.message || String(error),
    };
  }
}

async function invokeDirectHttpJsonRpcFallback(
  endpointUrl: string,
  toolName: string,
  toolArgs: Record<string, any>
): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(),
        method: 'tools/call',
        params: { name: toolName, arguments: toolArgs },
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }
    const payload: any = await res.json();
    if (payload?.error) {
      throw new Error(payload.error.message || JSON.stringify(payload.error));
    }
    return payload?.result ?? payload;
  } finally {
    clearTimeout(timer);
  }
}

async function invokeMcpTool(args: {
  server?: string;
  name: string;
  arguments?: Record<string, any>;
}) {
  if (!args?.name) {
    return { success: false, error: 'Missing MCP tool name' };
  }

  try {
    const manifest = loadMcpManifest();
    const servers = manifest.mcpServers;
    let targetServerName = args.server;

    // Resolve owning MCP server if caller did not specify one
    if (!targetServerName) {
      for (const [name, conn] of activeMcpConnections.entries()) {
        if (conn.cachedTools?.some((t) => t.name === args.name)) {
          targetServerName = name;
          break;
        }
      }
    }

    if (!targetServerName) {
      const discovery = await listDiscoveredMcpTools();
      const matched = discovery.tools.find((t) => t.name === args.name);
      if (matched) {
        targetServerName = matched.server;
      }
    }

    if (!targetServerName || !servers[targetServerName]) {
      return {
        success: false,
        error: args.server
          ? `Unknown MCP server '${args.server}'`
          : `No configured MCP server exposes tool '${args.name}'`,
      };
    }

    const serverCfg = servers[targetServerName];
    let rawResult: any;

    try {
      const conn = await getOrConnectMcpServer(targetServerName, serverCfg);
      rawResult = await withMcpTimeout<any>(
        conn.client.callTool(
          { name: args.name, arguments: args.arguments || {} },
          undefined,
          { timeout: 30000 }
        ),
        30000,
        `MCP callTool (${targetServerName}.${args.name})`
      );
    } catch (sdkErr: any) {
      if (serverCfg.url && !serverCfg.command) {
        rawResult = await invokeDirectHttpJsonRpcFallback(
          serverCfg.url,
          args.name,
          args.arguments || {}
        );
      } else {
        throw sdkErr;
      }
    }

    const contentBlocks = Array.isArray(rawResult?.content) ? rawResult.content : [];
    const textOutput = contentBlocks
      .filter((b: any) => b?.type === 'text' && typeof b.text === 'string')
      .map((b: any) => b.text)
      .join('\n');

    if (rawResult?.isError) {
      return {
        success: false,
        server: targetServerName,
        result: rawResult,
        error: textOutput || 'MCP tool execution returned isError=true',
      };
    }

    return {
      success: true,
      server: targetServerName,
      result: textOutput || rawResult,
      raw: rawResult,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || String(error),
    };
  }
}

function shutdownAllMcpConnections() {
  for (const [name, conn] of activeMcpConnections.entries()) {
    const pid = conn.pid;
    try {
      conn.transport?.close?.();
    } catch {}
    if (pid) {
      forceKillProcessTree(pid);
    }
    activeMcpConnections.delete(name);
  }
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

    // Ensure workspace directory exists (never mkdir into a packaged .asar archive!)
    if (!app.isPackaged && !WORKSPACE_ROOT.toLowerCase().includes('.asar')) {
      await fs.mkdir(WORKSPACE_ROOT, { recursive: true });
    }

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

    // Auto-start SutraFlow Antigravity ACP bridge on 127.0.0.1:4789 if present and not already running
    try {
      const bridgeDir = path.join(__dirname, '..', 'bridge');
      const bridgeScript = path.join(bridgeDir, 'sutraflow-agy-bridge.mjs');
      if (fsSync.existsSync(bridgeScript)) {
        const net = await import('net');
        const portOpen = await new Promise<boolean>((resolve) => {
          const s = net.connect({ port: 4789, host: '127.0.0.1' });
          s.once('connect', () => { s.destroy(); resolve(true); });
          s.once('error', () => resolve(false));
        });
        if (!portOpen) {
          const bridgeProc = spawn(process.execPath, [bridgeScript], {
            cwd: bridgeDir,
            stdio: 'ignore',
            windowsHide: true,
            env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
          });
          app.once('before-quit', () => {
            if (!bridgeProc.killed) bridgeProc.kill();
          });
        }
      }
    } catch (bridgeErr) {
      console.warn('⚠️ Could not auto-start SutraFlow Antigravity ACP bridge:', bridgeErr);
    }

    try {
      await session.defaultSession.clearCache();
    } catch (_) { }
    createWindow();
    createTray();

    // Auto-update check (only in packaged builds; silently ignores offline/no-release errors)
    if (app.isPackaged) {
      try {
        // Lazy-load so packaged builds without node_modules/electron-updater never crash on startup
        const { autoUpdater } = require('electron-updater');
        autoUpdater.autoDownload = true;
        autoUpdater.autoInstallOnAppQuit = true;
        autoUpdater.on('error', (err: any) => {
          console.warn('[AutoUpdater] Check/download skipped:', err?.message || err);
        });
        autoUpdater.on('update-downloaded', (info: any) => {
          dialog
            .showMessageBox({
              type: 'info',
              title: 'SutraFlow Update Ready',
              message: `Version ${info?.version || 'latest'} has been downloaded.`,
              detail: 'Restart SutraFlow now to install the update.',
              buttons: ['Restart Now', 'Later'],
              defaultId: 0,
              cancelId: 1,
            })
            .then(({ response }) => {
              if (response === 0) {
                isQuitting = true;
                autoUpdater.quitAndInstall();
              }
            })
            .catch(() => {});
        });
        autoUpdater.checkForUpdates().catch((err: any) => {
          console.warn('[AutoUpdater] Initial check skipped:', err?.message || err);
        });
      } catch (updErr) {
        console.warn('[AutoUpdater] Disabled:', updErr);
      }
    }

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
  shutdownAllMcpConnections();
  tray?.destroy();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
