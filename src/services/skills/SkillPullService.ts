/**
 * Pull & Search Skills Service
 * ----------------------------
 * Lets users search curated skills.sh + NVIDIA Build skills/blueprints,
 * pull any raw SKILL.md or GitHub/skills.sh slug, customize its Markdown,
 * and install it directly into their active Brain's `.agents/skills/` folder.
 */

import { sovereignFs } from '../fs/sovereignFsBridge';
import { skillRegistry } from '../../cortex/SkillRegistry';
import {
  NVIDIA_AGENTIC_SKILLS,
  NVIDIA_AGENT_BLUEPRINTS,
} from '../../cortex/nvidia/nvidiaEcosystemRegistry';

export type PullableSkillSource =
  | 'skills.sh'
  | 'nvidia-build'
  | 'nvidia-blueprint'
  | 'github-url';

export interface PullableSkill {
  id: string;
  slug: string;
  name: string;
  source: PullableSkillSource;
  category: string;
  description: string;
  tags: string[];
  sourceUrl?: string;
  markdownContent: string;
}

const CURATED_SKILLS_SH_CATALOG: PullableSkill[] = [
  {
    id: 'skillssh-pdf-extract',
    slug: 'pdf-structured-extract',
    name: 'PDF & Document Structured Extractor',
    source: 'skills.sh',
    category: 'Documents',
    description:
      'Extract tables, dates, key entities, and verbatim citations from long PDFs into clean Markdown.',
    tags: ['pdf', 'ocr', 'extract', 'tables', 'documents'],
    sourceUrl: 'https://www.skills.sh/',
    markdownContent: `---
name: pdf-structured-extract
description: Extract tables, dates, key entities, and verbatim citations from PDFs into structured Markdown.
version: 1.0.0
source: skills.sh
---

# PDF & Document Structured Extractor

## When to Use
Use this skill whenever the user drops a multi-page PDF, scan, invoice pack, report, or contract into their Brain and needs structured tables, dates, or verbatim excerpts.

## Execution Steps
1. **Inventory Source Pages:** Identify document title, author/issuer, date, and page count before summarizing.
2. **Extract Verbatim Facts:** Capture exact numbers, dates, dollar figures, and quoted clauses with page citations.
3. **Structure Output:** Produce a clean Markdown table plus a concise executive summary inside \`02_OUTPUT/\`.
4. **Flag Missing Data:** Never guess illegible or missing values — mark them explicitly for human review.
`
  },
  {
    id: 'skillssh-research-synthesizer',
    slug: 'deep-research-synthesizer',
    name: 'Deep Research & Citation Synthesizer',
    source: 'skills.sh',
    category: 'Research',
    description:
      'Synthesize multi-source research, compare competing claims, and output cited decision briefs.',
    tags: ['research', 'synthesis', 'citations', 'brief', 'analysis'],
    sourceUrl: 'https://www.skills.sh/',
    markdownContent: `---
name: deep-research-synthesizer
description: Synthesize multi-source research into structured, source-cited decision briefs.
version: 1.0.0
source: skills.sh
---

# Deep Research & Citation Synthesizer

## Objective
Turn scattered notes, articles, reports, and files into an authoritative, source-grounded brief.

## Execution Steps
1. **Source Audit:** List all primary and secondary sources reviewed.
2. **Cross-Reference Findings:** Group agreements, contradictions, and open gaps.
3. **Decision Matrix:** Present clear trade-offs, risks, and recommended next steps.
4. **Save Artifact:** Store the final Markdown brief in \`02_OUTPUT/\` and offer to index key facts in the Brain manifest.
`
  },
  {
    id: 'skillssh-financial-audit',
    slug: 'financial-ledger-auditor',
    name: 'Financial Ledger & Variance Auditor',
    source: 'skills.sh',
    category: 'Finance',
    description:
      'Audit line-item invoices, billing ledgers, and spreadsheets for discrepancies, duplicates, and totals.',
    tags: ['finance', 'audit', 'ledger', 'invoices', 'billing', 'excel'],
    sourceUrl: 'https://www.skills.sh/',
    markdownContent: `---
name: financial-ledger-auditor
description: Audit line-item billing ledgers and invoices for discrepancies, duplicates, and exact totals.
version: 1.0.0
source: skills.sh
---

# Financial Ledger & Variance Auditor

## Objective
Reconcile itemized invoices, statements, and ledgers with zero mental-math errors.

## Execution Steps
1. **Normalize Line Items:** Extract Date, Description/Code, Billed Amount, Paid Amount, and Balance Due.
2. **Deterministic Math:** Compute all subtotals, interest, penalties, and variances programmatically.
3. **Flag Anomalies:** Highlight duplicate charges, missing credits, or rate mismatches in a Variance Table.
4. **Export Ledger:** Save the reconciled Markdown ledger to \`02_OUTPUT/\`.
`
  },
  {
    id: 'skillssh-contract-redline',
    slug: 'contract-risk-redliner',
    name: 'Contract & Agreement Risk Redliner',
    source: 'skills.sh',
    category: 'Operations',
    description:
      'Review agreements clause-by-clause, flag liability/renewal traps, and draft balanced redline language.',
    tags: ['contract', 'redline', 'compliance', 'risk', 'review'],
    sourceUrl: 'https://www.skills.sh/',
    markdownContent: `---
name: contract-risk-redliner
description: Review contracts clause-by-clause, flag commercial risks, and draft balanced redlines.
version: 1.0.0
source: skills.sh
---

# Contract & Agreement Risk Redliner

## Execution Steps
1. **Risk Scan:** Check Indemnity, Limitation of Liability, Auto-Renewal, IP Ownership, Termination, and Payment Terms.
2. **Severity Matrix:** Rate each issue High / Medium / Low with exact section references.
3. **Proposed Redlines:** Provide verbatim replacement wording ready to paste into the agreement.
4. **Human Review Notice:** Flag that outputs are preliminary analytical drafts requiring qualified practitioner review.
`
  },
  {
    id: 'skillssh-sop-playbook',
    slug: 'sop-workflow-architect',
    name: 'SOP & Repeatable Playbook Architect',
    source: 'skills.sh',
    category: 'Operations',
    description:
      'Turn raw notes or transcripts into crisp, step-by-step Standard Operating Procedures and checklists.',
    tags: ['sop', 'playbook', 'workflow', 'operations', 'checklist'],
    sourceUrl: 'https://www.skills.sh/',
    markdownContent: `---
name: sop-workflow-architect
description: Convert raw processes into repeatable Standard Operating Procedures and checklists.
version: 1.0.0
source: skills.sh
---

# SOP & Repeatable Playbook Architect

## Execution Steps
1. **Define Trigger & Owner:** Clarify what starts the process, who owns it, and what "done" looks like.
2. **Atomic Steps:** Break execution into numbered, unambiguous actions with verification gates.
3. **Exception Handling:** Document the top 3 failure modes and exact recovery paths.
4. **Persist to Brain:** Save into \`03_PLAYBOOKS/\` so future sessions reuse it automatically.
`
  },
  {
    id: 'skillssh-code-reviewer',
    slug: 'code-architecture-auditor',
    name: 'Code Architecture & Security Reviewer',
    source: 'skills.sh',
    category: 'Engineering',
    description:
      'Audit TypeScript/Python modules for bugs, bottlenecks, security holes, and modularity.',
    tags: ['code', 'review', 'typescript', 'python', 'security', 'performance'],
    sourceUrl: 'https://www.skills.sh/',
    markdownContent: `---
name: code-architecture-auditor
description: Audit codebases for correctness, security, performance bottlenecks, and modularity.
version: 1.0.0
source: skills.sh
---

# Code Architecture & Security Reviewer

## Execution Steps
1. **Correctness & Edge Cases:** Check null handling, race conditions, and silent error swallowing.
2. **Security & Privacy:** Verify zero secrets in source, safe shell/SQL inputs, and strict data isolation.
3. **Performance:** Flag N+1 loops, blocking I/O, unindexed queries, and oversized bundles.
4. **Actionable Patches:** Cite exact file paths and line numbers with minimal, tested fixes.
`
  }
];

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'custom-skill'
  );
}

export function getPullableSkillCatalog(): PullableSkill[] {
  const nvidiaSkills: PullableSkill[] = NVIDIA_AGENTIC_SKILLS.map((sk) => ({
    id: `nvidia-${sk.id}`,
    slug: slugify(sk.id),
    name: sk.name,
    source: 'nvidia-build',
    category: sk.subcategory || sk.category,
    description: sk.description,
    tags: [...(sk.tags || []), sk.category, 'nvidia'],
    sourceUrl: sk.docsUrl,
    markdownContent: `---
name: ${slugify(sk.id)}
description: ${sk.description.replace(/\r?\n/g, ' ')}
version: 1.0.0
source: nvidia-build
docs_url: ${sk.docsUrl}
---

# ${sk.name}

${sk.description}

## Core Capabilities
${sk.capabilities.map((c) => `- ${c}`).join('\n')}

## Integration Method
- **Mode:** \`${sk.integrationMethod}\`
- **Reference:** ${sk.docsUrl}

## Adaptation Notes for This Brain
Customize these steps to bind this NVIDIA capability to your local files, tools, and Zero-PHI rules.
`
  }));

  const nvidiaBlueprints: PullableSkill[] = NVIDIA_AGENT_BLUEPRINTS.map((bp) => ({
    id: `blueprint-${bp.id}`,
    slug: slugify(bp.id),
    name: bp.title,
    source: 'nvidia-blueprint',
    category: bp.category,
    description: bp.purpose,
    tags: [bp.category, 'blueprint', 'nvidia', ...(bp.nimDependencies || [])],
    sourceUrl: bp.docsUrl,
    markdownContent: `---
name: ${slugify(bp.id)}
description: ${bp.purpose.replace(/\r?\n/g, ' ')}
version: 1.0.0
source: nvidia-blueprint
docs_url: ${bp.docsUrl}
---

# ${bp.title}

${bp.purpose}

## Key Components
${bp.keyComponents.map((c) => `- ${c}`).join('\n')}

## NIM Dependencies
${bp.nimDependencies.map((d) => `- \`${d}\``).join('\n')}

## Customizing for Your Brain
Adapt the pipeline stages above to match your Brain's \`BUSINESS.md\`, \`AGENTS.md\`, and \`RULES.md\`.
`
  }));

  return [...CURATED_SKILLS_SH_CATALOG, ...nvidiaSkills, ...nvidiaBlueprints];
}

export function searchPullableSkills(
  query: string,
  sourceFilter: 'all' | PullableSkillSource = 'all'
): PullableSkill[] {
  const catalog = getPullableSkillCatalog();
  const q = query.trim().toLowerCase();

  return catalog.filter((item) => {
    if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
    if (!q) return true;
    const haystack = [
      item.name,
      item.slug,
      item.category,
      item.description,
      item.source,
      ...item.tags
    ]
      .join(' ')
      .toLowerCase();
    return q.split(/\s+/).every((token) => haystack.includes(token));
  });
}

function buildCandidateRawUrls(rawInput: string): { urls: string[]; guessedSlug: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) return { urls: [], guessedSlug: 'imported-skill' };

  // Direct GitHub blob URL -> raw.githubusercontent.com
  if (/^https?:\/\/github\.com\//i.test(trimmed)) {
    const rawUrl = trimmed
      .replace(/^https?:\/\/github\.com\//i, 'https://raw.githubusercontent.com/')
      .replace('/blob/', '/');
    const slug = slugify(trimmed.split('/').filter(Boolean).slice(-2, -1)[0] || 'github-skill');
    if (rawUrl.toLowerCase().endsWith('.md')) {
      return { urls: [rawUrl], guessedSlug: slug };
    }
    const clean = rawUrl.replace(/\/+$/, '');
    return {
      urls: [`${clean}/main/SKILL.md`, `${clean}/master/SKILL.md`],
      guessedSlug: slugify(trimmed.split('/').filter(Boolean).pop() || 'github-skill')
    };
  }

  // Direct HTTPS URL
  if (/^https?:\/\//i.test(trimmed)) {
    const parts = trimmed.split('/').filter(Boolean);
    const tail = parts[parts.length - 1]?.toLowerCase() === 'skill.md'
      ? parts[parts.length - 2]
      : parts[parts.length - 1]?.replace(/\.md$/i, '');
    return { urls: [trimmed], guessedSlug: slugify(tail || 'imported-skill') };
  }

  // skills.sh or GitHub shorthand: owner/repo or owner/repo/path/to/skill
  const cleanSlug = trimmed.replace(/^npx\s+skills\s+add\s+/i, '').trim();
  const segments = cleanSlug.split('/').filter(Boolean);
  if (segments.length === 2) {
    const [owner, repo] = segments;
    return {
      urls: [
        `https://raw.githubusercontent.com/${owner}/${repo}/main/SKILL.md`,
        `https://raw.githubusercontent.com/${owner}/${repo}/master/SKILL.md`,
        `https://raw.githubusercontent.com/${owner}/${repo}/main/skills/${repo}/SKILL.md`
      ],
      guessedSlug: slugify(repo)
    };
  }
  if (segments.length > 2) {
    const [owner, repo, ...rest] = segments;
    const subPath = rest.join('/').replace(/\/SKILL\.md$/i, '');
    const leaf = rest[rest.length - 1]?.replace(/\.md$/i, '') || repo;
    return {
      urls: [
        `https://raw.githubusercontent.com/${owner}/${repo}/main/${subPath}/SKILL.md`,
        `https://raw.githubusercontent.com/${owner}/${repo}/master/${subPath}/SKILL.md`
      ],
      guessedSlug: slugify(leaf)
    };
  }

  return { urls: [], guessedSlug: slugify(trimmed) };
}

export async function pullSkillFromUrlOrSlug(input: string): Promise<{
  success: boolean;
  skill?: PullableSkill;
  error?: string;
}> {
  const { urls, guessedSlug } = buildCandidateRawUrls(input);
  if (urls.length === 0) {
    return {
      success: false,
      error: 'Enter a valid GitHub repo (owner/repo), skills.sh path, or raw SKILL.md HTTPS URL.'
    };
  }

  for (const url of urls) {
    try {
      const resp = await fetch(url);
      if (!resp.ok) continue;
      const text = (await resp.text()).trim();
      if (!text || text.startsWith('<!DOCTYPE') || text.startsWith('<html')) continue;

      const hasFrontmatter = text.startsWith('---');
      const nameMatch = text.match(/^name:\s*(.+)$/m);
      const descMatch = text.match(/^description:\s*(.+)$/m);
      const headingMatch = text.match(/^#\s+(.+)$/m);

      const name = (nameMatch?.[1] || headingMatch?.[1] || guessedSlug)
        .replace(/^['"]|['"]$/g, '')
        .trim();
      const slug = slugify(nameMatch?.[1] || guessedSlug);
      const description = (
        descMatch?.[1] || `Imported SKILL.md from ${input.trim()}`
      )
        .replace(/^['"]|['"]$/g, '')
        .trim();

      const normalizedMarkdown = hasFrontmatter
        ? text
        : `---\nname: ${slug}\ndescription: ${description}\nversion: 1.0.0\nsource: ${url}\n---\n\n${text}\n`;

      return {
        success: true,
        skill: {
          id: `remote-${slug}-${Date.now()}`,
          slug,
          name,
          source: 'github-url',
          category: 'Imported',
          description,
          tags: ['imported', 'skills.sh'],
          sourceUrl: url,
          markdownContent: normalizedMarkdown
        }
      };
    } catch {
      // try next candidate URL
    }
  }

  return {
    success: false,
    error: `Could not fetch SKILL.md from "${input}". Try pasting the direct raw GitHub URL to SKILL.md.`
  };
}

export function resolveActiveBrainRoot(): string {
  try {
    const rawVault = localStorage.getItem('sutraflow_active_memory_vault_v1');
    if (rawVault) {
      const parsed = JSON.parse(rawVault);
      if (parsed?.rootPath) return parsed.rootPath;
    }
    const rawRoots = localStorage.getItem('sutraflow_active_brain_roots_v1');
    if (rawRoots) {
      const roots = JSON.parse(rawRoots);
      if (Array.isArray(roots) && roots.length > 0) {
        return roots[roots.length - 1];
      }
    }
    const activeEmail = localStorage.getItem('sutraflow_active_account_email');
    if (activeEmail && activeEmail !== 'operator@sutraflow.local') {
      const safeEmail = activeEmail.replace(/[^a-zA-Z0-9_.-]/g, '_');
      return `AI_GENERATED_DOCS/users/${safeEmail}/My_Brain`;
    }
  } catch {
    // ignore storage read issues
  }
  return 'AI_GENERATED_DOCS/My_Brain';
}

export async function installSkillToActiveBrain(
  skill: PullableSkill,
  customMarkdown?: string
): Promise<{
  success: boolean;
  installedPath?: string;
  brainRoot?: string;
  error?: string;
}> {
  const brainRoot = resolveActiveBrainRoot().replace(/[\\/]+$/, '');
  const sep = brainRoot.includes('\\') ? '\\' : '/';
  const slug = slugify(skill.slug || skill.name);
  const skillDir = `${brainRoot}${sep}.agents${sep}skills${sep}${slug}`;
  const skillFilePath = `${skillDir}${sep}SKILL.md`;
  const content = (customMarkdown ?? skill.markdownContent).trim() + '\n';

  try {
    await sovereignFs.mkdir({ path: skillDir });
    const writeRes = await sovereignFs.writeFile({ path: skillFilePath, content });
    if (!writeRes?.success) {
      return {
        success: false,
        error: writeRes?.error || 'Could not write SKILL.md to active Brain.'
      };
    }

    skillRegistry.registerBrainPath(brainRoot);
    await skillRegistry.discover(true);

    return {
      success: true,
      installedPath: skillFilePath,
      brainRoot
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || String(err)
    };
  }
}
