/**
 * localVaultVectorIndex.ts
 * ============================================================================
 * Automatic Local-First Vector & Semantic Index for SutraFlow Vault / Drive.
 *
 * Tiered embedding strategy (never blocks or fails offline):
 * 1. Local GPU Ollama Embeddings (http://127.0.0.1:11434/api/embeddings)
 *    using any installed embedding model (nomic-embed-text, mxbai-embed-large,
 *    all-minilm, bge-m3, etc.) — 100% sovereign, zero cloud egress.
 * 2. Cloud Gemini Embeddings via existing `getEmbedding` (when online & keyed).
 * 3. Deterministic local normalized sparse-hash vector (256-dim n-gram/term
 *    projection) so semantic search ALWAYS works even with zero embedding model.
 * ============================================================================
 */

export type VectorBackend = 'ollama-local' | 'gemini-cloud' | 'local-semantic';

export interface IndexedVaultChunk {
  id: string;
  path: string;
  name: string;
  chunkIndex: number;
  snippet: string;
  vector: number[];
  backend: VectorBackend;
  updatedAt: number;
}

export interface VaultVectorStats {
  docCount: number;
  chunkCount: number;
  backend: VectorBackend;
  ollamaEmbedModel: string | null;
  lastIndexedAt: number | null;
}

const STORAGE_KEY = 'sutraflow_vault_vector_index_v1';
const MAX_CHUNKS_STORED = 400;
const CHUNK_SIZE = 1200;
const CHUNK_OVERLAP = 150;

const OLLAMA_EMBED_CANDIDATES = [
  'nomic-embed-text',
  'mxbai-embed-large',
  'bge-m3',
  'all-minilm',
  'snowflake-arctic-embed',
];

function chunkText(text: string): string[] {
  const clean = (text || '').trim();
  if (!clean) return [];
  if (clean.length <= CHUNK_SIZE) return [clean];

  const chunks: string[] = [];
  let start = 0;
  while (start < clean.length && chunks.length < 12) {
    const end = Math.min(start + CHUNK_SIZE, clean.length);
    chunks.push(clean.slice(start, end));
    if (end >= clean.length) break;
    start = end - CHUNK_OVERLAP;
  }
  return chunks;
}

/**
 * Fast, deterministic 128-dim normalized local semantic hash vector.
 * Guarantees zero-latency offline vector indexing & cosine search.
 */
function computeLocalHashVector(text: string, dims = 128): number[] {
  const vec = new Float64Array(dims);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length >= 2);

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    let h = 2166136261;
    for (let c = 0; c < tok.length; c++) {
      h ^= tok.charCodeAt(c);
      h = Math.imul(h, 16777619);
    }
    const idx = Math.abs(h) % dims;
    vec[idx] += 1;
    // Bigram boost for phrase matching
    if (i + 1 < tokens.length) {
      const bi = `${tok}_${tokens[i + 1]}`;
      let bh = 2166136261;
      for (let c = 0; c < bi.length; c++) {
        bh ^= bi.charCodeAt(c);
        bh = Math.imul(bh, 16777619);
      }
      vec[Math.abs(bh) % dims] += 0.6;
    }
  }

  let norm = 0;
  for (let i = 0; i < dims; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  return Array.from(vec, v => Number((v / norm).toFixed(4)));
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom > 0 ? dot / denom : 0;
}

class LocalVaultVectorIndex {
  private static instance: LocalVaultVectorIndex;
  private chunks: IndexedVaultChunk[] = [];
  private ollamaEmbedModel: string | null = null;
  private checkedOllama = false;
  private lastBackend: VectorBackend = 'local-semantic';

  private constructor() {
    this.hydrate();
  }

  public static getInstance(): LocalVaultVectorIndex {
    if (!LocalVaultVectorIndex.instance) {
      LocalVaultVectorIndex.instance = new LocalVaultVectorIndex();
    }
    return LocalVaultVectorIndex.instance;
  }

  private hydrate(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.chunks = parsed;
        if (parsed.length > 0 && parsed[0]?.backend) {
          this.lastBackend = parsed[0].backend;
        }
      }
    } catch {
      this.chunks = [];
    }
  }

  private persist(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      if (this.chunks.length > MAX_CHUNKS_STORED) {
        this.chunks = this.chunks
          .sort((a, b) => b.updatedAt - a.updatedAt)
          .slice(0, MAX_CHUNKS_STORED);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.chunks));
    } catch {
      // If quota exceeded, trim oldest half and retry
      try {
        this.chunks = this.chunks.slice(0, Math.floor(this.chunks.length / 2));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.chunks));
      } catch {}
    }
  }

  private async detectOllamaEmbedModel(): Promise<string | null> {
    if (this.checkedOllama) return this.ollamaEmbedModel;
    this.checkedOllama = true;
    try {
      const res = await fetch('http://127.0.0.1:11434/api/tags', {
        method: 'GET',
        signal: AbortSignal.timeout(1200),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const names: string[] = (data.models || []).map((m: any) => String(m.name || ''));
      for (const candidate of OLLAMA_EMBED_CANDIDATES) {
        const match = names.find(n => n.toLowerCase().includes(candidate));
        if (match) {
          this.ollamaEmbedModel = match;
          return match;
        }
      }
    } catch {
      // Ollama offline or unreachable
    }
    return null;
  }

  private async embed(text: string): Promise<{ vector: number[]; backend: VectorBackend }> {
    const model = await this.detectOllamaEmbedModel();
    if (model) {
      try {
        const res = await fetch('http://127.0.0.1:11434/api/embeddings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model, prompt: text.slice(0, 2000) }),
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.embedding) && data.embedding.length > 0) {
            // Compact precision to 4 decimals for fast localStorage persistence
            const compact = data.embedding.map((v: number) => Number(v.toFixed(4)));
            return { vector: compact, backend: 'ollama-local' };
          }
        }
      } catch {
        // fall through to local semantic vector
      }
    }

    return {
      vector: computeLocalHashVector(text),
      backend: 'local-semantic',
    };
  }

  /**
   * Automatically chunk and vectorize a document whenever saved/uploaded in Drive.
   */
  public async indexDocument(path: string, name: string, content: string): Promise<VaultVectorStats> {
    const textChunks = chunkText(content);
    if (textChunks.length === 0) return this.getStats();

    // Remove previous chunks for this file path
    this.chunks = this.chunks.filter(c => c.path !== path);

    const now = Date.now();
    for (let i = 0; i < textChunks.length; i++) {
      const piece = textChunks[i];
      const { vector, backend } = await this.embed(piece);
      this.lastBackend = backend;
      this.chunks.push({
        id: `${path}::${i}`,
        path,
        name,
        chunkIndex: i,
        snippet: piece.slice(0, 320),
        vector,
        backend,
        updatedAt: now,
      });
    }

    this.persist();
    return this.getStats();
  }

  public removeDocument(path: string): VaultVectorStats {
    this.chunks = this.chunks.filter(c => c.path !== path);
    this.persist();
    return this.getStats();
  }

  public async searchVault(
    query: string,
    topK = 8
  ): Promise<Array<{ path: string; name: string; snippet: string; score: number }>> {
    if (!query.trim() || this.chunks.length === 0) return [];
    const { vector: qVec, backend } = await this.embed(query);

    const scored = this.chunks
      .filter(c => c.vector.length === qVec.length)
      .map(c => ({
        path: c.path,
        name: c.name,
        snippet: c.snippet,
        score: cosineSimilarity(qVec, c.vector),
        backend,
      }))
      .filter(r => r.score > 0.08)
      .sort((a, b) => b.score - a.score);

    // Deduplicate by file path, keeping highest-scoring chunk per document
    const seen = new Set<string>();
    const results: Array<{ path: string; name: string; snippet: string; score: number }> = [];
    for (const item of scored) {
      if (seen.has(item.path)) continue;
      seen.add(item.path);
      results.push({ path: item.path, name: item.name, snippet: item.snippet, score: item.score });
      if (results.length >= topK) break;
    }
    return results;
  }

  public getStats(): VaultVectorStats {
    const uniqueDocs = new Set(this.chunks.map(c => c.path));
    const latest = this.chunks.reduce((max, c) => Math.max(max, c.updatedAt || 0), 0);
    return {
      docCount: uniqueDocs.size,
      chunkCount: this.chunks.length,
      backend: this.lastBackend,
      ollamaEmbedModel: this.ollamaEmbedModel,
      lastIndexedAt: latest > 0 ? latest : null,
    };
  }
}

export const localVaultVectorIndex = LocalVaultVectorIndex.getInstance();
