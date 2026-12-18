/**
 * AgyAcpClient — SutraFlow Agent Client Protocol (ACP) Client
 * -----------------------------------------------------------
 * Connects sutraflow.us (via local loopback bridge ws://127.0.0.1:4789/acp)
 * to the user's locally installed, unmodified Google Antigravity CLI (`agy acp`).
 *
 * Authentication & billing stay 100% inside Google's official `agy` runtime
 * (using the user's Google AI Free/Pro/Ultra subscription stored in their OS keyring).
 */

export interface BridgeHealth {
  ok: boolean;
  service: string;
  protocol: string;
  agyInstalled: boolean;
  agyPath: string | null;
}

export interface AcpJsonRpcResponse {
  jsonrpc: '2.0';
  id?: number | string;
  result?: Record<string, unknown>;
  error?: { code: number; message: string; data?: unknown };
  method?: string;
  params?: Record<string, unknown>;
}

export type AcpUpdateHandler = (notification: {
  method: string;
  params: Record<string, unknown>;
}) => void;

export class AgyAcpClient {
  private ws: WebSocket | null = null;
  private nextId = 1;
  private pending = new Map<
    number,
    { resolve: (value: Record<string, unknown>) => void; reject: (err: Error) => void }
  >();
  private updateHandlers = new Set<AcpUpdateHandler>();
  private sessionId: string | null = null;
  private connectingPromise: Promise<string> | null = null;
  private readonly bridgeBaseUrl: string;

  constructor(bridgeBaseUrl = 'http://127.0.0.1:4789') {
    this.bridgeBaseUrl = bridgeBaseUrl.replace(/\/+$/, '');
  }

  /** Check if the local SutraFlow bridge is running and `agy` is installed. */
  async checkHealth(): Promise<BridgeHealth | null> {
    try {
      const res = await fetch(`${this.bridgeBaseUrl}/health`, {
        method: 'GET',
        mode: 'cors',
        signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(3000) : undefined,
      });
      if (!res.ok) return null;
      return (await res.json()) as BridgeHealth;
    } catch {
      return null;
    }
  }

  /** Subscribe to streaming ACP notifications (`session/update`, tool calls, thoughts). */
  onUpdate(handler: AcpUpdateHandler): () => void {
    this.updateHandlers.add(handler);
    return () => this.updateHandlers.delete(handler);
  }

  /** Connect to the local bridge and complete the ACP `initialize` + `session/new` handshake. */
  async connect(cwd?: string): Promise<string> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.sessionId) {
      return this.sessionId;
    }
    if (this.connectingPromise) {
      return this.connectingPromise;
    }

    this.connectingPromise = (async () => {
      const wsUrl = this.bridgeBaseUrl.replace(/^http/, 'ws') + '/acp';

      await new Promise<void>((resolve, reject) => {
        const ws = new WebSocket(wsUrl);
        this.ws = ws;
        const timer = setTimeout(() => {
          ws.close();
          reject(new Error('Timed out connecting to SutraFlow Local Bridge (ws://127.0.0.1:4789/acp).'));
        }, 10000);

        ws.onopen = () => {
          clearTimeout(timer);
          resolve();
        };
        ws.onerror = () => {
          clearTimeout(timer);
          reject(
            new Error(
              'Could not connect to SutraFlow Local Bridge (ws://127.0.0.1:4789/acp). Start sutraflow-agy-bridge first.'
            )
          );
        };
        ws.onmessage = (event) => this.handleMessage(String(event.data));
        ws.onclose = () => {
          clearTimeout(timer);
          for (const [, waiter] of this.pending) {
            waiter.reject(new Error('ACP bridge connection closed'));
          }
          this.pending.clear();
          this.sessionId = null;
        };
      });

      await this.request('initialize', {
        protocolVersion: 1,
        clientCapabilities: {
          fs: { readTextFile: false, writeTextFile: false },
        },
        clientInfo: {
          name: 'sutraflow',
          version: '2.6.0',
        },
      });

      const sessionRes = await this.request('session/new', {
        cwd: cwd || '.',
        mcpServers: [],
      });

      const sid = String(sessionRes.sessionId || '');
      if (!sid) {
        throw new Error('ACP session/new did not return a sessionId');
      }
      this.sessionId = sid;
      return sid;
    })();

    try {
      return await this.connectingPromise;
    } finally {
      this.connectingPromise = null;
    }
  }

  /** Send a user prompt to the active Antigravity ACP session. */
  async sendPrompt(text: string): Promise<Record<string, unknown>> {
    if (!this.sessionId) {
      await this.connect();
    }
    return this.request('session/prompt', {
      sessionId: this.sessionId,
      prompt: [{ type: 'text', text }],
    });
  }

  /** Cancel an in-flight prompt. */
  async cancel(): Promise<void> {
    if (!this.sessionId) return;
    this.notify('session/cancel', { sessionId: this.sessionId });
  }

  /** Close the ACP WebSocket and terminate the local `agy acp` process cleanly. */
  disconnect(): void {
    if (this.ws) {
      this.ws.close(1000, 'client disconnect');
      this.ws = null;
    }
    this.sessionId = null;
  }

  private request(
    method: string,
    params: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error('ACP WebSocket is not connected'));
    }
    const id = this.nextId++;
    const payload = JSON.stringify({ jsonrpc: '2.0', id, method, params });

    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws!.send(payload);
    });
  }

  private notify(method: string, params: Record<string, unknown>): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ jsonrpc: '2.0', method, params }));
  }

  private handleMessage(raw: string): void {
    let msg: AcpJsonRpcResponse;
    try {
      msg = JSON.parse(raw) as AcpJsonRpcResponse;
    } catch {
      return;
    }

    if (typeof msg.id === 'number' && this.pending.has(msg.id)) {
      const waiter = this.pending.get(msg.id)!;
      this.pending.delete(msg.id);
      if (msg.error) {
        waiter.reject(new Error(`ACP error ${msg.error.code}: ${msg.error.message}`));
      } else {
        waiter.resolve(msg.result || {});
      }
      return;
    }

    if (msg.method) {
      for (const handler of this.updateHandlers) {
        handler({ method: msg.method, params: msg.params || {} });
      }
    }
  }
}
