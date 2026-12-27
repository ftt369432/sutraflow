const { spawn } = require('child_process');
const net = require('net');
const electron = require('electron');
const path = require('path');

const PORT = 3000;
const OLLAMA_PORT = 11434;
const AGY_BRIDGE_PORT = 4789;
process.env.VITE_DEV_SERVER_URL = `http://127.0.0.1:${PORT}`;
process.env.VITE_START_URL = `http://127.0.0.1:${PORT}/workbench`;

function isPortOpen(port) {
  return new Promise((resolve) => {
    const s = net.connect({ port, host: '127.0.0.1' });
    s.once('connect', () => { s.destroy(); resolve(true); });
    s.once('error', () => resolve(false));
  });
}

async function waitForPort(port, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isPortOpen(port)) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

(async () => {
  // Auto-start headless Ollama server on port 11434 if not already running
  if (!(await isPortOpen(OLLAMA_PORT))) {
    console.log(`🧠 Ollama not running on :${OLLAMA_PORT} — auto-starting ollama serve...`);
    try {
      const ollamaProc = spawn('ollama', ['serve'], {
        detached: true,
        stdio: 'ignore',
        shell: false,
        windowsHide: true,
      });
      ollamaProc.unref();
      const ready = await waitForPort(OLLAMA_PORT, 10000);
      if (ready) {
        console.log(`✅ Ollama server is live on 127.0.0.1:${OLLAMA_PORT}`);
      } else {
        console.warn(`⚠️ Ollama did not open :${OLLAMA_PORT} within 10s (continuing launch)...`);
      }
    } catch (e) {
      console.warn('⚠️ Could not auto-start Ollama:', e.message);
    }
  } else {
    console.log(`✅ Ollama already running on 127.0.0.1:${OLLAMA_PORT}`);
  }

  // Auto-start SutraFlow Antigravity ACP bridge on port 4789 if not already running
  let agyBridge = null;
  if (!(await isPortOpen(AGY_BRIDGE_PORT))) {
    const bridgeScript = path.join(__dirname, '..', 'bridge', 'sutraflow-agy-bridge.mjs');
    if (require('fs').existsSync(bridgeScript)) {
      console.log(`🌉 Starting SutraFlow Antigravity ACP bridge on :${AGY_BRIDGE_PORT}...`);
      agyBridge = spawn('node', [bridgeScript], {
        stdio: 'ignore',
        shell: false,
        windowsHide: true,
        cwd: path.join(__dirname, '..', 'bridge'),
      });
      await waitForPort(AGY_BRIDGE_PORT, 5000);
    }
  } else {
    console.log(`✅ SutraFlow Antigravity ACP bridge already running on 127.0.0.1:${AGY_BRIDGE_PORT}`);
  }

  // Kill any stale Electron instance FIRST so its child Vite process exits before we check :3000
  try {
    if (process.platform === 'win32') {
      require('child_process').execSync('taskkill /F /IM electron.exe /T 2>nul || exit 0', { shell: true, windowsHide: true, stdio: 'ignore' });
      await new Promise((r) => setTimeout(r, 600));
    }
  } catch (_) {}

  let vite = null;
  if (!(await isPortOpen(PORT))) {
    console.log(`⚡ Vite not running on :${PORT} — starting it with --use-system-ca...`);
    const viteEnv = {
      ...process.env,
      NODE_OPTIONS: [process.env.NODE_OPTIONS, '--use-system-ca'].filter(Boolean).join(' ').trim(),
    };
    vite = spawn('pnpm', ['exec', 'vite', '--port', String(PORT), '--strictPort'], {
      stdio: 'ignore',
      shell: true,
      windowsHide: true,
      env: viteEnv,
      cwd: path.join(__dirname, '..'),
    });
    if (!(await waitForPort(PORT))) {
      console.error('Vite dev server failed to start within 60s.');
      if (vite) vite.kill();
      process.exit(1);
    }
  }

  console.log(`🚀 Launching SutraFlow Electron Desktop (Connecting to http://127.0.0.1:${PORT})...`);

  const cleanEnv = { ...process.env };
  delete cleanEnv.ELECTRON_RUN_AS_NODE;
  delete cleanEnv.ELECTRON_NO_ASAR;

  const mainScript = path.join(__dirname, '..', 'dist-electron', 'main.js');
  const child = spawn(electron, [mainScript], {
    stdio: 'inherit',
    env: cleanEnv,
    shell: false,
  });

  child.on('error', (err) => {
    console.error('Failed to launch Electron:', err);
  });

  child.on('close', (code) => {
    if (agyBridge && !agyBridge.killed) agyBridge.kill();
    if (vite) vite.kill();
    process.exit(code || 0);
  });
})();
