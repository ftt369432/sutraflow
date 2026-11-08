/**
 * 🌍 Sutra OS — Sovereign Desktop Main Process (Comparison Version)
 * 
 * This is the "Earth" layer. It gives the Cortex (brain) real hands:
 * - File system access (read, write, list, move, delete)
 * - Shell command execution (sandboxed)
 * - System tray with Heartbeat toggle
 * 
 * The React app (Cortex UI) runs in the renderer process unchanged.
 * SkillBridge detects Electron and uses IPC instead of WebSocket.
 */

import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, shell, dialog, globalShortcut } from 'electron';
import * as path from 'path';
import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import { exec, spawn } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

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
const VITE_DEV_URL = process.env.VITE_DEV_SERVER_URL || 'http://localhost:3000';
const WORKSPACE_ROOT = process.env.SUTRA_WORKSPACE || process.env.GENIEFLOW_WORKSPACE || path.join(app.getPath('home'), 'sutra-workspace');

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
    title: 'Sutra OS | The Sovereign Intelligence Thread',
    icon: path.join(__dirname, '..', 'public', 'legal-eagle-icon.ico'),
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
    backgroundColor: '#ffffff',
  });

  // Ensure window is shown and focused in foreground
  mainWindow.once('ready-to-show', () => {
    mainWindow?.setAlwaysOnTop(true);
    mainWindow?.show();
    mainWindow?.focus();
    mainWindow?.setAlwaysOnTop(false);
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
        { role: 'zoomOut', accelerator: 'CmdOrCtrl+-' },
        { type: 'separator' },
        { role: 'togglefullscreen', accelerator: 'F11' }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));

  const buildPath = path.join(__dirname, '..', 'build', 'index.html');
  const hasBuild = fsSync.existsSync(buildPath);

  // Auto-detect whether Vite is running on port 3000/5173 or fallback to production build
  async function resolveDevUrl(): Promise<string | null> {
    if (process.env.VITE_START_URL) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 600);
        const res = await fetch(process.env.VITE_START_URL, {
          method: 'HEAD',
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.ok || res.status < 400) return process.env.VITE_START_URL;
      } catch (_) {}
    }
    for (const host of ['127.0.0.1', 'localhost']) {
      for (const port of [3000, 5173]) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 600);
          const res = await fetch(`http://${host}:${port}/`, {
            method: 'HEAD',
            signal: controller.signal,
          });
          clearTimeout(timer);
          if (res.ok || res.status === 200 || res.status === 304) {
            return `http://${host}:${port}/ai-assistant`;
          }
        } catch (_) {}
      }
    }
    return null;
  }

  // Load the Vite dev server or the built files
  if (IS_DEV) {
    resolveDevUrl().then((url) => {
      if (url) {
        console.log(`[Sutra OS] Loading Sovereign OS via Dev Server: ${url}`);
        mainWindow?.loadURL(url);
      } else if (hasBuild) {
        console.log('[Sutra OS] No active Vite dev server detected. Loading local production build bundle...');
        mainWindow?.loadFile(buildPath);
      } else {
        console.log('[Sutra OS] No build bundle found; waiting for Vite on http://localhost:3000/ai-assistant...');
        mainWindow?.loadURL('http://localhost:3000/ai-assistant');
      }
    });

    let failCount = 0;
    // If initial connection fails, immediately fallback to built files or retry max 2 times
    mainWindow.webContents.on('did-fail-load', (_event, errorCode, description, validatedURL) => {
      if (!validatedURL.startsWith('file://')) {
        failCount++;
        console.log(`[Sutra OS] Load failed (${errorCode}: ${description}) on ${validatedURL}.`);
        if (hasBuild) {
          console.log('[Sutra OS] Instantly falling back to local production build bundle...');
          mainWindow?.loadFile(buildPath);
        } else if (failCount < 3) {
          setTimeout(() => {
            if (!mainWindow?.isDestroyed()) {
              mainWindow?.loadURL('http://localhost:3000/ai-assistant');
            }
          }, 1000);
        }
      }
    });

    // Only open DevTools if explicitly requested
    if (process.env.OPEN_DEVTOOLS === 'true') {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    }
  } else {
    mainWindow.loadFile(buildPath);
  }

  // Ambient Mode: Hide to tray on close unless quitting
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow?.hide();
      return false;
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Open external links in the default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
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

  console.log('🌍 Sutra OS Earth: Window created');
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
    { label: 'Sutra OS — Sovereign Intelligence Thread', enabled: false },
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
      label: 'Quit Sutra OS',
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
      const entries = await fs.readdir(targetPath, { withFileTypes: true });
      const files = entries.map(entry => ({
        name: entry.name,
        isDirectory: entry.isDirectory(),
        path: path.join(targetPath, entry.name),
      }));
      return { success: true, files };
    } catch (error: any) {
      return { success: false, error: error.message };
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
          title: 'Select Folder or Drive to Attach to Sutra',
          properties: ['openDirectory'],
        })
      : await dialog.showOpenDialog({
          title: 'Select Folder or Drive to Attach to Sutra',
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
  // Ensure Windows drive root has trailing slash (e.g. G: -> G:\)
  const normalizedInput = /^[a-zA-Z]:$/.test(inputPath) ? `${inputPath}\\` : inputPath;
  const resolved = path.isAbsolute(normalizedInput)
    ? path.normalize(normalizedInput)
    : path.resolve(WORKSPACE_ROOT, normalizedInput);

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
    
    registerIpcHandlers();
    createWindow();
    createTray();
    
    console.log(`\n🌍 Sutra OS Earth Layer Online`);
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
