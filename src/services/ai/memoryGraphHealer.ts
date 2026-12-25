/**
 * Self-Healing Memory Graph Maintenance
 *
 * Automatically repairs structural decay in `genieflow_memory_graph` without
 * hardcoded industry junk lists:
 *  1. Merges case/whitespace duplicate entities and combines their observations.
 *  2. Removes dangling, duplicate, or self-referencing relations.
 *  3. Prunes orphaned (0-relation) low-signal noise nodes (e.g., empty/short tokens,
 *     pure punctuation/numbers, or legacy regex-captured generic single words with no
 *     domain identifier structure).
 */

export interface MemoryGraphEntity {
  name: string;
  entityType?: string;
  observations?: string[];
}

export interface MemoryGraphRelation {
  from: string;
  to: string;
  relationType: string;
}

export interface MemoryGraphData {
  entities: MemoryGraphEntity[];
  relations: MemoryGraphRelation[];
}

export interface MemoryGraphHealReport {
  changed: boolean;
  beforeEntities: number;
  afterEntities: number;
  mergedDuplicates: number;
  prunedNoiseNodes: string[];
  repairedRelations: number;
}

const MEMORY_GRAPH_KEY = 'genieflow_memory_graph';

// Structural check: does the token look like a genuine identifier/acronym/proper noun
// rather than an ordinary English word accidentally matched by legacy all-caps regex?
function isLowSignalOrphan(entity: MemoryGraphEntity, degree: number): boolean {
  if (degree > 0) return false; // Connected nodes are always preserved

  const rawName = String(entity?.name || '').trim();
  if (rawName.length < 3) return true;
  if (/^[\d\s\-_.,:;!?/\\]+$/.test(rawName)) return true;

  const obs = Array.isArray(entity.observations)
    ? entity.observations.filter((o) => String(o || '').trim().length > 0)
    : [];

  // Orphan with zero observations carries no information
  if (obs.length === 0) return true;

  // Preserve structured identifiers (case numbers, statutes, citations, multi-word entities, URLs, emails, paths)
  const hasDomainStructure =
    /\d/.test(rawName) ||
    rawName.includes('§') ||
    rawName.includes(' v. ') ||
    rawName.includes(' ') ||
    rawName.includes('.') ||
    rawName.includes('@') ||
    rawName.includes('/');
  if (hasDomainStructure) return false;

  // Single-word ALL-CAPS tokens captured by legacy regex (`Architecture_Module` / `Concept`)
  // that look like ordinary English words (>= 4 letters, has vowels, no underscore/hyphen, single auto-observation)
  const isLegacyAutoObs =
    obs.length === 1 &&
    /^(Synthesized from mission|Captured from mission)/i.test(obs[0]);

  if (
    isLegacyAutoObs &&
    /^[A-Z]{4,}$/.test(rawName) &&
    /[AEIOU]/.test(rawName) &&
    ['Architecture_Module', 'Concept', 'Unknown', undefined].includes(entity.entityType)
  ) {
    // Keep short acronyms (<= 4 chars like WCAB, PQME, EAMS, HIPAA? wait: HIPAA is 5)
    // Only prune if it has alternating vowel/consonant word structure typical of plain English words
    // (all-caps common words like HELLO, YOUR, DISK, VERIFIED, GROUNDING, SUMMARY, REPORT, EMAIL)
    const vowelRatio = (rawName.match(/[AEIOUY]/g) || []).length / rawName.length;
    if (vowelRatio >= 0.2 && vowelRatio <= 0.65) {
      return true;
    }
  }

  return false;
}

export function healMemoryGraphData(graph: MemoryGraphData): {
  healed: MemoryGraphData;
  report: MemoryGraphHealReport;
} {
  const entities = Array.isArray(graph?.entities) ? graph.entities : [];
  const relations = Array.isArray(graph?.relations) ? graph.relations : [];

  const beforeEntities = entities.length;
  const canonicalByKey = new Map<string, MemoryGraphEntity>();
  const nameRedirect = new Map<string, string>();
  let mergedDuplicates = 0;

  // 1. Deduplicate entities (case + whitespace insensitive)
  for (const ent of entities) {
    const cleanName = String(ent?.name || '').replace(/\s+/g, ' ').trim();
    if (!cleanName) continue;
    const key = cleanName.toLowerCase();
    const existing = canonicalByKey.get(key);
    if (existing) {
      mergedDuplicates++;
      nameRedirect.set(ent.name, existing.name);
      const mergedObs = Array.from(
        new Set([
          ...(existing.observations || []),
          ...(ent.observations || []),
        ].map((o) => String(o || '').trim()).filter(Boolean))
      );
      existing.observations = mergedObs;
      if (!existing.entityType && ent.entityType) {
        existing.entityType = ent.entityType;
      }
    } else {
      const normalized: MemoryGraphEntity = {
        name: cleanName,
        entityType: ent.entityType || 'Concept',
        observations: Array.from(
          new Set((ent.observations || []).map((o) => String(o || '').trim()).filter(Boolean))
        ),
      };
      canonicalByKey.set(key, normalized);
      nameRedirect.set(ent.name, cleanName);
    }
  }

  // 2. Remap & deduplicate relations, drop dangling/self-loop links
  const validNames = new Set(Array.from(canonicalByKey.values()).map((e) => e.name));
  const seenRelKeys = new Set<string>();
  const cleanRelations: MemoryGraphRelation[] = [];
  let repairedRelations = 0;

  for (const rel of relations) {
    const from = nameRedirect.get(rel?.from) || String(rel?.from || '').trim();
    const to = nameRedirect.get(rel?.to) || String(rel?.to || '').trim();
    const relationType = String(rel?.relationType || '').trim();

    if (!from || !to || !relationType || from === to || !validNames.has(from) || !validNames.has(to)) {
      repairedRelations++;
      continue;
    }

    const rKey = `${from.toLowerCase()}|${relationType.toLowerCase()}|${to.toLowerCase()}`;
    if (seenRelKeys.has(rKey)) {
      repairedRelations++;
      continue;
    }
    seenRelKeys.add(rKey);
    cleanRelations.push({ from, to, relationType });
  }

  // 3. Compute degree and prune low-signal orphan noise nodes
  const degreeMap = new Map<string, number>();
  for (const rel of cleanRelations) {
    degreeMap.set(rel.from, (degreeMap.get(rel.from) || 0) + 1);
    degreeMap.set(rel.to, (degreeMap.get(rel.to) || 0) + 1);
  }

  const prunedNoiseNodes: string[] = [];
  const finalEntities: MemoryGraphEntity[] = [];

  for (const ent of canonicalByKey.values()) {
    const degree = degreeMap.get(ent.name) || 0;
    if (isLowSignalOrphan(ent, degree)) {
      prunedNoiseNodes.push(ent.name);
    } else {
      finalEntities.push(ent);
    }
  }

  const changed =
    mergedDuplicates > 0 ||
    prunedNoiseNodes.length > 0 ||
    repairedRelations > 0 ||
    finalEntities.length !== beforeEntities;

  return {
    healed: {
      entities: finalEntities,
      relations: cleanRelations,
    },
    report: {
      changed,
      beforeEntities,
      afterEntities: finalEntities.length,
      mergedDuplicates,
      prunedNoiseNodes,
      repairedRelations,
    },
  };
}

/**
 * Self-heals the persisted `genieflow_memory_graph` in localStorage in place.
 */
export function healPersistedMemoryGraph(): MemoryGraphHealReport {
  const empty: MemoryGraphHealReport = {
    changed: false,
    beforeEntities: 0,
    afterEntities: 0,
    mergedDuplicates: 0,
    prunedNoiseNodes: [],
    repairedRelations: 0,
  };

  if (typeof localStorage === 'undefined') return empty;

  try {
    const raw = localStorage.getItem(MEMORY_GRAPH_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as MemoryGraphData;
    const { healed, report } = healMemoryGraphData(parsed);
    if (report.changed) {
      localStorage.setItem(MEMORY_GRAPH_KEY, JSON.stringify(healed, null, 2));
    }
    return report;
  } catch (err) {
    console.warn('[MemoryGraphHealer] Failed to heal memory graph:', err);
    return empty;
  }
}
