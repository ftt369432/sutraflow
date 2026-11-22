/**
 * ClaudeAgentEngine — Native Anthropic Messages API ReAct Adapter
 * ============================================================================
 * Gives SutraFlow full Claude Code-grade agentic capabilities:
 *  - Native `tool_use` / `tool_result` multi-turn parallel tool calling
 *  - Live SSE streaming (`thinking_delta`, `text_delta`, `input_json_delta`)
 *  - Ephemeral Prompt Caching (`cache_control`) on system prompt + tool schemas
 *    (up to 90% input token savings on multi-turn agent loops)
 *  - Exact token + cache-hit accounting piped directly into TokenTracker
 * ============================================================================
 */

import { getEnv } from '../../config/env';
import { TokenTracker, estimateTokens } from './TokenTracker';
import type { AgentStepProgress } from './SovereignAgentOrchestrator';

export function resolveAnthropicApiKey(): string {
  try {
    const env = getEnv();
    const fromEnv = (env.anthropicApiKey || '').trim();
    if (fromEnv && fromEnv.length > 10 && !fromEnv.includes('PLACEHOLDER')) return fromEnv;
  } catch {}
  if (typeof localStorage !== 'undefined') {
    const stored = (
      localStorage.getItem('anthropic_api_key') ||
      localStorage.getItem('VITE_ANTHROPIC_API_KEY') ||
      localStorage.getItem('claude_api_key') ||
      ''
    ).trim();
    if (stored && stored.length > 10 && !stored.includes('PLACEHOLDER')) return stored;
  }
  return '';
}

function convertOpenAIToolsToAnthropic(openAITools: any[]): any[] {
  if (!Array.isArray(openAITools) || openAITools.length === 0) return [];
  const converted = openAITools
    .filter((t) => t?.function?.name)
    .map((t) => ({
      name: t.function.name,
      description: t.function.description || '',
      input_schema: t.function.parameters || { type: 'object', properties: {} }
    }));

  // Place a prompt-cache breakpoint on the final tool schema to cache all tools across turns
  if (converted.length > 0) {
    (converted[converted.length - 1] as any).cache_control = { type: 'ephemeral' };
  }
  return converted;
}

function convertOpenAIMessagesToAnthropic(messages: any[]): { systemText: string; anthropicMessages: any[] } {
  const systemParts: string[] = [];
  const rawAnthropic: any[] = [];

  for (const m of messages || []) {
    if (!m) continue;
    if (m.role === 'system') {
      if (typeof m.content === 'string' && m.content.trim()) {
        systemParts.push(m.content.trim());
      }
      continue;
    }

    if (m.role === 'tool') {
      const toolResultBlock = {
        type: 'tool_result',
        tool_use_id: m.tool_call_id || 'toolu_0',
        content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content || '')
      };
      // Merge consecutive tool results into a single user message (Anthropic strict alternating roles)
      const prev = rawAnthropic[rawAnthropic.length - 1];
      if (prev && prev.role === 'user' && Array.isArray(prev.content) && prev.content[0]?.type === 'tool_result') {
        prev.content.push(toolResultBlock);
      } else {
        rawAnthropic.push({ role: 'user', content: [toolResultBlock] });
      }
      continue;
    }

    if (m.role === 'assistant') {
      const blocks: any[] = [];
      if (typeof m.content === 'string' && m.content.trim()) {
        blocks.push({ type: 'text', text: m.content });
      }
      if (Array.isArray(m.tool_calls) && m.tool_calls.length > 0) {
        for (const tc of m.tool_calls) {
          let parsedInput: any = {};
          try {
            parsedInput = typeof tc.function?.arguments === 'string'
              ? JSON.parse(tc.function.arguments || '{}')
              : (tc.function?.arguments || {});
          } catch {
            parsedInput = {};
          }
          blocks.push({
            type: 'tool_use',
            id: tc.id || `toolu_${Date.now()}`,
            name: tc.function?.name || 'unknown',
            input: parsedInput
          });
        }
      }
      if (blocks.length > 0) {
        rawAnthropic.push({ role: 'assistant', content: blocks });
      }
      continue;
    }

    // User message (supports both text strings and multimodal content arrays)
    if (Array.isArray(m.content)) {
      const blocks = m.content.map((part: any) => {
        if (part?.type === 'image_url' && part.image_url?.url?.startsWith('data:')) {
          const match = part.image_url.url.match(/^data:([^;]+);base64,(.+)$/);
          if (match) {
            return {
              type: 'image',
              source: { type: 'base64', media_type: match[1], data: match[2] }
            };
          }
        }
        return { type: 'text', text: part?.text || String(part || '') };
      });
      rawAnthropic.push({ role: 'user', content: blocks });
    } else {
      const txt = typeof m.content === 'string' ? m.content : JSON.stringify(m.content || '');
      const prev = rawAnthropic[rawAnthropic.length - 1];
      if (prev && prev.role === 'user' && typeof prev.content === 'string') {
        prev.content += `\n\n${txt}`;
      } else {
        rawAnthropic.push({ role: 'user', content: txt || 'Continue.' });
      }
    }
  }

  // Ensure conversation starts with a user message
  while (rawAnthropic.length > 0 && rawAnthropic[0].role !== 'user') {
    rawAnthropic.shift();
  }

  return {
    systemText: systemParts.join('\n\n'),
    anthropicMessages: rawAnthropic
  };
}

export async function executeClaudeAgentCall(params: {
  payload: any;
  apiKey: string;
  turn: number;
  maxTurns: number;
  onProgress?: (progress: AgentStepProgress) => void;
  abortSignal?: AbortSignal;
}): Promise<any> {
  const { payload, apiKey, turn, maxTurns, onProgress, abortSignal } = params;
  const savedModel = typeof localStorage !== 'undefined' ? (localStorage.getItem('genieflow_claude_model') || '') : '';
  const primaryModel = savedModel || 'claude-sonnet-4-20250514';
  const candidateModels = Array.from(new Set([
    primaryModel,
    'claude-sonnet-4-20250514',
    'claude-3-5-haiku-20241022'
  ]));

  const { systemText, anthropicMessages } = convertOpenAIMessagesToAnthropic(payload.messages || []);
  const anthropicTools = convertOpenAIToolsToAnthropic(payload.tools || []);

  let lastErr: any = null;
  for (const modelId of candidateModels) {
    if (abortSignal?.aborted) throw new Error('Paused by user');
    const t0 = Date.now();

    onProgress?.({
      turn,
      maxTurns,
      stage: 'thinking',
      thought: `🟠 Executing Turn ${turn} on Claude (${modelId})...`
    });

    const streamCtrl = new AbortController();
    const onUserAbort = () => streamCtrl.abort(new Error('Paused by user'));
    if (abortSignal) abortSignal.addEventListener('abort', onUserAbort, { once: true });
    let idleTimer = setTimeout(() => streamCtrl.abort(), 45000);
    const resetIdle = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => streamCtrl.abort(), 45000);
    };

    try {
      const body: any = {
        model: modelId,
        max_tokens: Math.min(payload.max_tokens ?? 8192, 8192),
        temperature: payload.temperature ?? 0.2,
        stream: true,
        messages: anthropicMessages
      };
      if (systemText) {
        body.system = [
          {
            type: 'text',
            text: systemText,
            cache_control: { type: 'ephemeral' }
          }
        ];
      }
      if (anthropicTools.length > 0) {
        body.tools = anthropicTools;
      }

      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-beta': 'prompt-caching-2024-07-31',
          'anthropic-dangerous-direct-browser-access': 'true',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body),
        signal: streamCtrl.signal
      });
      resetIdle();

      if (!res.ok) {
        clearTimeout(idleTimer);
        const errText = await res.text().catch(() => '');
        lastErr = new Error(`Claude HTTP ${res.status} (${modelId}): ${errText.slice(0, 200)}`);
        console.warn(`⚠️ ${lastErr.message}`);
        continue;
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';
      let fullText = '';
      let fullThinking = '';
      let stopReason = 'stop';
      let inputTokens = 0;
      let outputTokens = 0;
      let cacheReadTokens = 0;
      let lastEmit = 0;

      const blockToolMap: Record<number, { id: string; name: string; argsJson: string }> = {};

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        resetIdle();
        sseBuffer += decoder.decode(value, { stream: true });
        const lines = sseBuffer.split('\n');
        sseBuffer = lines.pop() || '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const dataStr = line.slice(5).trim();
          if (!dataStr || dataStr === '[DONE]') continue;
          try {
            const ev = JSON.parse(dataStr);
            if (ev.type === 'message_start' && ev.message?.usage) {
              inputTokens = ev.message.usage.input_tokens || 0;
              cacheReadTokens = ev.message.usage.cache_read_input_tokens || 0;
            } else if (ev.type === 'content_block_start') {
              const blk = ev.content_block;
              if (blk?.type === 'tool_use') {
                blockToolMap[ev.index] = {
                  id: blk.id || `toolu_${ev.index}_${Date.now()}`,
                  name: blk.name || '',
                  argsJson: ''
                };
              }
            } else if (ev.type === 'content_block_delta') {
              const delta = ev.delta;
              if (delta?.type === 'text_delta' && delta.text) {
                fullText += delta.text;
              } else if (delta?.type === 'thinking_delta' && delta.thinking) {
                fullThinking += delta.thinking;
              } else if (delta?.type === 'input_json_delta' && delta.partial_json) {
                if (blockToolMap[ev.index]) {
                  blockToolMap[ev.index].argsJson += delta.partial_json;
                }
              }
            } else if (ev.type === 'message_delta') {
              if (ev.delta?.stop_reason) stopReason = ev.delta.stop_reason;
              if (ev.usage?.output_tokens) outputTokens = ev.usage.output_tokens;
            }
          } catch {}
        }

        const now = Date.now();
        if (now - lastEmit > 220) {
          lastEmit = now;
          const liveText = (fullThinking || fullText).trim();
          if (liveText) {
            onProgress?.({
              turn,
              maxTurns,
              stage: 'thinking',
              thought: liveText.length > 4000 ? `...${liveText.slice(-3800)}` : liveText
            });
          }
        }
      }
      clearTimeout(idleTimer);

      const toolCalls = Object.values(blockToolMap)
        .filter((b) => b.name)
        .map((b) => ({
          id: b.id,
          type: 'function',
          function: {
            name: b.name,
            arguments: b.argsJson.trim() || '{}'
          }
        }));

      const latencyMs = Date.now() - t0;
      const promptPreview = JSON.stringify(anthropicMessages.slice(-1)).slice(0, 120);
      TokenTracker.record({
        provider: 'claude',
        model: modelId,
        inputTokens: inputTokens || estimateTokens(systemText + promptPreview),
        outputTokens: outputTokens || estimateTokens(fullText + fullThinking),
        promptText: `${cacheReadTokens > 0 ? `[CacheHit:${cacheReadTokens}] ` : ''}${promptPreview}`,
        responseText: fullText.slice(0, 120),
        source: `AgentHQ.Turn${turn}`,
        category: 'agentic',
        success: true,
        latencyMs
      });

      console.log(
        `🟠 Turn ${turn} streamed by Claude (${modelId}) in ${latencyMs}ms ` +
        `(${fullText.length} chars, ${toolCalls.length} tool calls, cache_read: ${cacheReadTokens})`
      );

      return {
        choices: [
          {
            message: {
              role: 'assistant',
              content: fullText,
              ...(fullThinking ? { reasoning_content: fullThinking } : {}),
              ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {})
            },
            finish_reason: stopReason === 'tool_use' ? 'tool_calls' : (stopReason === 'max_tokens' ? 'length' : 'stop')
          }
        ],
        usage: {
          prompt_tokens: inputTokens,
          completion_tokens: outputTokens,
          total_tokens: inputTokens + outputTokens,
          cache_read_input_tokens: cacheReadTokens
        }
      };
    } catch (err: any) {
      clearTimeout(idleTimer);
      if (abortSignal?.aborted) throw new Error('Paused by user');
      lastErr = err;
      console.warn(`⚠️ Claude (${modelId}) failed:`, err?.message || err);
    }
  }

  throw lastErr || new Error('All Claude models failed.');
}
