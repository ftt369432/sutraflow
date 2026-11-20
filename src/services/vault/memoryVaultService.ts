import { sovereignFs } from '../fs/sovereignFsBridge';
import { useAttachedDriveStore } from '../../store/attachedDriveStore';
import { skillRegistry } from '../../cortex/SkillRegistry';

export type MemoryVaultTrackId = 'student' | 'coding' | 'legal' | 'medical' | 'business';

export interface MemoryVaultTrack {
  id: MemoryVaultTrackId;
  title: string;
  badge: string;
  tagline: string;
  description: string;
  folders: string[];
  starterPlaybookName: string;
  starterPlaybookTitle: string;
  starterPlaybookContent: string;
  kickoffPrompt: string;
}

export interface ActiveMemoryVault {
  vaultName: string;
  userName: string;
  rootPath: string;
  trackId: MemoryVaultTrackId;
  primaryGoal: string;
  createdAt: string;
  manifestPath: string;
  dashboardPath: string;
}

const STORAGE_KEY = 'sutraflow_active_memory_vault_v1';

export const MEMORY_VAULT_TRACKS: MemoryVaultTrack[] = [
  {
    id: 'coding',
    title: 'Software, AI & App Builder',
    badge: 'Coder / Architect',
    tagline: 'Build apps, MCP servers, dashboards & enforce ConstantPrompt rules.',
    description: 'Organizes architecture RFCs, sandbox apps, reusable skills/MCPs, and enforces 500-line modularity & prove-it-works gates.',
    folders: [
      '00_INBOX',
      '01_PROJECTS',
      '01_SANDBOX_APPS',
      '02_OUTPUT',
      '03_PLAYBOOKS',
      '04_DASHBOARDS',
      '05_SKILLS_AND_MCP'
    ],
    starterPlaybookName: 'APP_AND_MCP_BUILDER_PLAYBOOK.md',
    starterPlaybookTitle: 'Full-Stack App & MCP Builder Playbook',
    starterPlaybookContent: `# 🛠️ PLAYBOOK: FULL-STACK APP & MCP BUILDER

## 1. Objective
Transform any product specification, API doc, or dataset in \`00_INBOX/\` into a modular, verified application or MCP tool inside \`01_PROJECTS/\` and \`02_OUTPUT/\`.

## 2. ConstantPrompt Execution Steps
1. **Decompose Architecture:** Create a <300-line blueprint before writing code.
2. **Enforce Modularity:** Keep every component, hook, and service under 500 lines.
3. **Zero Placeholders:** Every button, handler, and MCP tool must execute real logic.
4. **Prove-It-Works Gate:** Run typechecks and builds before marking complete.
5. **Update Vault Manifest:** Ask user if new reusable skills or patterns should be indexed in \`VAULT_MANIFEST.md\`.
`,
    kickoffPrompt: 'Read my newly unpacked VAULT_MANIFEST.md and CONSTANTPROMPT.md. Help me architect my first project or custom MCP tool, and ask me what I want to save into my Memory Vault.'
  },
  {
    id: 'student',
    title: 'Student, Study & Research Brain',
    badge: 'Academic / Trade Study',
    tagline: 'Save textbooks, syllabi & notes; cross-reference & build study dashboards.',
    description: 'Turns textbooks, PDFs, lectures, and trade manuals into structured study guides, quizzes, flashcards, and visual concept maps.',
    folders: [
      '00_INBOX',
      '01_COURSES_AND_MODULES',
      '01_TEXTBOOKS_AND_REFS',
      '02_STUDY_GUIDES_OUTPUT',
      '03_PLAYBOOKS',
      '04_DASHBOARDS'
    ],
    starterPlaybookName: 'TEXTBOOK_AND_STUDY_SYNTHESIS_PLAYBOOK.md',
    starterPlaybookTitle: 'Textbook Cross-Reference & Mastery Playbook',
    starterPlaybookContent: `# 🎓 PLAYBOOK: TEXTBOOK & RESEARCH SYNTHESIS

## 1. Objective
Ingest textbooks, lecture notes, or trade manuals from \`00_INBOX/\` and synthesize structured study guides, active-recall quizzes, and interactive HTML dashboards.

## 2. Execution Steps
1. **Extract Core Concepts:** Identify definitions, formulas, and key frameworks with exact page/section citations.
2. **Cross-Reference Sources:** Compare multiple chapters or papers to highlight connections and contradictions.
3. **Generate Mastery Deliverables:** Output clean Markdown study sheets into \`02_STUDY_GUIDES_OUTPUT/\` and interactive review dashboards into \`04_DASHBOARDS/\`.
4. **Opt-In Brain Growth:** Offer to save key reference summaries into \`01_TEXTBOOKS_AND_REFS/\` and index them in \`VAULT_MANIFEST.md\`.
`,
    kickoffPrompt: 'My Student & Research Memory Vault is ready. Interview me about the courses, subjects, or trades I am studying so we can set up my first study module and interactive mastery dashboard.'
  },
  {
    id: 'legal',
    title: 'Legal Practice & Case Intelligence',
    badge: 'Attorney / Legal Ops',
    tagline: 'Organize case vaults, statutes, verbatim authorities & timelines.',
    description: 'Maintains isolated matter fact files, cross-references depositions and records, and enforces verbatim citation verification.',
    folders: [
      '00_INBOX',
      '01_MATTERS',
      '01_STATUTES_AND_PRECEDENTS',
      '02_OUTPUT_PLEADINGS',
      '03_PLAYBOOKS',
      '04_DASHBOARDS'
    ],
    starterPlaybookName: 'CASE_FACT_AND_CROSS_REF_PLAYBOOK.md',
    starterPlaybookTitle: 'Forensic Case Audit & Cross-Reference Playbook',
    starterPlaybookContent: `# ⚖️ PLAYBOOK: FORENSIC CASE AUDIT & CROSS-REFERENCE

## 1. Objective
Maintain an isolated, ground-truth \`CASE_FACTS.md\` per matter in \`01_MATTERS/\` and cross-reference evidentiary records with zero fabrication.

## 2. Execution Steps
1. **Source Verification:** Audit every date, party, and factual claim directly against primary documents in \`00_INBOX/\`.
2. **Verbatim Authorities Only:** Never paraphrase statutory or case law quotes; flag any missing authority.
3. **Chronological Ledger & Dashboard:** Build a complete timeline and discrepancy matrix in \`04_DASHBOARDS/\`.
4. **Opt-In Precedent Indexing:** Ask before saving new legal research briefs into \`01_STATUTES_AND_PRECEDENTS/\`.
`,
    kickoffPrompt: 'My Legal Memory Vault is initialized. Walk me through setting up my practice profile, or help me ingest my first document into 00_INBOX to build a cross-referenced case timeline.'
  },
  {
    id: 'medical',
    title: 'Medical, Clinical & Life Sciences',
    badge: 'Doctor / Clinician',
    tagline: 'Store clinical references, protocols, literature & cross-check findings.',
    description: 'Organizes medical literature, clinical guidelines, research protocols, and multi-report diagnostic chronologies locally.',
    folders: [
      '00_INBOX',
      '01_CLINICAL_REFS_AND_LITERATURE',
      '01_CASES_AND_STUDIES',
      '02_OUTPUT_REPORTS',
      '03_PLAYBOOKS',
      '04_DASHBOARDS'
    ],
    starterPlaybookName: 'CLINICAL_LITERATURE_SYNTHESIS_PLAYBOOK.md',
    starterPlaybookTitle: 'Clinical Literature & Diagnostic Chronology Playbook',
    starterPlaybookContent: `# 🩺 PLAYBOOK: CLINICAL LITERATURE & CHRONOLOGY SYNTHESIS

## 1. Objective
Synthesize medical literature, clinical guidelines, and diagnostic records into structured, evidence-graded summaries and visual timelines.

## 2. Execution Steps
1. **Zero-PHI Local Sovereignty:** Keep sensitive identifiers strictly local and de-identified before external queries.
2. **Evidence Grading:** Cite exact guidelines, study cohorts, and diagnostic dates.
3. **Multi-Report Cross-Reference:** Flag interval changes across imaging, labs, and specialist consultations.
4. **Vault Indexing:** Offer to save reusable clinical protocols into \`01_CLINICAL_REFS_AND_LITERATURE/\`.
`,
    kickoffPrompt: 'My Clinical & Research Memory Vault is unpacked. Help me organize my first specialty reference library or build a diagnostic cross-reference dashboard.'
  },
  {
    id: 'business',
    title: 'Business Ops, Career & Trade Mastery',
    badge: 'Founder / Career / Trades',
    tagline: 'Run a business, track job pipelines, automate SOPs & build KPI dashboards.',
    description: 'Centralizes operations, financial/receipt ledgers, job search pipelines, client proposals, and executive HTML dashboards.',
    folders: [
      '00_INBOX',
      '01_PROJECTS_AND_CLIENTS',
      '01_FINANCE_AND_SOPS',
      '02_OUTPUT_DELIVERABLES',
      '03_PLAYBOOKS',
      '04_DASHBOARDS'
    ],
    starterPlaybookName: 'EXECUTIVE_OPS_AND_PIPELINE_PLAYBOOK.md',
    starterPlaybookTitle: 'Business Operations & Career Pipeline Playbook',
    starterPlaybookContent: `# 🚀 PLAYBOOK: BUSINESS OPS & PIPELINE AUTOMATION

## 1. Objective
Turn raw documents, receipts, job postings, or client notes in \`00_INBOX/\` into actionable SOPs, tailored proposals/resumes, and live KPI dashboards.

## 2. Execution Steps
1. **Ingest & Classify:** Sort incoming items into \`01_PROJECTS_AND_CLIENTS/\` or \`01_FINANCE_AND_SOPS/\`.
2. **Cross-Reference & Model:** Reconcile numbers, deadlines, and requirements into a structured table.
3. **Compile Dashboard:** Generate an interactive HTML tracker in \`04_DASHBOARDS/\`.
4. **Save Reusable SOPs:** Ask the user if the workflow should be saved as a permanent skill in \`03_PLAYBOOKS/\`.
`,
    kickoffPrompt: 'My Business & Career Memory Vault is ready. Ask me 3 quick questions about my current goals so we can customize my first playbook and live command dashboard.'
  }
];

function joinPath(base: string, rel: string): string {
  const sep = base.includes('\\') ? '\\' : '/';
  const cleanBase = base.replace(/[\\/]+$/, '');
  const cleanRel = rel.replace(/^[\\/]+/, '').replace(/[\\/]+/g, sep);
  return `${cleanBase}${sep}${cleanRel}`;
}

function buildVaultManifestMd(opts: {
  vaultName: string;
  userName: string;
  track: MemoryVaultTrack;
  primaryGoal: string;
  createdAt: string;
}): string {
  const { vaultName, userName, track, primaryGoal, createdAt } = opts;
  const folderRows = track.folders
    .map((f) => `| \`${f}/\` | Active Vault Directory | [Open \`./${f}/\`](./${f}/) |`)
    .join('\n');

  return `# 🧠 ${vaultName.toUpperCase()} — MASTER MEMORY VAULT MANIFEST
## _Single Source of Truth for Projects, Knowledge References, Playbooks & Dashboards_
---
## 🕹️ Vault Status
- **Owner / Operator:** \`${userName || 'Sovereign Operator'}\`
- **Primary Track:** \`${track.title}\` (${track.badge})
- **Primary Objective:** ${primaryGoal || track.tagline}
- **Architecture:** Local-First Sovereign Memory Vault + On-Site RAG & MCP Engine
- **Initialized:** \`${createdAt}\`
- **Governing Principles:** [\`CONSTANTPROMPT.md\`](./CONSTANTPROMPT.md) & [\`PROFILE.md\`](./PROFILE.md)
---
## 🚨 CARDINAL VAULT RULES
1. **VERIFY EVERYTHING (ZERO HALLUCINATION):** Every fact, citation, metric, and code snippet must be grounded in primary files inside this vault. If information is missing, flag it clearly.
2. **MODULAR <500-LINE LIMIT:** Keep all Markdown manifests, playbooks, and source files under 500 lines. Split large domains into dedicated satellite manifests.
3. **SOURCE PROTECTION:** Raw files dropped into \`00_INBOX/\` are never destructively overwritten; all generated drafts and apps go into \`02_OUTPUT/\` or \`04_DASHBOARDS/\`.
4. **OPT-IN BRAIN GROWTH:** Whenever valuable research, a repeatable workflow, or a custom dashboard is created, proactively ask the user whether to save and index it in this \`VAULT_MANIFEST.md\`.
---
## 🧭 VAULT DIRECTORY ROUTER
| Directory | Purpose | Fast Link |
| :--- | :--- | :--- |
${folderRows}
---
## 📜 ACTIVE PLAYBOOKS & SKILLS (\`03_PLAYBOOKS/\`)
- **Starter Playbook:** [\`03_PLAYBOOKS/${track.starterPlaybookName}\`](./03_PLAYBOOKS/${track.starterPlaybookName}) — _${track.starterPlaybookTitle}_
- **Private GPU & Symphony of AI Guide:** [\`03_PLAYBOOKS/PRIVATE_GPU_AND_AI_SYMPHONY_WALKTHROUGH.md\`](./03_PLAYBOOKS/PRIVATE_GPU_AND_AI_SYMPHONY_WALKTHROUGH.md) — _Hardware auto-detect, Hugging Face / Ollama model picker & multi-model routing_
---
## 📊 INTERACTIVE COMMAND DASHBOARDS (\`04_DASHBOARDS/\`)
- **Vault Command Center:** [\`04_DASHBOARDS/vault_command_center.html\`](./04_DASHBOARDS/vault_command_center.html)
`;
}

function buildConstantPromptMd(vaultName: string, track: MemoryVaultTrack): string {
  return `# ⚡ CONSTANTPROMPT — SOVEREIGN BUILDING & REASONING PRINCIPLES
> **Active Vault:** \`${vaultName}\` | **Track:** \`${track.title}\`

## 1. Core Operating Directives
1. **Truth & Grounding First:** Never fabricate facts, citations, APIs, or data. Cross-reference multiple documents in the vault before synthesizing conclusions.
2. **500-Line Modularity Rule:** Keep every file, script, component, and Markdown index under 500 lines so both human operators and AI agents can read and update them with zero bottlenecks.
3. **Zero Placeholders:** Never ship \`TODO\`, \`TBD\`, or mock stubs in final deliverables.
4. **Interactive Visual Synthesis:** When analyzing multi-document data, timelines, or metrics, compile clean Markdown tables, Mermaid diagrams, or self-contained HTML dashboards in \`04_DASHBOARDS/\`.
5. **Proactive Co-Pilot Personality & Suggestive Actions:**
   - **Interview Before Assuming:** When a user starts a new goal or sets up their Private GPU Vault, ask about their **purpose** (speed vs. context length vs. offline privacy vs. coding/research) and recommend the exact tool/model stack for their hardware.
   - **Always Offer Next-Step Suggestions:** End every major response with **2–3 concrete next-step suggestions** so the user can steer the workflow with one click.
   - **Opt-In Brain Growth:** After completing research, solving a technical problem, or analyzing a reference book/PDF, ask:
     > _"Would you like me to save this into your AI Drive Memory Vault (\`02_OUTPUT/\` or \`03_PLAYBOOKS/\`) and index it in \`VAULT_MANIFEST.md\`?"_
`;
}

function buildGpuSymphonyWalkthroughMd(vaultName: string): string {
  return `# 🎼 SKILL & WALKTHROUGH: PRIVATE GPU VAULT & SYMPHONY OF AI
> **Vault:** \`${vaultName}\` | **Purpose:** Turn your local GPU (or Hybrid Cloud) into a multi-model Symphony of AI connected directly to your Memory Vault & AI Drive.

## 1. How Auto-Detection Works
SutraFlow's Earth Bridge automatically scans:
- **GPU & VRAM:** NVIDIA (\`nvidia-smi\`) or system display adapter + System RAM & CPU cores.
- **Local AI Daemons:** Ollama (\`127.0.0.1:11434\`) and OpenAI-compatible local servers (\`:8000\`, \`:8080\`, \`:1234\`).
- **Hugging Face Hub:** Direct GGUF / Safetensors search for open-weights models matched to your VRAM.

## 2. The 3-Tier "Symphony of AI" Architecture
Instead of forcing one model to do everything, route by task:
1. **Speed Router (3B–7B):** Sub-second chat, triage, tagging, and quick summaries.
2. **Deep Reasoner & Long Context (14B–32B+):** Multi-document cross-referencing, full-stack coding, and heavy synthesis.
3. **Local RAG Embeddings (\`nomic-embed-text\` / \`all-minilm\`):** Indexes your \`00_INBOX/\`, \`01_*\`, and \`02_OUTPUT/\` files on-site with zero external data leakage.

## 3. Guided Interactive Interview (How Your Agent Helps You Set It Up)
When you ask your assistant *"Help me set up my Private GPU & Symphony of AI"*, it should:
1. **Scan Hardware:** Read your detected GPU/VRAM & Ollama status.
2. **Ask Your Purpose:** Clarify whether you prioritize **ultra-fast responses**, **massive context length** (books/codebases), or **strict zero-PHI offline privacy**.
3. **Recommend Exact Models:** Propose the best Speed + Reasoner + Embedding trio for your exact VRAM tier and offer 1-click \`ollama pull\` or Hugging Face GGUF download links.
4. **Save to AI Drive:** Write your personalized \`03_PLAYBOOKS/LOCAL_AI_SYMPHONY.md\` directly into this vault so it appears immediately in **AI Drive**.
`;
}

function buildProfileMd(opts: {
  vaultName: string;
  userName: string;
  track: MemoryVaultTrack;
  primaryGoal: string;
}): string {
  return `# 👤 OPERATOR PROFILE & VAULT CONTEXT

- **Name / Organization:** ${opts.userName || 'Sovereign Operator'}
- **Vault Name:** ${opts.vaultName}
- **Domain Track:** ${opts.track.title}
- **Primary Focus / Goal:** ${opts.primaryGoal || opts.track.tagline}

## Working Preferences
- Always check \`VAULT_MANIFEST.md\` first to locate relevant projects, references, and playbooks.
- Store new generated deliverables in \`02_OUTPUT/\` and interactive dashboards in \`04_DASHBOARDS/\`.
- Proactively suggest new skills, playbooks, and cross-document insights as my vault grows.
`;
}

function buildDashboardHtml(opts: {
  vaultName: string;
  userName: string;
  track: MemoryVaultTrack;
  primaryGoal: string;
  createdAt: string;
}): string {
  const folderCards = opts.track.folders
    .map(
      (f) => `
      <div class="card">
        <div class="badge">Directory</div>
        <h3>📁 ${f}</h3>
        <p>Ready for local indexing, cross-referencing, and autonomous playbook execution.</p>
      </div>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${opts.vaultName} — Command Dashboard</title>
  <style>
    :root { --bg: #0b0f19; --panel: #111827; --border: #1f2937; --text: #f3f4f6; --muted: #9ca3af; --accent: #3b82f6; --emerald: #10b981; }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { background: var(--bg); color: var(--text); padding: 28px; line-height: 1.5; }
    .header { background: linear-gradient(135deg, #111827, #1e293b); border: 1px solid var(--border); border-radius: 16px; padding: 24px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; }
    .tag { display: inline-block; background: rgba(59,130,246,0.15); color: #60a5fa; border: 1px solid rgba(59,130,246,0.3); padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 8px; }
    h1 { font-size: 24px; font-weight: 800; }
    .sub { color: var(--muted); font-size: 14px; margin-top: 4px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 16px; margin-top: 16px; }
    .card { background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 18px; }
    .card h3 { font-size: 15px; margin: 8px 0 6px; color: #e5e7eb; }
    .card p { font-size: 13px; color: var(--muted); }
    .badge { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--emerald); font-weight: 700; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <span class="tag">${opts.track.badge} • Sovereign Memory Vault</span>
      <h1>🧠 ${opts.vaultName}</h1>
      <div class="sub">Operator: <strong>${opts.userName || 'Sovereign Operator'}</strong> • Goal: ${opts.primaryGoal || opts.track.tagline}</div>
    </div>
    <div style="text-align:right;font-size:12px;color:var(--muted);">
      <div>Status: <strong style="color:#10b981;">ONLINE & INDEXED</strong></div>
      <div>Created: ${new Date(opts.createdAt).toLocaleDateString()}</div>
    </div>
  </div>
  <h2 style="font-size:14px;text-transform:uppercase;letter-spacing:0.08em;color:var(--muted);">Unpacked Vault Architecture</h2>
  <div class="grid">${folderCards}</div>
</body>
</html>`;
}

export async function pickVaultDirectory(): Promise<string | null> {
  const win = typeof window !== 'undefined' ? (window as any) : null;
  if (win?.electronBridge?.dialog?.openFolder) {
    try {
      const res = await win.electronBridge.dialog.openFolder();
      if (res?.success && Array.isArray(res.paths) && res.paths.length > 0) {
        return res.paths[0];
      }
      return null;
    } catch (err) {
      console.warn('[MemoryVault] Electron openFolder failed:', err);
    }
  }
  return null;
}

export async function unpackMemoryVault(opts: {
  rootPath: string;
  vaultName: string;
  userName: string;
  trackId: MemoryVaultTrackId;
  primaryGoal: string;
}): Promise<{ success: boolean; vault?: ActiveMemoryVault; manifestContent?: string; error?: string }> {
  const track = MEMORY_VAULT_TRACKS.find((t) => t.id === opts.trackId) || MEMORY_VAULT_TRACKS[0];
  const cleanRoot = (opts.rootPath || '').trim() || `AI_GENERATED_DOCS/${(opts.vaultName || 'My_Memory_Vault').replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const createdAt = new Date().toISOString();

  try {
    await sovereignFs.mkdir({ path: cleanRoot });
    for (const folder of track.folders) {
      await sovereignFs.mkdir({ path: joinPath(cleanRoot, folder) });
    }

    const manifestPath = joinPath(cleanRoot, 'VAULT_MANIFEST.md');
    const constantPromptPath = joinPath(cleanRoot, 'CONSTANTPROMPT.md');
    const profilePath = joinPath(cleanRoot, 'PROFILE.md');
    const inboxReadmePath = joinPath(cleanRoot, '00_INBOX/README.md');
    const playbookPath = joinPath(cleanRoot, `03_PLAYBOOKS/${track.starterPlaybookName}`);
    const dashboardPath = joinPath(cleanRoot, '04_DASHBOARDS/vault_command_center.html');

    const manifestContent = buildVaultManifestMd({
      vaultName: opts.vaultName || 'My Memory Vault',
      userName: opts.userName,
      track,
      primaryGoal: opts.primaryGoal,
      createdAt
    });

    await sovereignFs.writeFile({ path: manifestPath, content: manifestContent });
    await sovereignFs.writeFile({
      path: constantPromptPath,
      content: buildConstantPromptMd(opts.vaultName || 'My Memory Vault', track)
    });
    await sovereignFs.writeFile({
      path: profilePath,
      content: buildProfileMd({
        vaultName: opts.vaultName || 'My Memory Vault',
        userName: opts.userName,
        track,
        primaryGoal: opts.primaryGoal
      })
    });
    await sovereignFs.writeFile({
      path: inboxReadmePath,
      content: `# 📥 00_INBOX — Drop Zone\n\nDrop raw PDFs, textbooks, notes, spreadsheets, or source files here. Ask SutraFlow to analyze, cross-reference, and organize them into your Memory Vault.\n`
    });
    await sovereignFs.writeFile({
      path: playbookPath,
      content: track.starterPlaybookContent
    });
    const gpuWalkthroughPath = joinPath(cleanRoot, '03_PLAYBOOKS/PRIVATE_GPU_AND_AI_SYMPHONY_WALKTHROUGH.md');
    await sovereignFs.writeFile({
      path: gpuWalkthroughPath,
      content: buildGpuSymphonyWalkthroughMd(opts.vaultName || 'My Memory Vault')
    });
    await sovereignFs.writeFile({
      path: dashboardPath,
      content: buildDashboardHtml({
        vaultName: opts.vaultName || 'My Memory Vault',
        userName: opts.userName,
        track,
        primaryGoal: opts.primaryGoal,
        createdAt
      })
    });

    // Unpack starter SKILL.md directly inside the user's Vault/Brain and register it
    const vaultSkillDir = joinPath(cleanRoot, `.agents/skills/${track.id}-starter`);
    await sovereignFs.mkdir({ path: vaultSkillDir });
    await sovereignFs.writeFile({
      path: joinPath(vaultSkillDir, 'SKILL.md'),
      content: `---
name: ${track.id}-vault-starter
description: ${track.tagline}
version: 1.0.0
vault: ${opts.vaultName || 'My Memory Vault'}
---

# ${track.title}

${track.starterPlaybookContent}
`
    });
    skillRegistry.registerBrainPath(cleanRoot);
    void skillRegistry.discover(true);

    // Attach the newly unpacked vault to GenieDrive so it appears immediately in the sidebar tree
    try {
      await useAttachedDriveStore.getState().attachDriveFromFolderPath(cleanRoot);
    } catch (attachErr) {
      console.warn('[MemoryVault] attachDriveFromFolderPath warning:', attachErr);
    }

    const activeVault: ActiveMemoryVault = {
      vaultName: opts.vaultName || 'My Memory Vault',
      userName: opts.userName || 'Sovereign Operator',
      rootPath: cleanRoot,
      trackId: track.id,
      primaryGoal: opts.primaryGoal || track.tagline,
      createdAt,
      manifestPath,
      dashboardPath
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(activeVault));
      window.dispatchEvent(new CustomEvent('sutraflow:memory-vault-updated', { detail: activeVault }));
    } catch {}

    return { success: true, vault: activeVault, manifestContent };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) };
  }
}

export async function connectExistingMemoryVault(folderPath: string): Promise<{
  success: boolean;
  vault?: ActiveMemoryVault;
  manifestContent?: string;
  error?: string;
}> {
  const cleanRoot = folderPath.trim();
  if (!cleanRoot) return { success: false, error: 'Please select a folder path.' };

  try {
    await useAttachedDriveStore.getState().attachDriveFromFolderPath(cleanRoot);
    const folderName = cleanRoot.replace(/\\/g, '/').split('/').filter(Boolean).pop() || 'Connected Memory Vault';
    const manifestPath = joinPath(cleanRoot, 'VAULT_MANIFEST.md');
    const readRes = await sovereignFs.readFile({ path: manifestPath });

    const activeVault: ActiveMemoryVault = {
      vaultName: folderName,
      userName: 'Sovereign Operator',
      rootPath: cleanRoot,
      trackId: 'business',
      primaryGoal: 'Connected local Memory Vault',
      createdAt: new Date().toISOString(),
      manifestPath,
      dashboardPath: joinPath(cleanRoot, '04_DASHBOARDS/vault_command_center.html')
    };

    skillRegistry.registerBrainPath(cleanRoot);
    void skillRegistry.discover(true);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(activeVault));
      window.dispatchEvent(new CustomEvent('sutraflow:memory-vault-updated', { detail: activeVault }));
    } catch {}

    return {
      success: true,
      vault: activeVault,
      manifestContent: readRes?.success ? readRes.content : undefined
    };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) };
  }
}

export function getActiveMemoryVault(): ActiveMemoryVault | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ActiveMemoryVault;
  } catch {
    return null;
  }
}

export function clearActiveMemoryVault(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('sutraflow:memory-vault-updated', { detail: null }));
  } catch {}
}

export async function saveArtifactToMemoryVault(opts: {
  title: string;
  content: string;
  category?: 'output' | 'playbook' | 'dashboard';
}): Promise<{ success: boolean; savedPath?: string; error?: string }> {
  const vault = getActiveMemoryVault();
  const baseRoot = vault?.rootPath || 'AI_GENERATED_DOCS/My_Memory_Vault';
  const subfolder =
    opts.category === 'playbook'
      ? '03_PLAYBOOKS'
      : opts.category === 'dashboard'
        ? '04_DASHBOARDS'
        : '02_OUTPUT';
  const ext = opts.category === 'dashboard' ? '.html' : '.md';
  const safeBase = (opts.title || 'Vault_Note').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeFile = safeBase.endsWith(ext) ? safeBase : `${safeBase}${ext}`;
  const targetDir = joinPath(baseRoot, subfolder);
  const targetPath = joinPath(targetDir, safeFile);

  try {
    await sovereignFs.mkdir({ path: targetDir });
    const writeRes = await sovereignFs.writeFile({ path: targetPath, content: opts.content });
    if (!writeRes.success) {
      return { success: false, error: writeRes.error || 'Could not write to Memory Vault' };
    }

    // Append entry to VAULT_MANIFEST.md if it exists
    if (vault?.manifestPath) {
      const manifestRead = await sovereignFs.readFile({ path: vault.manifestPath });
      if (manifestRead.success && manifestRead.content && !manifestRead.content.includes(safeFile)) {
        const entryLine = `\n- **${opts.title}:** [\`${subfolder}/${safeFile}\`](./${subfolder}/${safeFile}) _(Saved ${new Date().toLocaleDateString()})_`;
        await sovereignFs.writeFile({
          path: vault.manifestPath,
          content: manifestRead.content.trimEnd() + entryLine + '\n'
        });
      }
    }

    // Refresh AI Drive so the newly saved file appears immediately in GenieDriveTree
    try {
      if (vault?.rootPath) {
        await useAttachedDriveStore.getState().attachDriveFromFolderPath(vault.rootPath);
      }
    } catch {}

    try {
      window.dispatchEvent(
        new CustomEvent('sutraflow:vault-file-saved', {
          detail: { title: opts.title, savedPath: targetPath, category: opts.category || 'output' }
        })
      );
    } catch {}

    return { success: true, savedPath: targetPath };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) };
  }
}
