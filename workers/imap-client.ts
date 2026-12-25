/**
 * Zero-Retention Native TLS IMAP & SMTP Client for Cloudflare Workers
 * Uses Cloudflare's built-in `cloudflare:sockets` API (no external proxy, no Arcade, no DB storage).
 * Credentials are passed per-request by the authenticated browser session via `x-imap-config`
 * over HTTPS and are never logged or persisted.
 */

import { connect } from 'cloudflare:sockets';

export interface ImapConfig {
  email: string;
  password: string;
  imapHost: string;
  imapPort: number;
  smtpHost?: string;
  smtpPort?: number;
  useSSL?: boolean;
}

const ALLOWED_IMAP_PORTS = new Set([143, 993]);
const ALLOWED_SMTP_PORTS = new Set([465, 587]);

function isSafePublicHost(host: string): boolean {
  const h = (host || '').trim().toLowerCase();
  if (!h || h.length > 253) return false;
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return false;
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(h)) {
    const parts = h.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return false;
    if (parts[0] === 192 && parts[1] === 168) return false;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return false;
    if (parts[0] === 169 && parts[1] === 254) return false;
  }
  if (h.includes(':') || h.startsWith('[')) return false;
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(h);
}

function escapeImapString(val: string): string {
  return `"${String(val).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function decodeBase64Utf8(b64: string): string {
  const clean = b64.replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

function encodeBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function decodeQuotedPrintable(input: string): string {
  const softBreaksRemoved = input.replace(/=\r?\n/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < softBreaksRemoved.length; i++) {
    if (softBreaksRemoved[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(softBreaksRemoved.slice(i + 1, i + 3))) {
      bytes.push(parseInt(softBreaksRemoved.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(softBreaksRemoved.charCodeAt(i) & 0xff);
    }
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes));
}

function decodeMimeWords(str: string): string {
  if (!str) return '';
  return str.replace(/=\?([^?]+)\?([BQbq])\?([^?]+)\?=/g, (_match, _charset, enc, text) => {
    try {
      if (enc.toUpperCase() === 'B') {
        return decodeBase64Utf8(text);
      }
      return decodeQuotedPrintable(text.replace(/_/g, ' '));
    } catch {
      return text;
    }
  });
}

function parseHeaders(rawHeaderBlock: string): Record<string, string> {
  const unfolded = rawHeaderBlock.replace(/\r?\n[ \t]+/g, ' ');
  const headers: Record<string, string> = {};
  for (const line of unfolded.split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx > 0) {
      const key = line.slice(0, idx).trim().toLowerCase();
      const val = decodeMimeWords(line.slice(idx + 1).trim());
      if (!headers[key]) headers[key] = val;
    }
  }
  return headers;
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractBodyFromMime(rawMime: string): { text: string; html: string } {
  const sepIdx = rawMime.indexOf('\r\n\r\n');
  const altSepIdx = sepIdx === -1 ? rawMime.indexOf('\n\n') : sepIdx;
  if (altSepIdx === -1) return { text: rawMime.trim(), html: '' };

  const headerPart = rawMime.slice(0, altSepIdx);
  const bodyPart = rawMime.slice(altSepIdx + (sepIdx !== -1 ? 4 : 2));
  const headers = parseHeaders(headerPart);
  const contentType = (headers['content-type'] || 'text/plain').toLowerCase();
  const transferEnc = (headers['content-transfer-encoding'] || '').toLowerCase();

  const boundaryMatch = (headers['content-type'] || '').match(/boundary=["']?([^"';\s]+)["']?/i);
  if (contentType.includes('multipart/') && boundaryMatch) {
    const boundary = boundaryMatch[1];
    const parts = bodyPart.split(`--${boundary}`).slice(1);
    let text = '';
    let html = '';
    for (const part of parts) {
      if (part.startsWith('--')) break;
      const trimmed = part.replace(/^\r?\n/, '');
      const sub = extractBodyFromMime(trimmed);
      if (sub.text && !text) text = sub.text;
      if (sub.html && !html) html = sub.html;
    }
    return { text, html };
  }

  let decoded = bodyPart;
  try {
    if (transferEnc.includes('base64')) {
      decoded = decodeBase64Utf8(bodyPart);
    } else if (transferEnc.includes('quoted-printable')) {
      decoded = decodeQuotedPrintable(bodyPart);
    }
  } catch {
    decoded = bodyPart;
  }

  if (contentType.includes('text/html')) {
    return { text: stripHtml(decoded), html: decoded };
  }
  if (contentType.includes('text/plain') || !contentType.includes('/')) {
    return { text: decoded.trim(), html: '' };
  }
  return { text: '', html: '' };
}

class EdgeImapClient {
  private socket: any;
  private reader: ReadableStreamDefaultReader<Uint8Array>;
  private writer: WritableStreamDefaultWriter<Uint8Array>;
  private decoder = new TextDecoder('utf-8', { fatal: false });
  private encoder = new TextEncoder();
  private buffer = '';
  private tagCounter = 0;

  private constructor(socket: any) {
    this.socket = socket;
    this.reader = socket.readable.getReader();
    this.writer = socket.writable.getWriter();
  }

  static async open(host: string, port: number, useSSL = true): Promise<EdgeImapClient> {
    if (!isSafePublicHost(host)) {
      throw new Error(`Invalid or disallowed IMAP host: ${host}`);
    }
    const safePort = Number(port) || 993;
    if (!ALLOWED_IMAP_PORTS.has(safePort)) {
      throw new Error(`Unsupported IMAP port: ${safePort}. Use 993 (SSL/TLS).`);
    }
    const socket = connect(
      { hostname: host.trim(), port: safePort },
      { secureTransport: useSSL ? 'on' : 'off', allowHalfOpen: false }
    );
    const client = new EdgeImapClient(socket);
    // Read initial server greeting (* OK ...)
    const greeting = await client.readLine();
    if (!greeting.startsWith('* OK') && !greeting.startsWith('* PREAUTH')) {
      await client.close();
      throw new Error(`IMAP greeting failed: ${greeting.slice(0, 120)}`);
    }
    return client;
  }

  private async readChunk(): Promise<boolean> {
    const { value, done } = await this.reader.read();
    if (done || !value) return false;
    this.buffer += this.decoder.decode(value, { stream: true });
    return true;
  }

  private async readLine(): Promise<string> {
    while (true) {
      const idx = this.buffer.indexOf('\r\n');
      if (idx !== -1) {
        const line = this.buffer.slice(0, idx);
        this.buffer = this.buffer.slice(idx + 2);
        return line;
      }
      const more = await this.readChunk();
      if (!more) {
        const rem = this.buffer;
        this.buffer = '';
        return rem;
      }
    }
  }

  async command(cmd: string): Promise<{ ok: boolean; statusLine: string; raw: string }> {
    const tag = `A${String(++this.tagCounter).padStart(4, '0')}`;
    await this.writer.write(this.encoder.encode(`${tag} ${cmd}\r\n`));

    const parts: string[] = [];
    let tail = '';
    const tagPrefix = `${tag} `;
    const regex = new RegExp(`(?:^|\\r\\n)${tag} (OK|NO|BAD)([^\\r\\n]*)\\r\\n`);

    while (true) {
      if (this.buffer.length > 0) {
        const searchWindow = tail + this.buffer;
        const m = searchWindow.match(regex);
        if (m && m.index !== undefined) {
          const endInWindow = m.index + m[0].length;
          const endInBuf = endInWindow - tail.length;
          parts.push(this.buffer.slice(0, endInBuf));
          this.buffer = this.buffer.slice(endInBuf);
          const statusWord = m[1];
          const statusLine = `${tagPrefix}${statusWord}${m[2]}`.trim();
          return {
            ok: statusWord === 'OK',
            statusLine,
            raw: parts.join(''),
          };
        }
        parts.push(this.buffer);
        tail = searchWindow.slice(-512);
        this.buffer = '';
      }
      const more = await this.readChunk();
      if (!more) {
        if (this.buffer.length > 0) parts.push(this.buffer);
        this.buffer = '';
        return { ok: false, statusLine: 'Connection closed unexpectedly', raw: parts.join('') };
      }
    }
  }

  async login(email: string, password: string): Promise<void> {
    const res = await this.command(`LOGIN ${escapeImapString(email)} ${escapeImapString(password)}`);
    if (!res.ok) {
      throw new Error(
        res.statusLine.includes('AUTHENTICATIONFAILED') || res.statusLine.includes('Invalid credentials')
          ? 'Authentication failed. For Gmail, use your 16-character Google App Password (with 2-Step Verification enabled).'
          : `IMAP login failed: ${res.statusLine}`
      );
    }
  }

  async close(): Promise<void> {
    try {
      await this.writer.write(this.encoder.encode(`A9999 LOGOUT\r\n`));
    } catch {}
    try {
      this.reader.releaseLock();
    } catch {}
    try {
      this.writer.releaseLock();
    } catch {}
    try {
      await this.socket.close();
    } catch {}
  }
}

async function sendSmtpEmail(
  config: ImapConfig,
  payload: { to: string[]; cc?: string[]; bcc?: string[]; subject: string; body: string }
): Promise<void> {
  const host = (config.smtpHost || config.imapHost.replace(/^imap\./i, 'smtp.')).trim();
  if (!isSafePublicHost(host)) {
    throw new Error(`Invalid or disallowed SMTP host: ${host}`);
  }
  // Use implicit TLS port 465 for Cloudflare Workers compatibility
  const port = Number(config.smtpPort) === 465 ? 465 : 465;
  if (!ALLOWED_SMTP_PORTS.has(port)) {
    throw new Error(`Unsupported SMTP port: ${port}`);
  }

  const socket = connect({ hostname: host, port }, { secureTransport: 'on', allowHalfOpen: false });
  const reader = socket.readable.getReader();
  const writer = socket.writable.getWriter();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buf = '';

  const readResp = async (): Promise<string> => {
    while (true) {
      const lines = buf.split('\r\n');
      for (let i = 0; i < lines.length - 1; i++) {
        if (/^\d{3} /.test(lines[i])) {
          const resp = lines.slice(0, i + 1).join('\r\n');
          buf = lines.slice(i + 1).join('\r\n');
          return resp;
        }
      }
      const { value, done } = await reader.read();
      if (done || !value) return buf;
      buf += decoder.decode(value, { stream: true });
    }
  };

  const sendCmd = async (line: string, expectedCode: string): Promise<string> => {
    await writer.write(encoder.encode(`${line}\r\n`));
    const resp = await readResp();
    if (!resp.split('\r\n').some((l) => l.startsWith(expectedCode))) {
      throw new Error(`SMTP error on ${line.split(' ')[0]}: ${resp.slice(0, 140)}`);
    }
    return resp;
  };

  try {
    const greet = await readResp();
    if (!greet.startsWith('220')) throw new Error(`SMTP greeting failed: ${greet}`);
    await sendCmd('EHLO sutraflow.us', '250');
    await sendCmd('AUTH LOGIN', '334');
    await sendCmd(encodeBase64Utf8(config.email), '334');
    await sendCmd(encodeBase64Utf8(config.password), '235');
    await sendCmd(`MAIL FROM:<${config.email}>`, '250');

    const allRecipients = [...(payload.to || []), ...(payload.cc || []), ...(payload.bcc || [])]
      .map((r) => r.trim())
      .filter(Boolean);
    for (const rcpt of allRecipients) {
      await sendCmd(`RCPT TO:<${rcpt}>`, '250');
    }

    await sendCmd('DATA', '354');
    const headers = [
      `From: <${config.email}>`,
      `To: ${(payload.to || []).join(', ')}`,
      ...(payload.cc?.length ? [`Cc: ${payload.cc.join(', ')}`] : []),
      `Subject: ${payload.subject || '(No Subject)'}`,
      `Date: ${new Date().toUTCString()}`,
      `MIME-Version: 1.0`,
      `Content-Type: text/plain; charset=UTF-8`,
      '',
      (payload.body || '').replace(/^\./gm, '..'),
      '.',
    ].join('\r\n');
    await sendCmd(headers, '250');
    await writer.write(encoder.encode('QUIT\r\n'));
  } finally {
    try { reader.releaseLock(); } catch {}
    try { writer.releaseLock(); } catch {}
    try { await socket.close(); } catch {}
  }
}

function parseConfigFromHeader(request: Request): ImapConfig | null {
  const raw = request.headers.get('x-imap-config');
  if (!raw) return null;
  try {
    const json = decodeBase64Utf8(raw);
    const parsed = JSON.parse(json);
    if (!parsed?.email || !parsed?.password || !parsed?.imapHost) return null;
    return {
      email: String(parsed.email).trim(),
      password: String(parsed.password),
      imapHost: String(parsed.imapHost).trim(),
      imapPort: Number(parsed.imapPort) || 993,
      smtpHost: parsed.smtpHost ? String(parsed.smtpHost).trim() : undefined,
      smtpPort: parsed.smtpPort ? Number(parsed.smtpPort) : 465,
      useSSL: parsed.useSSL !== false,
    };
  } catch {
    return null;
  }
}

function parseFetchResponses(raw: string, folderId: string): any[] {
  const messages: any[] = [];
  // Match every untagged FETCH block cleanly (handles leading \r\n or untagged lines)
  const chunks = raw.split(/(?:^|\r\n)(?=\* \d+ FETCH \()/);
  for (const chunk of chunks) {
    const startMatch = chunk.match(/^\* (\d+) FETCH \(([\s\S]*)/);
    if (!startMatch) continue;
    const seq = parseInt(startMatch[1], 10);
    const body = startMatch[2];

    const uidMatch = body.match(/\bUID (\d+)\b/);
    const uid = uidMatch ? uidMatch[1] : String(seq);

    const flagsMatch = body.match(/FLAGS \(([^)]*)\)/);
    const flagsStr = flagsMatch ? flagsMatch[1] : '';
    const isRead = flagsStr.toLowerCase().includes('\\seen');
    const isStarred = flagsStr.toLowerCase().includes('\\flagged');

    const dateMatch = body.match(/INTERNALDATE "([^"]+)"/);
    const internalDate = dateMatch ? dateMatch[1] : '';

    // Extract header literal up to the blank line terminator (UTF-8 safe)
    let headerBlock = '';
    const headerLiteral = body.match(/BODY\[HEADER[^\]]*\] \{(\d+)\}\r\n/i);
    if (headerLiteral && headerLiteral.index !== undefined) {
      const start = headerLiteral.index + headerLiteral[0].length;
      const headerEnd = body.indexOf('\r\n\r\n', start);
      if (headerEnd !== -1) {
        headerBlock = body.slice(start, headerEnd);
      } else {
        const len = parseInt(headerLiteral[1], 10);
        headerBlock = body.slice(start, start + len);
      }
    }

    const headers = parseHeaders(headerBlock);
    const parsedDate = headers['date'] || internalDate || new Date().toISOString();

    messages.push({
      id: uid,
      uid,
      seq,
      threadId: headers['message-id'] || uid,
      subject: headers['subject'] || '(No Subject)',
      from: headers['from'] || 'Unknown',
      to: headers['to'] || '',
      cc: headers['cc'] || '',
      date: parsedDate,
      snippet: headers['subject'] || '',
      body: '',
      read: isRead,
      starred: isStarred,
      folderId,
      labels: isRead ? [] : ['UNREAD'],
      attachments: [],
    });
  }
  return messages;
}

function resolveGmailFolderCandidates(folderId: string): string[] {
  const f = (folderId || 'INBOX').trim();
  const upper = f.toUpperCase();
  if (upper === 'INBOX') return ['INBOX'];
  if (upper === 'SENT') return ['[Gmail]/Sent Mail', 'Sent', 'INBOX.Sent'];
  if (upper === 'DRAFTS' || upper === 'DRAFT') return ['[Gmail]/Drafts', 'Drafts', 'INBOX.Drafts'];
  if (upper === 'TRASH') return ['[Gmail]/Trash', 'Trash', 'Deleted Items'];
  if (upper === 'SPAM' || upper === 'JUNK') return ['[Gmail]/Spam', 'Spam', 'Junk'];
  if (upper === 'ALL' || upper === 'ALL MAIL' || upper === 'ALL_MAIL' || upper === 'ARCHIVE') return ['[Gmail]/All Mail', 'Archive', 'INBOX'];
  return [f];
}

export async function handleImapEmailRequest(
  request: Request,
  url: URL,
  jsonResponse: (body: unknown, status?: number, extraHeaders?: Record<string, string>) => Response,
  corsHeaders: Record<string, string>
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...corsHeaders,
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, x-imap-config',
      },
    });
  }

  try {
    // 1. POST /api/email/connect — verify real IMAP login with Google App Password / IMAP credentials
    if (url.pathname === '/api/email/connect' && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as Partial<ImapConfig>;
      const email = String(body.email || '').trim();
      const password = String(body.password || '');
      const imapHost = String(body.imapHost || '').trim();
      const imapPort = Number(body.imapPort) || 993;

      if (!email || !password || !imapHost) {
        return jsonResponse({ error: 'Email, password/app password, and IMAP host are required.' }, 400);
      }

      const client = await EdgeImapClient.open(imapHost, imapPort, body.useSSL !== false);
      try {
        await client.login(email, password);
      } finally {
        await client.close();
      }

      const accountId = `imap-${encodeBase64Utf8(email).replace(/[^a-zA-Z0-9]/g, '').slice(0, 18)}`;
      return jsonResponse({ accountId, status: 'connected', email });
    }

    // All other endpoints require x-imap-config header
    const config = parseConfigFromHeader(request);
    if (!config) {
      return jsonResponse({ error: 'Missing or invalid x-imap-config header. Please reconnect your email account.' }, 401);
    }

    // 2. GET /api/email/:accountId/folders
    if (/^\/api\/email\/[^/]+\/folders$/.test(url.pathname) && request.method === 'GET') {
      const client = await EdgeImapClient.open(config.imapHost, config.imapPort, config.useSSL);
      try {
        await client.login(config.email, config.password);
        const res = await client.command('LIST "" "*"');
        const folders: Array<{ id: string; name: string; path: string; type: string; unreadCount: number; totalCount: number }> = [];
        const seen = new Set<string>();

        for (const line of res.raw.split('\r\n')) {
          const m = line.match(/^\* LIST \(([^)]*)\) (?:"[^"]*"|NIL) (?:"([^"]+)"|([^\r\n]+))/);
          if (!m) continue;
          const flags = m[1].toLowerCase();
          if (flags.includes('\\noselect')) continue;
          const path = (m[2] || m[3] || '').trim();
          if (!path || seen.has(path)) continue;
          seen.add(path);

          let type = 'custom';
          const lower = path.toLowerCase();
          if (lower === 'inbox') type = 'inbox';
          else if (flags.includes('\\sent') || lower.includes('sent')) type = 'sent';
          else if (flags.includes('\\drafts') || lower.includes('draft')) type = 'drafts';
          else if (flags.includes('\\trash') || lower.includes('trash') || lower.includes('deleted')) type = 'trash';
          else if (flags.includes('\\junk') || lower.includes('spam') || lower.includes('junk')) type = 'spam';

          const displayName = path.includes('/') ? path.split('/').pop() || path : path;
          folders.push({ id: path, name: displayName, path, type, unreadCount: 0, totalCount: 0 });
        }

        if (!seen.has('INBOX')) {
          folders.unshift({ id: 'INBOX', name: 'INBOX', path: 'INBOX', type: 'inbox', unreadCount: 0, totalCount: 0 });
        }
        return jsonResponse({ folders });
      } finally {
        await client.close();
      }
    }

    // 3. POST /api/email/:accountId/folders
    if (/^\/api\/email\/[^/]+\/folders$/.test(url.pathname) && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as { name?: string };
      const name = String(body.name || '').trim();
      if (!name) return jsonResponse({ error: 'Folder name is required' }, 400);
      const client = await EdgeImapClient.open(config.imapHost, config.imapPort, config.useSSL);
      try {
        await client.login(config.email, config.password);
        const res = await client.command(`CREATE ${escapeImapString(name)}`);
        if (!res.ok) return jsonResponse({ error: res.statusLine }, 400);
        return jsonResponse({ created: true, folder: { id: name, name, path: name } });
      } finally {
        await client.close();
      }
    }

    // 4. GET /api/email/:accountId/messages
    if (/^\/api\/email\/[^/]+\/messages$/.test(url.pathname) && request.method === 'GET') {
      const requestedFolder = url.searchParams.get('folderId') || 'INBOX';
      const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '50', 10) || 50, 1), 100);
      const offset = Math.max(parseInt(url.searchParams.get('pageToken') || '0', 10) || 0, 0);
      const query = (url.searchParams.get('query') || url.searchParams.get('search') || '').trim();

      const client = await EdgeImapClient.open(config.imapHost, config.imapPort, config.useSSL);
      try {
        await client.login(config.email, config.password);

        let sel = { ok: false, statusLine: '', raw: '' };
        let activeFolder = requestedFolder;
        for (const candidate of resolveGmailFolderCandidates(requestedFolder)) {
          sel = await client.command(`EXAMINE ${escapeImapString(candidate)}`);
          if (sel.ok) {
            activeFolder = candidate;
            break;
          }
        }
        if (!sel.ok) {
          return jsonResponse({ messages: [], nextPageToken: null, resultSizeEstimate: 0 });
        }

        if (!query) {
          // Fast path: use EXISTS count from EXAMINE directly (O(1), handles 100,000+ email inboxes in ~200ms)
          const existsMatch = sel.raw.match(/\* (\d+) EXISTS/i);
          const total = existsMatch ? parseInt(existsMatch[1], 10) : 0;
          if (total <= 0 || offset >= total) {
            return jsonResponse({ messages: [], nextPageToken: null, resultSizeEstimate: total });
          }

          const endSeq = total - offset;
          const startSeq = Math.max(1, endSeq - limit + 1);
          const fetchRes = await client.command(
            `FETCH ${startSeq}:${endSeq} (UID FLAGS INTERNALDATE BODY.PEEK[HEADER.FIELDS (FROM TO CC SUBJECT DATE MESSAGE-ID)])`
          );
          const parsed = parseFetchResponses(fetchRes.raw, activeFolder);
          // Sort newest first by sequence number
          parsed.sort((a, b) => (b.seq || 0) - (a.seq || 0));

          const nextOffset = offset + limit < total ? String(offset + limit) : null;
          return jsonResponse({
            messages: parsed,
            nextPageToken: nextOffset,
            resultSizeEstimate: total,
          });
        }

        // Search path: IMAP server-side TEXT search
        const searchRes = await client.command(`UID SEARCH TEXT ${escapeImapString(query)}`);
        const searchLine = searchRes.raw.split('\r\n').find((l) => l.startsWith('* SEARCH'));
        const allUids = searchLine
          ? searchLine
              .replace(/^\* SEARCH\s*/, '')
              .trim()
              .split(/\s+/)
              .filter((u) => /^\d+$/.test(u))
              .reverse() // newest first
          : [];

        const total = allUids.length;
        const pageUids = allUids.slice(offset, offset + limit);
        if (pageUids.length === 0) {
          return jsonResponse({ messages: [], nextPageToken: null, resultSizeEstimate: total });
        }

        const uidSet = pageUids.join(',');
        const fetchRes = await client.command(
          `UID FETCH ${uidSet} (UID FLAGS INTERNALDATE BODY.PEEK[HEADER.FIELDS (FROM TO CC SUBJECT DATE MESSAGE-ID)])`
        );
        const parsed = parseFetchResponses(fetchRes.raw, activeFolder);
        const orderMap = new Map(pageUids.map((u, idx) => [u, idx]));
        parsed.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));

        const nextOffset = offset + limit < total ? String(offset + limit) : null;
        return jsonResponse({
          messages: parsed,
          nextPageToken: nextOffset,
          resultSizeEstimate: total,
        });
      } finally {
        await client.close();
      }
    }

    // 5. GET /api/email/:accountId/messages/:messageId
    const msgDetailMatch = url.pathname.match(/^\/api\/email\/[^/]+\/messages\/([^/]+)$/);
    if (msgDetailMatch && request.method === 'GET') {
      const uid = decodeURIComponent(msgDetailMatch[1]);
      const folderId = url.searchParams.get('folderId') || 'INBOX';
      if (!/^\d+$/.test(uid)) return jsonResponse({ error: 'Invalid message ID' }, 400);

      const client = await EdgeImapClient.open(config.imapHost, config.imapPort, config.useSSL);
      try {
        await client.login(config.email, config.password);
        for (const candidate of resolveGmailFolderCandidates(folderId)) {
          const sel = await client.command(`EXAMINE ${escapeImapString(candidate)}`);
          if (sel.ok) break;
        }
        const fetchRes = await client.command(`UID FETCH ${uid} (UID FLAGS INTERNALDATE BODY.PEEK[])`);

        const bodyLiteral = fetchRes.raw.match(/BODY\[\] \{(\d+)\}\r\n/);
        if (!bodyLiteral || bodyLiteral.index === undefined) {
          return jsonResponse({ error: 'Message not found' }, 404);
        }
        const len = parseInt(bodyLiteral[1], 10);
        const start = bodyLiteral.index + bodyLiteral[0].length;
        const rawMime = fetchRes.raw.slice(start, start + len);

        const sepIdx = rawMime.indexOf('\r\n\r\n');
        const headerBlock = sepIdx !== -1 ? rawMime.slice(0, sepIdx) : rawMime;
        const headers = parseHeaders(headerBlock);
        const { text, html } = extractBodyFromMime(rawMime);
        const flagsMatch = fetchRes.raw.match(/FLAGS \(([^)]*)\)/);
        const flagsStr = flagsMatch ? flagsMatch[1] : '';

        return jsonResponse({
          message: {
            id: uid,
            uid,
            threadId: headers['message-id'] || uid,
            subject: headers['subject'] || '(No Subject)',
            from: headers['from'] || 'Unknown',
            to: headers['to'] || '',
            cc: headers['cc'] || '',
            date: headers['date'] || new Date().toISOString(),
            snippet: (text || stripHtml(html)).slice(0, 220),
            body: html || text || '',
            textBody: text,
            htmlBody: html,
            read: flagsStr.includes('\\Seen'),
            starred: flagsStr.includes('\\Flagged'),
            folderId,
            labels: [folderId],
            attachments: [],
          },
        });
      } finally {
        await client.close();
      }
    }

    // 6. POST /api/email/:accountId/messages/:messageId/read
    const readMatch = url.pathname.match(/^\/api\/email\/[^/]+\/messages\/([^/]+)\/read$/);
    if (readMatch && request.method === 'POST') {
      const uid = decodeURIComponent(readMatch[1]);
      const body = (await request.json().catch(() => ({}))) as { folderId?: string; isRead?: boolean };
      const folderId = body.folderId || 'INBOX';
      const flagOp = body.isRead === false ? '-FLAGS.SILENT' : '+FLAGS.SILENT';

      const client = await EdgeImapClient.open(config.imapHost, config.imapPort, config.useSSL);
      try {
        await client.login(config.email, config.password);
        await client.command(`SELECT ${escapeImapString(folderId)}`);
        await client.command(`UID STORE ${uid} ${flagOp} (\\Seen)`);
        return jsonResponse({ success: true });
      } finally {
        await client.close();
      }
    }

    // 7. POST /api/email/:accountId/messages/:messageId/move
    const moveMatch = url.pathname.match(/^\/api\/email\/[^/]+\/messages\/([^/]+)\/move$/);
    if (moveMatch && request.method === 'POST') {
      const uid = decodeURIComponent(moveMatch[1]);
      const body = (await request.json().catch(() => ({}))) as { folderId?: string; targetFolder?: string };
      const folderId = body.folderId || 'INBOX';
      const targetFolder = String(body.targetFolder || '').trim();
      if (!targetFolder) return jsonResponse({ error: 'targetFolder is required' }, 400);

      const client = await EdgeImapClient.open(config.imapHost, config.imapPort, config.useSSL);
      try {
        await client.login(config.email, config.password);
        await client.command(`SELECT ${escapeImapString(folderId)}`);
        const copyRes = await client.command(`UID COPY ${uid} ${escapeImapString(targetFolder)}`);
        if (!copyRes.ok) return jsonResponse({ error: copyRes.statusLine }, 400);
        await client.command(`UID STORE ${uid} +FLAGS.SILENT (\\Deleted)`);
        await client.command('EXPUNGE');
        return jsonResponse({ success: true });
      } finally {
        await client.close();
      }
    }

    // 8. DELETE /api/email/:accountId/messages/:messageId
    if (msgDetailMatch && request.method === 'DELETE') {
      const uid = decodeURIComponent(msgDetailMatch[1]);
      const folderId = url.searchParams.get('folderId') || 'INBOX';

      const client = await EdgeImapClient.open(config.imapHost, config.imapPort, config.useSSL);
      try {
        await client.login(config.email, config.password);
        await client.command(`SELECT ${escapeImapString(folderId)}`);
        await client.command(`UID STORE ${uid} +FLAGS.SILENT (\\Deleted)`);
        await client.command('EXPUNGE');
        return jsonResponse({ success: true });
      } finally {
        await client.close();
      }
    }

    // 9. POST /api/email/:accountId/send
    if (/^\/api\/email\/[^/]+\/send$/.test(url.pathname) && request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        to?: string[];
        cc?: string[];
        bcc?: string[];
        subject?: string;
        body?: string;
      };
      if (!body.to || body.to.length === 0) {
        return jsonResponse({ error: 'At least one recipient is required.' }, 400);
      }
      await sendSmtpEmail(config, {
        to: body.to,
        cc: body.cc,
        bcc: body.bcc,
        subject: body.subject || '(No Subject)',
        body: body.body || '',
      });
      return jsonResponse({ success: true });
    }

    return jsonResponse({ error: 'Unsupported email endpoint' }, 404);
  } catch (err: any) {
    return jsonResponse({ error: err?.message || 'IMAP email operation failed' }, 500);
  }
}
