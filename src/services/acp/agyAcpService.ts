import { AgyAcpClient, type BridgeHealth } from './AgyAcpClient';
import { TokenTracker, estimateTokens } from '../ai/TokenTracker';

let sharedAgyClient: AgyAcpClient | null = null;

export function getSharedAgyClient(): AgyAcpClient {
  if (!sharedAgyClient) {
    sharedAgyClient = new AgyAcpClient();
  }
  return sharedAgyClient;
}

export async function checkAgyBridgeHealth(): Promise<BridgeHealth | null> {
  return getSharedAgyClient().checkHealth();
}

export interface AgyPromptExecutionOptions {
  prompt: string;
  onThought?: (chunk: string) => void;
  onContent?: (chunk: string) => void;
  source?: string;
  category?: 'chat' | 'agentic' | 'utility' | 'learning' | 'embedding' | 'canvas' | 'system';
  abortSignal?: AbortSignal;
}

/**
 * Extract text/thought chunks from an ACP `session/update` notification payload.
 * Handles standard ACP update shapes (agent_message_chunk, agent_thought_chunk, content arrays).
 */
function extractUpdateText(params: Record<string, unknown>): {
  thought?: string;
  text?: string;
} {
  const update = (params.update as Record<string, unknown> | undefined) || params;
  const sessionUpdateType = String(update.sessionUpdate || update.type || '');
  const content = update.content as
    | { type?: string; text?: string }
    | Array<{ type?: string; text?: string }>
    | string
    | undefined;

  let extracted = '';
  if (typeof content === 'string') {
    extracted = content;
  } else if (Array.isArray(content)) {
    extracted = content
      .map((part) => (typeof part?.text === 'string' ? part.text : ''))
      .join('');
  } else if (content && typeof content === 'object' && typeof content.text === 'string') {
    extracted = content.text;
  } else if (typeof update.text === 'string') {
    extracted = update.text;
  }

  if (!extracted) return {};

  if (sessionUpdateType.includes('thought') || sessionUpdateType.includes('reasoning')) {
    return { thought: extracted };
  }
  return { text: extracted };
}

/**
 * Execute a prompt against the user's locally installed Google Antigravity CLI (`agy acp`)
 * via the SutraFlow loopback bridge (`ws://127.0.0.1:4789/acp`).
 */
export async function executeAgyAcpPrompt({
  prompt,
  onThought,
  onContent,
  source = 'SovereignAgentOrchestrator.antigravity',
  category = 'agentic',
  abortSignal,
}: AgyPromptExecutionOptions): Promise<string> {
  const client = getSharedAgyClient();
  const health = await client.checkHealth();
  if (!health || !health.ok) {
    throw new Error(
      'SutraFlow Local Bridge (http://127.0.0.1:4789) is offline. Start bridge/sutraflow-agy-bridge.mjs first.'
    );
  }
  if (!health.agyInstalled) {
    throw new Error(
      'Google Antigravity CLI (`agy`) is not installed on this machine. Install from https://antigravity.google/docs/install/ and run `agy` to sign in.'
    );
  }

  let accumulatedText = '';
  let accumulatedThought = '';
  const startMs = Date.now();

  const onAbort = () => {
    void client.cancel();
  };
  abortSignal?.addEventListener('abort', onAbort, { once: true });

  const unsubscribe = client.onUpdate(({ method, params }) => {
    if (method === 'bridge/error') {
      return;
    }
    if (method === 'session/update') {
      const { thought, text } = extractUpdateText(params);
      if (thought) {
        accumulatedThought += thought;
        onThought?.(thought);
      }
      if (text) {
        accumulatedText += text;
        onContent?.(text);
      }
    }
  });

  try {
    await client.connect();
    const result = await client.sendPrompt(prompt);

    // Some ACP implementations also return final text in `result.content` or `result.text`
    if (!accumulatedText && result) {
      const fallbackText = extractUpdateText(result).text;
      if (fallbackText) {
        accumulatedText = fallbackText;
        onContent?.(fallbackText);
      }
    }

    const finalOutput = accumulatedText || accumulatedThought;
    TokenTracker.record({
      provider: 'antigravity',
      model: 'agy-acp',
      inputTokens: estimateTokens(prompt),
      outputTokens: estimateTokens(finalOutput),
      promptText: prompt,
      responseText: finalOutput,
      source,
      category,
      success: true,
      latencyMs: Date.now() - startMs,
    });

    return finalOutput;
  } catch (err) {
    TokenTracker.record({
      provider: 'antigravity',
      model: 'agy-acp',
      inputTokens: estimateTokens(prompt),
      outputTokens: 0,
      promptText: prompt,
      responseText: err instanceof Error ? err.message : String(err),
      source,
      category,
      success: false,
      latencyMs: Date.now() - startMs,
    });
    throw err;
  } finally {
    unsubscribe();
    abortSignal?.removeEventListener('abort', onAbort);
  }
}
