/**
 * Sovereign API Middleware (Vite Dev Server / Electron Local Backend)
 * ============================================================================
 * 1. /api/gemini/*         — Server-side Gemini proxy (keeps API keys off URLs
 *                            and supports live SSE streaming passthrough).
 * 2. /api/custom-tools/*   — Hot-register, list, execute, and delete reusable
 *                            user/agent custom tools persisted in .agents/tools/
 * 3. /api/mcp/tools|call   — Bridge to the 29 Python MCP tools in
 *                            src/mcp_servers/sutra_mcp_unified.py.
 * 4. /api/fs/tree          — Fast 1-call workspace tree snapshot (collapses
 *                            6-7 list_dir exploration turns into 1 call).
 * ============================================================================
 */

import fs from 'fs';
import path from 'path';
import { spawn, execFile } from 'child_process';
import type { IncomingMessage, ServerResponse } from 'http';

export interface CustomToolManifest {
  name: string;
  description: string;
  parameters: Record<string, any>;
  runtime: 'python' | 'node' | 'powershell';
  scriptFile: string;
  createdAt: string;
  author?: string;
}

const VALID_TOOL_NAME = /^[a-z][a-z0-9_]{1,48}$/;
const IGNORED_TREE_DIRS = new Set([
  'node_modules', '.git', 'dist', 'dist-electron', 'build',
  '.pnpm-store', 'release', '__pycache__', '.venv', 'venv', '.netlify'
]);

function readJsonBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve) => {
    const preParsed = (req as any).body;
    if (preParsed && typeof preParsed === 'object') {
      resolve(preParsed);
      return;
    }
    if ((req as any).readableEnded) {
      resolve({});
      return;
    }
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({ _raw: raw });
      }
    });
    req.on('error', () => resolve({}));
  });
}

function sendJson(res: ServerResponse, statusCode: number, data: any): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

function resolveToolsDir(workspaceRoot: string): string {
  const dir = path.join(workspaceRoot, '.agents', 'tools');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function loadCustomToolManifests(workspaceRoot: string): CustomToolManifest[] {
  const dir = resolveToolsDir(workspaceRoot);
  const manifests: CustomToolManifest[] = [];
  let entries: string[] = [];
  try {
    entries = fs.readdirSync(dir);
  } catch {
    return [];
  }
  for (const file of entries) {
    if (!file.endsWith('.tool.json')) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
      if (parsed?.name && VALID_TOOL_NAME.test(parsed.name) && parsed?.scriptFile) {
        manifests.push(parsed);
      }
    } catch {
      // ignore malformed manifest
    }
  }
  return manifests.sort((a, b) => a.name.localeCompare(b.name));
}

function executeScriptWithJsonStdin(
  cmd: string,
  args: string[],
  cwd: string,
  payloadJson: string,
  timeoutMs = 30_000
): Promise<{ ok: boolean; stdout: string; stderr: string; exitCode: number | null; durationMs: number }> {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const child = spawn(cmd, args, {
      cwd,
      env: { ...process.env, SUTRA_TOOL_ARGS: payloadJson, PYTHONIOENCODING: 'utf-8' },
      windowsHide: true
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try { child.kill(); } catch {}
        resolve({
          ok: false,
          stdout: stdout.slice(0, 16_000),
          stderr: `Timed out after ${timeoutMs}ms\n${stderr}`.slice(0, 4000),
          exitCode: -1,
          durationMs: Date.now() - t0
        });
      }
    }, timeoutMs);

    child.stdout?.on('data', (d) => { stdout += d.toString(); });
    child.stderr?.on('data', (d) => { stderr += d.toString(); });
    child.on('error', (err) => {
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        resolve({ ok: false, stdout, stderr: err.message, exitCode: -1, durationMs: Date.now() - t0 });
      }
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        resolve({
          ok: code === 0,
          stdout: stdout.slice(0, 24_000),
          stderr: stderr.slice(0, 4000),
          exitCode: code,
          durationMs: Date.now() - t0
        });
      }
    });

    try {
      child.stdin?.write(payloadJson);
      child.stdin?.end();
    } catch {}
  });
}

function buildDirectoryTree(rootDir: string, maxDepth: number, maxEntries: number): string[] {
  const lines: string[] = [];
  let count = 0;

  const walk = (dir: string, depth: number, prefix: string) => {
    if (depth > maxDepth || count >= maxEntries) return;
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const entry of entries) {
      if (count >= maxEntries) return;
      if (entry.isDirectory() && IGNORED_TREE_DIRS.has(entry.name)) continue;
      count++;
      if (entry.isDirectory()) {
        lines.push(`${prefix}${entry.name}/`);
        walk(path.join(dir, entry.name), depth + 1, `${prefix}  `);
      } else {
        let kb = '';
        try {
          const st = fs.statSync(path.join(dir, entry.name));
          kb = st.size >= 1024 ? ` (${Math.round(st.size / 1024)} KB)` : ` (${st.size} B)`;
        } catch {}
        lines.push(`${prefix}${entry.name}${kb}`);
      }
    }
  };

  walk(rootDir, 1, '');
  return lines;
}

export function createSovereignApiMiddleware(env: Record<string, string>, workspaceRoot: string) {
  let cachedMcpTools: any[] | null = null;
  let cachedMcpToolsAt = 0;

  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const rawUrl = req.url || '';

    // =========================================================================
    // 1. /api/gemini/* — Server-side Gemini Proxy (SSE + Native generateContent)
    // =========================================================================
    if (rawUrl.startsWith('/api/gemini/')) {
      try {
        const subPath = rawUrl.slice('/api/gemini/'.length).split('?')[0];
        const headerKey = String(req.headers['x-gemini-api-key'] || '').trim();
        const envKey = (env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY || '').trim();
        const apiKey = (envKey && !envKey.includes('PLACEHOLDER') && envKey !== 'your_gemini_key_here')
          ? envKey
          : headerKey;

        if (!apiKey) {
          sendJson(res, 401, { error: 'Gemini API key not configured on server or client.' });
          return;
        }

        const body = await readJsonBody(req);
        const isOpenAICompat = subPath.startsWith('v1beta/openai/');
        const upstreamUrl = isOpenAICompat
          ? `https://generativelanguage.googleapis.com/${subPath}`
          : `https://generativelanguage.googleapis.com/${subPath}?key=${encodeURIComponent(apiKey)}`;

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (isOpenAICompat) {
          headers['Authorization'] = `Bearer ${apiKey}`;
        }

        const upstream = await fetch(upstreamUrl, {
          method: req.method || 'POST',
          headers,
          body: req.method === 'GET' ? undefined : JSON.stringify(body)
        });

        res.statusCode = upstream.status;
        const ctype = upstream.headers.get('content-type') || 'application/json';
        res.setHeader('Content-Type', ctype);

        // Stream SSE responses chunk-by-chunk with zero buffering
        if (ctype.includes('text/event-stream') && upstream.body) {
          res.setHeader('Cache-Control', 'no-cache');
          res.setHeader('Connection', 'keep-alive');
          if (typeof (res as any).flushHeaders === 'function') (res as any).flushHeaders();
          const reader = upstream.body.getReader();
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              res.write(Buffer.from(value));
            }
          } finally {
            res.end();
          }
          return;
        }

        const text = await upstream.text();
        res.end(text);
      } catch (err: any) {
        sendJson(res, 502, { error: `Gemini proxy error: ${err?.message || String(err)}` });
      }
      return;
    }

    // =========================================================================
    // 2a. /api/fs/serve & /api/fs/apps — Live Built-App Serving & Discovery
    // =========================================================================
    if (rawUrl.startsWith('/api/fs/serve')) {
      try {
        const parsed = new URL(rawUrl, 'http://localhost:3000');
        const reqPath = (parsed.searchParams.get('path') || '').trim();
        if (!reqPath) {
          sendJson(res, 400, { error: 'Missing path parameter' });
          return;
        }
        const resolved = path.isAbsolute(reqPath) ? reqPath : path.resolve(workspaceRoot, reqPath);
        if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
          sendJson(res, 404, { error: `File not found: ${resolved}` });
          return;
        }
        const ext = path.extname(resolved).toLowerCase();
        const mimeMap: Record<string, string> = {
          '.html': 'text/html; charset=utf-8',
          '.htm': 'text/html; charset=utf-8',
          '.css': 'text/css; charset=utf-8',
          '.js': 'application/javascript; charset=utf-8',
          '.mjs': 'application/javascript; charset=utf-8',
          '.json': 'application/json; charset=utf-8',
          '.svg': 'image/svg+xml',
          '.png': 'image/png',
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.webp': 'image/webp',
          '.md': 'text/markdown; charset=utf-8',
          '.txt': 'text/plain; charset=utf-8'
        };
        res.statusCode = 200;
        res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
        res.setHeader('Cache-Control', 'no-cache');
        fs.createReadStream(resolved).pipe(res);
      } catch (err: any) {
        sendJson(res, 500, { error: err?.message || String(err) });
      }
      return;
    }

    if (rawUrl.startsWith('/api/fs/apps')) {
      try {
        const apps: Array<{ name: string; title: string; path: string; url: string; modifiedAt: string }> = [];
        const scanDir = (dir: string, depth: number) => {
          if (depth > 3 || !fs.existsSync(dir)) return;
          let entries: fs.Dirent[] = [];
          try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
          for (const e of entries) {
            if (e.isDirectory()) {
              if (IGNORED_TREE_DIRS.has(e.name) || e.name === 'missions') continue;
              scanDir(path.join(dir, e.name), depth + 1);
            } else if (/\.html?$/i.test(e.name)) {
              const full = path.join(dir, e.name);
              let modifiedAt = '';
              try { modifiedAt = fs.statSync(full).mtime.toISOString(); } catch {}
              apps.push({
                name: e.name,
                title: e.name.replace(/\.html?$/i, '').replace(/[_-]+/g, ' '),
                path: full,
                url: `/api/fs/serve?path=${encodeURIComponent(full)}`,
                modifiedAt
              });
            }
          }
        };
        scanDir(path.join(workspaceRoot, 'AI_GENERATED_DOCS'), 1);
        scanDir(path.join(workspaceRoot, 'public', 'dashboards'), 1);
        const medLegalDir = path.join(workspaceRoot, 'public', 'med-legal');
        const medLegalIndex = path.join(medLegalDir, 'index.html');
        if (fs.existsSync(medLegalIndex)) {
          let modifiedAt = '';
          try { modifiedAt = fs.statSync(medLegalIndex).mtime.toISOString(); } catch {}
          apps.push({
            name: 'med-legal/index.html',
            title: 'Med-Legal Trial & WCAB Suite',
            path: medLegalIndex,
            url: '/med-legal/index.html',
            modifiedAt
          });
        }
        if (fs.existsSync(medLegalDir)) {
          try {
            for (const entry of fs.readdirSync(medLegalDir, { withFileTypes: true })) {
              if (!entry.isFile()) continue;
              if (!/\.html?$/i.test(entry.name)) continue;
              if (entry.name === 'index.html' || entry.name === 'index_template.html') continue;
              const full = path.join(medLegalDir, entry.name);
              let modifiedAt = '';
              try { modifiedAt = fs.statSync(full).mtime.toISOString(); } catch {}
              apps.push({
                name: `med-legal/${entry.name}`,
                title: entry.name.replace(/\.html?$/i, '').replace(/[_-]+/g, ' '),
                path: full,
                url: `/med-legal/${encodeURIComponent(entry.name)}`,
                modifiedAt
              });
            }
          } catch {}
        }
        apps.sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));
        sendJson(res, 200, { success: true, count: apps.length, apps: apps.slice(0, 40) });
      } catch (err: any) {
        sendJson(res, 500, { success: false, error: err?.message || String(err), apps: [] });
      }
      return;
    }

    // =========================================================================
    // 2. /api/fs/tree — Fast 1-Call Workspace Tree Snapshot
    // =========================================================================
    if (rawUrl.startsWith('/api/fs/tree')) {
      try {
        const parsed = new URL(rawUrl, 'http://localhost:3000');
        const requestedRoot = (parsed.searchParams.get('root') || 'AI_GENERATED_DOCS').trim();
        const maxDepth = Math.min(Math.max(parseInt(parsed.searchParams.get('depth') || '3', 10) || 3, 1), 6);
        const maxEntries = Math.min(Math.max(parseInt(parsed.searchParams.get('limit') || '200', 10) || 200, 20), 500);
        const resolvedRoot = path.isAbsolute(requestedRoot)
          ? requestedRoot
          : path.resolve(workspaceRoot, requestedRoot);

        if (!fs.existsSync(resolvedRoot) || !fs.statSync(resolvedRoot).isDirectory()) {
          sendJson(res, 200, { success: false, root: resolvedRoot, error: `Directory not found: ${resolvedRoot}`, lines: [] });
          return;
        }
        const lines = buildDirectoryTree(resolvedRoot, maxDepth, maxEntries);
        sendJson(res, 200, { success: true, root: resolvedRoot, count: lines.length, tree: lines.join('\n') });
      } catch (err: any) {
        sendJson(res, 500, { success: false, error: err?.message || String(err) });
      }
      return;
    }

    // =========================================================================
    // 3. /api/custom-tools/* — Dynamic Custom Tool Creator & Executor
    // =========================================================================
    if (rawUrl.startsWith('/api/custom-tools/list')) {
      const tools = loadCustomToolManifests(workspaceRoot);
      sendJson(res, 200, { success: true, count: tools.length, tools, dir: resolveToolsDir(workspaceRoot) });
      return;
    }

    if (rawUrl.startsWith('/api/custom-tools/save') && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
        const description = String(body.description || '').trim();
        const code = String(body.code || '');
        const runtime = (['python', 'node', 'powershell'].includes(body.runtime) ? body.runtime : 'python') as CustomToolManifest['runtime'];
        const parameters = (body.parameters && typeof body.parameters === 'object')
          ? body.parameters
          : { type: 'object', properties: {} };

        if (!VALID_TOOL_NAME.test(name)) {
          sendJson(res, 400, { success: false, error: 'Invalid tool name. Use lowercase letters, digits, underscores (2-49 chars, start with a letter).' });
          return;
        }
        if (!description || !code.trim()) {
          sendJson(res, 400, { success: false, error: 'Both description and code are required.' });
          return;
        }

        const dir = resolveToolsDir(workspaceRoot);
        const ext = runtime === 'node' ? 'mjs' : runtime === 'powershell' ? 'ps1' : 'py';
        const scriptFile = `${name}.${ext}`;
        const manifest: CustomToolManifest = {
          name,
          description,
          parameters,
          runtime,
          scriptFile,
          createdAt: new Date().toISOString(),
          author: String(body.author || 'Agent HQ')
        };

        fs.writeFileSync(path.join(dir, scriptFile), code, 'utf-8');
        fs.writeFileSync(path.join(dir, `${name}.tool.json`), JSON.stringify(manifest, null, 2), 'utf-8');

        sendJson(res, 200, {
          success: true,
          manifest,
          manifestPath: path.join(dir, `${name}.tool.json`),
          scriptPath: path.join(dir, scriptFile)
        });
      } catch (err: any) {
        sendJson(res, 500, { success: false, error: err?.message || String(err) });
      }
      return;
    }

    if (rawUrl.startsWith('/api/custom-tools/run') && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        if (!VALID_TOOL_NAME.test(name)) {
          sendJson(res, 400, { success: false, error: `Invalid tool name: ${name}` });
          return;
        }
        const dir = resolveToolsDir(workspaceRoot);
        const manifestPath = path.join(dir, `${name}.tool.json`);
        if (!fs.existsSync(manifestPath)) {
          sendJson(res, 404, { success: false, error: `Custom tool '${name}' not found.` });
          return;
        }
        const manifest: CustomToolManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
        const scriptPath = path.join(dir, path.basename(manifest.scriptFile));
        if (!fs.existsSync(scriptPath)) {
          sendJson(res, 404, { success: false, error: `Script missing for custom tool '${name}'.` });
          return;
        }

        const argsJson = JSON.stringify(body.args || {});
        const timeoutMs = Math.min(Math.max(Number(body.timeoutMs) || 30_000, 2000), 120_000);

        let cmd = 'python';
        let cmdArgs = [scriptPath];
        if (manifest.runtime === 'node') {
          cmd = 'node';
          cmdArgs = [scriptPath];
        } else if (manifest.runtime === 'powershell') {
          cmd = 'powershell';
          cmdArgs = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath];
        }

        const result = await executeScriptWithJsonStdin(cmd, cmdArgs, workspaceRoot, argsJson, timeoutMs);
        sendJson(res, 200, {
          success: result.ok,
          tool: name,
          output: result.stdout.trim() || (result.ok ? '(completed with empty stdout)' : result.stderr.trim()),
          stderr: result.stderr.trim(),
          exitCode: result.exitCode,
          durationMs: result.durationMs
        });
      } catch (err: any) {
        sendJson(res, 500, { success: false, error: err?.message || String(err) });
      }
      return;
    }

    if (rawUrl.startsWith('/api/custom-tools/delete') && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        if (!VALID_TOOL_NAME.test(name)) {
          sendJson(res, 400, { success: false, error: `Invalid tool name: ${name}` });
          return;
        }
        const dir = resolveToolsDir(workspaceRoot);
        const manifestPath = path.join(dir, `${name}.tool.json`);
        if (fs.existsSync(manifestPath)) {
          try {
            const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
            const sp = path.join(dir, path.basename(manifest.scriptFile || ''));
            if (fs.existsSync(sp)) fs.unlinkSync(sp);
          } catch {}
          fs.unlinkSync(manifestPath);
        }
        sendJson(res, 200, { success: true, deleted: name });
      } catch (err: any) {
        sendJson(res, 500, { success: false, error: err?.message || String(err) });
      }
      return;
    }

    // =========================================================================
    // 4. /api/mcp/tools & /api/mcp/call — Bridge to sutra_mcp_unified.py (29 tools)
    // =========================================================================
    if (rawUrl.startsWith('/api/mcp/tools')) {
      const mcpScript = path.join(workspaceRoot, 'src', 'mcp_servers', 'sutra_mcp_unified.py');
      if (!fs.existsSync(mcpScript)) {
        sendJson(res, 404, { success: false, error: 'sutra_mcp_unified.py not found', tools: [] });
        return;
      }
      const force = rawUrl.includes('refresh=1');
      if (!force && cachedMcpTools && Date.now() - cachedMcpToolsAt < 5 * 60_000) {
        sendJson(res, 200, { success: true, cached: true, count: cachedMcpTools.length, tools: cachedMcpTools });
        return;
      }
      execFile('python', [mcpScript, '--list-tools-json'], { cwd: workspaceRoot, timeout: 20_000, windowsHide: true }, (err, stdout, stderr) => {
        if (err) {
          sendJson(res, 500, { success: false, error: stderr || err.message, tools: [] });
          return;
        }
        try {
          const parsed = JSON.parse(stdout.trim().split('\n').pop() || '{}');
          cachedMcpTools = Array.isArray(parsed.tools) ? parsed.tools : [];
          cachedMcpToolsAt = Date.now();
          sendJson(res, 200, { success: true, cached: false, count: cachedMcpTools.length, tools: cachedMcpTools });
        } catch (parseErr: any) {
          sendJson(res, 500, { success: false, error: `Failed to parse MCP tool list: ${parseErr.message}`, tools: [] });
        }
      });
      return;
    }

    if (rawUrl.startsWith('/api/mcp/call') && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const toolName = String(body.tool || body.name || '').trim();
        if (!toolName || !/^[a-zA-Z0-9_]+$/.test(toolName)) {
          sendJson(res, 400, { success: false, error: `Invalid MCP tool name: ${toolName}` });
          return;
        }
        const mcpScript = path.join(workspaceRoot, 'src', 'mcp_servers', 'sutra_mcp_unified.py');
        const argsStr = JSON.stringify(body.args || {});
        execFile(
          'python',
          [mcpScript, '--call-tool', toolName, '--args-json', argsStr],
          { cwd: workspaceRoot, timeout: 45_000, maxBuffer: 4 * 1024 * 1024, windowsHide: true },
          (err, stdout, stderr) => {
            const lastLine = (stdout || '').trim().split('\n').pop() || '';
            try {
              const parsed = JSON.parse(lastLine);
              sendJson(res, parsed.success ? 200 : 400, parsed);
            } catch {
              sendJson(res, err ? 500 : 200, {
                success: !err,
                tool: toolName,
                result: stdout.trim(),
                error: err ? (stderr.trim() || err.message) : undefined
              });
            }
          }
        );
      } catch (err: any) {
        sendJson(res, 500, { success: false, error: err?.message || String(err) });
      }
      return;
    }

    if (rawUrl.startsWith('/api/mcp/install') && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
        if (!name) {
          sendJson(res, 400, { success: false, error: 'Server name is required.' });
          return;
        }
        const mcpConfigPath = path.join(workspaceRoot, 'mcp.json');
        let current: any = { mcpServers: {} };
        if (fs.existsSync(mcpConfigPath)) {
          try {
            current = JSON.parse(fs.readFileSync(mcpConfigPath, 'utf8')) || { mcpServers: {} };
          } catch {
            current = { mcpServers: {} };
          }
        }
        if (!current.mcpServers || typeof current.mcpServers !== 'object') {
          current.mcpServers = {};
        }
        const entry: Record<string, any> = {};
        if (body.url) {
          entry.url = String(body.url).trim();
        } else {
          entry.command = String(body.command || 'npx').trim();
          entry.args = Array.isArray(body.args) ? body.args : [];
        }
        if (body.env && typeof body.env === 'object' && Object.keys(body.env).length > 0) {
          entry.env = body.env;
        }
        current.mcpServers[name] = entry;
        fs.writeFileSync(mcpConfigPath, JSON.stringify(current, null, 2), 'utf8');
        sendJson(res, 200, { success: true, name, path: mcpConfigPath, server: entry });
      } catch (err: any) {
        sendJson(res, 500, { success: false, error: err?.message || String(err) });
      }
      return;
    }

    // =========================================================================
    // 5. /api/calendar/ics — Server-side ICS feed fetcher (Zero-OAuth Google/Outlook Sync)
    // =========================================================================
    if (rawUrl.startsWith('/api/calendar/ics') && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        let feedUrl = String(body.url || '').trim();
        // Support webcal:// and webcals:// calendar links automatically
        if (/^webcals?:\/\//i.test(feedUrl)) {
          feedUrl = feedUrl.replace(/^webcals?:\/\//i, 'https://');
        }
        // If user pasted a Google Calendar embed/web link, give an exact hint or try public iCal
        if (/calendar\.google\.com\/calendar\/(embed|u\/\d+)/i.test(feedUrl) && !feedUrl.includes('/ical/')) {
          sendJson(res, 400, {
            success: false,
            error:
              'That is a Google Calendar web/embed link, not an .ics feed. In Google Calendar → Settings → Integrate calendar, copy "Secret address in iCal format" (ends in /basic.ics).',
          });
          return;
        }
        if (!feedUrl || !/^https?:\/\//i.test(feedUrl)) {
          sendJson(res, 400, {
            success: false,
            error: 'Please paste a valid https:// or webcal:// .ics calendar URL (ends in /basic.ics).',
          });
          return;
        }
        const upstream = await fetch(feedUrl, {
          redirect: 'follow',
          headers: { 'User-Agent': 'SutraFlow-Calendar/1.0', Accept: 'text/calendar, text/plain, */*' },
        });
        if (!upstream.ok) {
          sendJson(res, upstream.status, {
            success: false,
            error: `Calendar feed returned HTTP ${upstream.status} ${upstream.statusText}`,
          });
          return;
        }
        const text = await upstream.text();
        if (!text.includes('BEGIN:VCALENDAR')) {
          sendJson(res, 400, {
            success: false,
            error:
              'That URL returned a webpage instead of an .ics file. Copy the "Secret address in iCal format" (ends in /basic.ics) from Google Calendar → Settings → Integrate calendar.',
          });
          return;
        }
        sendJson(res, 200, { success: true, ics: text, bytes: text.length });
      } catch (err: any) {
        sendJson(res, 500, { success: false, error: err?.message || String(err) });
      }
      return;
    }

    // =========================================================================
    // 6. /api/training/golden — Local Golden Example Collector (JSONL for future LoRA)
    // =========================================================================
    if (rawUrl.startsWith('/api/training/golden') && req.method === 'GET') {
      try {
        const trainFile = path.join(workspaceRoot, 'AI_GENERATED_DOCS', 'training', 'golden_pairs.jsonl');
        if (!fs.existsSync(trainFile)) {
          sendJson(res, 200, { success: true, count: 0, path: trainFile });
          return;
        }
        const lines = fs.readFileSync(trainFile, 'utf-8').split('\n').filter((l) => l.trim());
        sendJson(res, 200, { success: true, count: lines.length, path: trainFile });
      } catch (err: any) {
        sendJson(res, 500, { success: false, error: err?.message || String(err) });
      }
      return;
    }

    if (rawUrl.startsWith('/api/training/golden') && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const prompt = String(body.prompt || '').trim();
        const responseText = String(body.response || '').trim();
        if (!responseText) {
          sendJson(res, 400, { success: false, error: 'response text is required.' });
          return;
        }
        const trainDir = path.join(workspaceRoot, 'AI_GENERATED_DOCS', 'training');
        fs.mkdirSync(trainDir, { recursive: true });
        const trainFile = path.join(trainDir, 'golden_pairs.jsonl');
        const entry = {
          timestamp: new Date().toISOString(),
          source: String(body.source || 'sutraflow'),
          domain: String(body.domain || 'general'),
          model: String(body.model || 'local'),
          messages: [
            { role: 'user', content: prompt || '(context)' },
            { role: 'assistant', content: responseText },
          ],
        };
        fs.appendFileSync(trainFile, JSON.stringify(entry) + '\n', 'utf-8');
        const count = fs.readFileSync(trainFile, 'utf-8').split('\n').filter((l) => l.trim()).length;
        sendJson(res, 200, { success: true, count, path: trainFile });
      } catch (err: any) {
        sendJson(res, 500, { success: false, error: err?.message || String(err) });
      }
      return;
    }

    next();
  };
}
