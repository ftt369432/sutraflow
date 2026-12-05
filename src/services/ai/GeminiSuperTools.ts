/**
 * GeminiSuperTools — Native Google Gemini Multimodal & Grounding Tools
 * ============================================================================
 * Exposes capabilities already unlocked on the user's Gemini API key directly
 * as first-class Agent HQ tools:
 *  1. Live Google Search Grounding (replaces disabled Tavily with live URL citations)
 *  2. Native Image Generation (gemini-3.1-flash-image / gemini-3-pro-image)
 *  3. Multimodal Vision / Media Analysis (screenshots, photos, scanned PDFs)
 * ============================================================================
 */

import { getEnv } from '../../config/env';
import { TokenTracker, estimateTokens } from './TokenTracker';
import {
  buildGeminiNativeGenerateUrl,
  buildGeminiProxyHeaders,
  markGeminiModelCooldown,
  orderGeminiModelsByHealth
} from './geminiCooldown';

export function resolveGeminiApiKey(): string {
  try {
    const env = getEnv();
    const fromEnv = (env.geminiApiKey || '').trim();
    if (fromEnv && !fromEnv.includes('PLACEHOLDER') && fromEnv !== 'your_gemini_key_here') {
      return fromEnv;
    }
  } catch {}
  if (typeof localStorage !== 'undefined') {
    const stored = (localStorage.getItem('gemini_api_key') || localStorage.getItem('VITE_GEMINI_API_KEY') || '').trim();
    if (stored && !stored.includes('PLACEHOLDER') && stored !== 'your_gemini_key_here') {
      return stored;
    }
  }
  return '';
}

/**
 * 1. Live Google Search Grounding via Gemini (`tools: [{ google_search: {} }]`)
 */
export async function geminiGoogleSearch(query: string): Promise<{
  success: boolean;
  answer: string;
  citations: Array<{ title: string; url: string }>;
  error?: string;
}> {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    return { success: false, answer: '', citations: [], error: 'No Gemini API key configured.' };
  }

  const t0 = Date.now();
  const candidates = orderGeminiModelsByHealth(['gemini-3-flash-preview', 'gemini-3.1-flash-lite']);
  let lastError = '';
  for (const model of candidates) {
    try {
      const res = await fetch(
        buildGeminiNativeGenerateUrl(model, apiKey),
        {
          method: 'POST',
          headers: buildGeminiProxyHeaders(apiKey),
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `Search the live web and provide a concise, factual, up-to-date summary with concrete numbers, dates, and official sources for: ${query}`
                  }
                ]
              }
            ],
            tools: [{ google_search: {} }],
            generationConfig: { temperature: 0.1, maxOutputTokens: 2048 }
          }),
          signal: AbortSignal.timeout(25000)
        }
      );

      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        if (res.status === 429 || res.status === 503 || res.status === 404) {
          markGeminiModelCooldown(model, res.status);
        }
        lastError = `${model} HTTP ${res.status}: ${errTxt.slice(0, 200)}`;
        continue;
      }

      const data = await res.json();
      const candidate = data?.candidates?.[0];
      const parts = candidate?.content?.parts || [];
      const answer = parts.map((p: any) => p.text || '').join('\n').trim();

      const chunks = candidate?.groundingMetadata?.groundingChunks || [];
      const citations: Array<{ title: string; url: string }> = [];
      const seen = new Set<string>();
      for (const ch of chunks) {
        const url = ch?.web?.uri;
        const title = ch?.web?.title || url;
        if (url && !seen.has(url)) {
          seen.add(url);
          citations.push({ title, url });
        }
      }

      const usage = data?.usageMetadata;
      TokenTracker.record({
        provider: 'gemini',
        model,
        inputTokens: usage?.promptTokenCount ?? estimateTokens(query),
        outputTokens: usage?.candidatesTokenCount ?? estimateTokens(answer),
        promptText: `[GoogleSearch] ${query}`,
        responseText: answer.slice(0, 120),
        source: 'Tool.search_web(GoogleSearch)',
        category: 'agentic',
        success: true,
        latencyMs: Date.now() - t0
      });

      return { success: true, answer, citations };
    } catch (err: any) {
      lastError = `${model}: ${err?.message || String(err)}`;
    }
  }
  return { success: false, answer: '', citations: [], error: lastError || 'Google Search failed.' };
}

/**
 * 2. Native Image Generation via Gemini (`gemini-3.1-flash-image` / `gemini-3-pro-image`)
 */
export async function geminiGenerateImage(params: {
  prompt: string;
  fileName?: string;
  aspectRatio?: string;
}): Promise<{
  success: boolean;
  savedPath?: string;
  mimeType?: string;
  dataUrl?: string;
  caption?: string;
  modelUsed?: string;
  error?: string;
}> {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    return { success: false, error: 'No Gemini API key configured.' };
  }

  const candidateModels = orderGeminiModelsByHealth([
    'gemini-3.1-flash-image',
    'gemini-2.5-flash-image',
    'gemini-3-pro-image'
  ]);

  let lastErr = '';
  for (const model of candidateModels) {
    const t0 = Date.now();
    try {
      const res = await fetch(
        buildGeminiNativeGenerateUrl(model, apiKey),
        {
          method: 'POST',
          headers: buildGeminiProxyHeaders(apiKey),
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: params.prompt }] }],
            generationConfig: {
              responseModalities: ['IMAGE', 'TEXT'],
              ...(params.aspectRatio ? { imageConfig: { aspectRatio: params.aspectRatio } } : {})
            }
          }),
          signal: AbortSignal.timeout(45000)
        }
      );

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        if (res.status === 429 || res.status === 503 || res.status === 404) {
          markGeminiModelCooldown(model, res.status, res.status === 429 ? 120_000 : undefined);
        }
        lastErr = `${model} HTTP ${res.status}: ${errText.slice(0, 160)}`;
        continue;
      }

      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      let base64Data = '';
      let mimeType = 'image/png';
      let caption = '';

      for (const p of parts) {
        if (p.inlineData?.data) {
          base64Data = p.inlineData.data;
          mimeType = p.inlineData.mimeType || 'image/png';
        } else if (p.text) {
          caption += (caption ? '\n' : '') + p.text;
        }
      }

      if (!base64Data) {
        lastErr = `${model} returned no inline image data.`;
        continue;
      }

      const ext = mimeType.includes('jpeg') || mimeType.includes('jpg') ? 'jpg' : mimeType.includes('webp') ? 'webp' : 'png';
      const safeBase = (params.fileName || `generated_${Date.now()}`)
        .replace(/\.[^.]+$/, '')
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 64);
      const targetRelPath = `AI_GENERATED_DOCS/images/${safeBase}.${ext}`;
      let savedPath = targetRelPath;

      const electron = typeof window !== 'undefined' ? (window as any).electronBridge : null;
      if (electron?.fs?.writeFile) {
        try {
          const wRes = await electron.fs.writeFile({ path: targetRelPath, content: base64Data, encoding: 'base64' });
          if (wRes?.path) savedPath = wRes.path;
        } catch {}
      }

      const dataUrl = `data:${mimeType};base64,${base64Data}`;
      const usage = data?.usageMetadata;
      TokenTracker.record({
        provider: 'gemini',
        model,
        inputTokens: usage?.promptTokenCount ?? estimateTokens(params.prompt),
        outputTokens: usage?.candidatesTokenCount ?? 1024,
        promptText: `[GenerateImage] ${params.prompt}`,
        responseText: `Saved ${savedPath}`,
        source: 'Tool.generate_image',
        category: 'canvas',
        success: true,
        latencyMs: Date.now() - t0
      });

      // Auto-mount generated image directly in the Artifact Viewport & refresh Drive tree
      if (typeof window !== 'undefined') {
        try {
          const { useAttachedDriveStore } = await import('../../store/attachedDriveStore');
          void useAttachedDriveStore.getState().refreshGeneratedDocs();
        } catch {}
        const mdPreview = `# ${safeBase}.${ext}\n\n![${params.prompt.replace(/[[\]]/g, '')}](${dataUrl})\n\n${caption ? `> ${caption}\n\n` : ''}**Saved Path:** \`${savedPath}\`\n**Engine:** \`${model}\``;
        window.dispatchEvent(new CustomEvent('sutraflow:create-canvas', {
          detail: {
            id: savedPath,
            title: `${safeBase}.${ext}`,
            content: mdPreview,
            path: savedPath,
            type: 'document',
            mimeType: 'text/markdown'
          }
        }));
      }

      return {
        success: true,
        savedPath,
        mimeType,
        dataUrl,
        caption,
        modelUsed: model
      };
    } catch (err: any) {
      lastErr = `${model}: ${err?.message || String(err)}`;
    }
  }

  return { success: false, error: lastErr || 'Image generation failed.' };
}

/**
 * 3. Multimodal Vision / Media Analysis via Gemini (`gemini-3-flash-preview`)
 */
export async function geminiAnalyzeMedia(params: {
  base64Data: string;
  mimeType: string;
  question: string;
  label?: string;
}): Promise<{ success: boolean; analysis: string; error?: string }> {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    return { success: false, analysis: '', error: 'No Gemini API key configured.' };
  }

  const t0 = Date.now();
  const candidates = orderGeminiModelsByHealth(['gemini-3-flash-preview', 'gemini-3.1-flash-lite']);
  let lastErr = '';
  for (const model of candidates) {
    try {
      const res = await fetch(
        buildGeminiNativeGenerateUrl(model, apiKey),
        {
          method: 'POST',
          headers: buildGeminiProxyHeaders(apiKey),
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  { inline_data: { mime_type: params.mimeType, data: params.base64Data } },
                  { text: params.question || 'Analyze this image/document thoroughly and extract all key text, layout, numbers, and actionable details.' }
                ]
              }
            ],
            generationConfig: { temperature: 0.15, maxOutputTokens: 4096 }
          }),
          signal: AbortSignal.timeout(35000)
        }
      );

      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        if (res.status === 429 || res.status === 503 || res.status === 404) {
          markGeminiModelCooldown(model, res.status);
        }
        lastErr = `${model} HTTP ${res.status}: ${errTxt.slice(0, 200)}`;
        continue;
      }

      const data = await res.json();
      const analysis = (data?.candidates?.[0]?.content?.parts || [])
        .map((p: any) => p.text || '')
        .join('\n')
        .trim();

      const usage = data?.usageMetadata;
      TokenTracker.record({
        provider: 'gemini',
        model,
        inputTokens: usage?.promptTokenCount ?? 512,
        outputTokens: usage?.candidatesTokenCount ?? estimateTokens(analysis),
        promptText: `[AnalyzeMedia:${params.label || params.mimeType}] ${params.question}`,
        responseText: analysis.slice(0, 120),
        source: 'Tool.analyze_image',
        category: 'agentic',
        success: true,
        latencyMs: Date.now() - t0
      });

      return { success: true, analysis };
    } catch (err: any) {
      lastErr = `${model}: ${err?.message || String(err)}`;
    }
  }
  return { success: false, analysis: '', error: lastErr || 'Media analysis failed.' };
}

/**
 * 4. Video Understanding via Gemini (supports local .mp4/.mov/.webm base64 or video/YouTube URL)
 */
export async function geminiAnalyzeVideo(params: {
  base64Data?: string;
  mimeType?: string;
  videoUrl?: string;
  question: string;
  label?: string;
}): Promise<{ success: boolean; analysis: string; error?: string }> {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    return { success: false, analysis: '', error: 'No Gemini API key configured.' };
  }

  const parts: any[] = [];
  if (params.base64Data) {
    parts.push({
      inline_data: {
        mime_type: params.mimeType || 'video/mp4',
        data: params.base64Data
      }
    });
  } else if (params.videoUrl) {
    parts.push({
      file_data: {
        mime_type: params.mimeType || 'video/mp4',
        file_uri: params.videoUrl
      }
    });
  } else {
    return { success: false, analysis: '', error: 'Provide either a local video path or videoUrl.' };
  }

  parts.push({
    text: params.question || 'Analyze this video chronologically with timestamps, key spoken points, visual events, and action items.'
  });

  const t0 = Date.now();
  const candidates = orderGeminiModelsByHealth(['gemini-3-flash-preview', 'gemini-3.1-flash-lite']);
  let lastErr = '';
  for (const model of candidates) {
    try {
      const res = await fetch(buildGeminiNativeGenerateUrl(model, apiKey), {
        method: 'POST',
        headers: buildGeminiProxyHeaders(apiKey),
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: { temperature: 0.15, maxOutputTokens: 4096 }
        }),
        signal: AbortSignal.timeout(60000)
      });

      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        if (res.status === 429 || res.status === 503 || res.status === 404) {
          markGeminiModelCooldown(model, res.status);
        }
        lastErr = `${model} HTTP ${res.status}: ${errTxt.slice(0, 220)}`;
        continue;
      }

      const data = await res.json();
      const analysis = (data?.candidates?.[0]?.content?.parts || [])
        .map((p: any) => p.text || '')
        .join('\n')
        .trim();

      const usage = data?.usageMetadata;
      TokenTracker.record({
        provider: 'gemini',
        model,
        inputTokens: usage?.promptTokenCount ?? 2048,
        outputTokens: usage?.candidatesTokenCount ?? estimateTokens(analysis),
        promptText: `[AnalyzeVideo:${params.label || params.videoUrl || 'clip'}] ${params.question}`,
        responseText: analysis.slice(0, 120),
        source: 'Tool.analyze_video',
        category: 'agentic',
        success: true,
        latencyMs: Date.now() - t0
      });

      return { success: true, analysis };
    } catch (err: any) {
      lastErr = `${model}: ${err?.message || String(err)}`;
    }
  }
  return { success: false, analysis: '', error: lastErr || 'Video analysis failed.' };
}

/**
 * 5. Video Generation via Google Veo (Gemini API `predictLongRunning`)
 */
export async function geminiGenerateVideo(params: {
  prompt: string;
  aspectRatio?: string;
  durationSeconds?: number;
  fileName?: string;
}): Promise<{ success: boolean; savedPath?: string; modelUsed?: string; error?: string }> {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    return { success: false, error: 'No Gemini API key configured.' };
  }

  const veoModels = ['veo-2.0-generate-001', 'veo-3.0-generate-preview'];
  let lastErr = '';

  for (const model of veoModels) {
    try {
      const startRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:predictLongRunning?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            instances: [{ prompt: params.prompt }],
            parameters: {
              aspectRatio: params.aspectRatio || '16:9',
              durationSeconds: params.durationSeconds || 5
            }
          }),
          signal: AbortSignal.timeout(25000)
        }
      );

      if (!startRes.ok) {
        const errTxt = await startRes.text().catch(() => '');
        lastErr = `${model} HTTP ${startRes.status}: ${errTxt.slice(0, 220)}`;
        continue;
      }

      const opData = await startRes.json();
      const opName: string | undefined = opData?.name;
      if (!opName) {
        lastErr = `${model}: No operation name returned.`;
        continue;
      }

      // Poll up to 90s for video completion
      for (let attempt = 0; attempt < 18; attempt++) {
        await new Promise(r => setTimeout(r, 5000));
        const pollRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/${opName}?key=${encodeURIComponent(apiKey)}`,
          { signal: AbortSignal.timeout(15000) }
        );
        if (!pollRes.ok) continue;
        const pollJson = await pollRes.json();
        if (!pollJson.done) continue;

        if (pollJson.error) {
          lastErr = `${model}: ${pollJson.error.message || JSON.stringify(pollJson.error)}`;
          break;
        }

        const sample =
          pollJson.response?.generateVideoResponse?.generatedSamples?.[0] ||
          pollJson.response?.generatedVideos?.[0];
        const videoUri = sample?.video?.uri || sample?.uri;
        if (!videoUri) {
          return {
            success: true,
            savedPath: `Veo operation completed (${opName}), inspect response in Google AI Studio.`,
            modelUsed: model
          };
        }

        // Download and save via Electron bridge if available
        const dlRes = await fetch(`${videoUri}${videoUri.includes('?') ? '&' : '?'}key=${encodeURIComponent(apiKey)}`);
        const buf = await dlRes.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        const b64 = btoa(bin);

        const safeName = (params.fileName || `sutra_video_${Date.now()}.mp4`).replace(/[^a-zA-Z0-9._-]/g, '_');
        const targetPath = `AI_GENERATED_DOCS/media/${safeName.endsWith('.mp4') ? safeName : `${safeName}.mp4`}`;
        const bridge = typeof window !== 'undefined' ? (window as any).electronBridge : null;
        if (bridge?.fs?.writeFile) {
          await bridge.fs.writeFile({ path: targetPath, content: b64, encoding: 'base64' });
        }
        return { success: true, savedPath: targetPath, modelUsed: model };
      }
    } catch (err: any) {
      lastErr = `${model}: ${err?.message || String(err)}`;
    }
  }

  return { success: false, error: lastErr || 'Video generation failed (ensure Veo is enabled on your Gemini API key).' };
}
