#!/usr/bin/env node
/**
 * SutraFlow Local Antigravity (agy) ACP Bridge
 * --------------------------------------------
 * Runs locally on the user's machine (127.0.0.1:4789) so https://sutraflow.us
 * can drive the user's locally installed, unmodified Google Antigravity CLI
 * (`agy acp`) via the Agent Client Protocol (JSON-RPC 2.0 over stdio).
 *
 * Compliance:
 * - Never reads, extracts, or stores Google OAuth tokens or OS keyring data.
 * - Spawns the official, unmodified `agy acp` binary; `agy` owns auth & execution.
 * - Binds strictly to 127.0.0.1 (loopback only) with strict Origin validation.
 *
 * Usage:
 *   npm install ws
 *   node sutraflow-agy-bridge.mjs
 */

import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { WebSocketServer } from 'ws';

const HOST = '127.0.0.1';
const PORT = Number(process.env.SUTRAFLOW_BRIDGE_PORT || 4789);
const DEFAULT_AGY_BIN = process.platform === 'win32'
  ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'agy', 'bin', 'agy.exe')
  : path.join(os.homedir(), '.local', 'bin', 'agy');
const AGY_BIN = process.env.AGY_BIN || (fs.existsSync(DEFAULT_AGY_BIN) ? DEFAULT_AGY_BIN : (process.platform === 'win32' ? 'agy.exe' : 'agy'));

const ALLOWED_ORIGINS = new Set([
  'https://sutraflow.us',
  'https://www.sutraflow.us',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
  'http://127.0.0.1:3000',
]);

function isOriginAllowed(origin) {
  if (!origin) return true; // Local Electron / curl / non-browser clients
  return ALLOWED_ORIGINS.has(origin);
}

function checkAgyInstalled() {
  return new Promise((resolve) => {
    const cmd = process.platform === 'win32' ? 'where' : 'which';
    execFile(cmd, ['agy'], { timeout: 3000 }, (err, stdout) => {
      if (!err && stdout.trim()) {
        resolve({ installed: true, path: stdout.trim().split(/\r?\n/)[0] });
      } else if (fs.existsSync(DEFAULT_AGY_BIN)) {
        resolve({ installed: true, path: DEFAULT_AGY_BIN });
      } else {
        resolve({ installed: false, path: null });
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && isOriginAllowed(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/health' && req.method === 'GET') {
    const agy = await checkAgyInstalled();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        service: 'sutraflow-agy-bridge',
        protocol: 'acp-jsonrpc-2.0',
        agyInstalled: agy.installed,
        agyPath: agy.path,
      })
    );
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  const origin = req.headers.origin;
  if (!isOriginAllowed(origin)) {
    socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
    socket.destroy();
    return;
  }
  if (req.url !== '/acp') {
    socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit('connection', ws, req);
  });
});

const activeChildren = new Set();

wss.on('connection', (ws) => {
  const cwd = process.env.SUTRAFLOW_WORKDIR || process.cwd();
  const child = spawn(AGY_BIN, ['acp'], {
    cwd,
    stdio: ['pipe', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
  });
  activeChildren.add(child);
  child.once('close', () => activeChildren.delete(child));

  let stdoutBuffer = '';

  child.stdout.on('data', (chunk) => {
    stdoutBuffer += chunk.toString('utf8');
    let idx;
    while ((idx = stdoutBuffer.indexOf('\n')) !== -1) {
      const line = stdoutBuffer.slice(0, idx).trim();
      stdoutBuffer = stdoutBuffer.slice(idx + 1);
      if (line && ws.readyState === ws.OPEN) {
        ws.send(line);
      }
    }
  });

  child.stderr.on('data', (chunk) => {
    const text = chunk.toString('utf8').trim();
    if (text && ws.readyState === ws.OPEN) {
      ws.send(
        JSON.stringify({
          jsonrpc: '2.0',
          method: 'bridge/stderr',
          params: { message: text },
        })
      );
    }
  });

  child.on('error', (err) => {
    if (ws.readyState === ws.OPEN) {
      ws.send(
        JSON.stringify({
          jsonrpc: '2.0',
          method: 'bridge/error',
          params: {
            message: `Failed to start '${AGY_BIN} acp': ${err.message}. Ensure Google Antigravity CLI is installed and signed in.`,
          },
        })
      );
      ws.close(1011, 'agy spawn failed');
    }
  });

  child.on('exit', (code, signal) => {
    if (ws.readyState === ws.OPEN) {
      ws.send(
        JSON.stringify({
          jsonrpc: '2.0',
          method: 'bridge/exit',
          params: { code, signal },
        })
      );
      ws.close(1000, 'agy exited');
    }
  });

  ws.on('message', (data) => {
    const payload = typeof data === 'string' ? data : data.toString('utf8');
    if (child.stdin.writable) {
      child.stdin.write(payload.trim() + '\n');
    }
  });

  ws.on('close', () => {
    if (!child.killed) {
      child.kill();
    }
  });
});

server.listen(PORT, HOST, async () => {
  const agy = await checkAgyInstalled();
  console.log(`[SutraFlow Bridge] Listening on http://${HOST}:${PORT}`);
  console.log(`[SutraFlow Bridge] WebSocket ACP endpoint: ws://${HOST}:${PORT}/acp`);
  console.log(
    `[SutraFlow Bridge] Antigravity CLI (agy): ${agy.installed ? `FOUND (${agy.path})` : 'NOT FOUND — install from https://antigravity.google/docs/install/'}`
  );
});

function shutdownBridge() {
  for (const child of activeChildren) {
    if (!child.killed) child.kill();
  }
  wss.close();
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdownBridge);
process.on('SIGTERM', shutdownBridge);
