import { sovereignFs } from '../fs/sovereignFsBridge';
import { sovereignWorkspace } from '../sovereign/sovereignWorkspace';
import { AIServiceFactory } from '../ai/aiServiceFactory';
import { saveCustomWorkflow, WorkflowItem } from '../../components/workbench/workflowData';
import { skillRegistry } from '../../cortex/SkillRegistry';

export interface GenesisInput {
  businessName: string;
  businessType: string;
  sampleText?: string;
  sampleFileName?: string;
  governingStandards?: string;
  jurisdiction?: string;
  primaryGoal?: string;
}

export interface GenesisOutput {
  success: boolean;
  businessName: string;
  businessType: string;
  businessMd: string;
  agentsMd: string;
  rulesMd: string;
  workflowItem: WorkflowItem;
  createdFiles: string[];
  unpackedSkills?: string[];
  superpowerSummary: string;
  suggestedPrompts?: string[];
}

export class GenesisBrainService {
  private static instance: GenesisBrainService;

  public static getInstance(): GenesisBrainService {
    if (!GenesisBrainService.instance) {
      GenesisBrainService.instance = new GenesisBrainService();
    }
    return GenesisBrainService.instance;
  }

  /**
   * Resolve best root folder for sovereign brain storage (G:\My Drive -> I:\.genieflowai.brain -> local fallback)
   */
  public async getBrainStorageRoot(): Promise<string> {
    return await sovereignWorkspace.resolvePath('SOVEREIGN_BRAINS');
  }

  /**
   * 🚀 MINIMAL INPUT TO FULL SOVEREIGN BRAIN EXPANDER
   * Expands minimal user input (e.g. "ecom marketing", "hvac contractor", "criminal defense")
   * into a complete multi-file autonomous brain architecture.
   */
  public async expandMinimalToFullBrain(minimalInput: string): Promise<GenesisOutput> {
    const ai = AIServiceFactory.getInstance();
    
    const expansionPrompt = `You are the Lead Autonomous Systems Architect of SutraFlow OS.
A user gave this minimal brief: "${minimalInput.trim()}".

Autonomously infer:
1. Exact Business / Practice Name (Professional, memorable)
2. Primary Domain / Vertical (e.g. E-Commerce Performance Marketing, High-End Commercial HVAC, California Applicant WCAB Litigation)
3. Governing Codes / Standards (e.g. FTC Advertising Guidelines, CSLB & Title 24, California Labor Code §§ 5814/4610)
4. Primary High-Value Deliverable (e.g. 5-Stage Cold Email & Ad Funnel, 30-Page Commercial Bid Specification, Master 15-Exhibit Binder)

Respond ONLY with valid JSON:
{
  "businessName": "...",
  "businessType": "...",
  "jurisdiction": "California / Nationwide",
  "governingStandards": "...",
  "primaryGoal": "...",
  "suggestedWorkflowTitle": "...",
  "suggestedWorkflowDescription": "...",
  "workflowPrompt": "..."
}`;

    let inferred = {
      businessName: `${minimalInput.trim()} Sovereign Group`,
      businessType: minimalInput.trim(),
      jurisdiction: 'California',
      governingStandards: 'Industry Benchmark Standards & Federal Trade Rules',
      primaryGoal: `Execute autonomous ${minimalInput.trim()} operations and high-velocity deliverables`,
      suggestedWorkflowTitle: `${minimalInput.trim()} Core Deliverable Pipeline`,
      suggestedWorkflowDescription: `Autonomously draft, audit, and assemble verified deliverables for ${minimalInput.trim()}`,
      workflowPrompt: `Ingest client evidence, apply ${minimalInput.trim()} standards, and compile ready-to-publish deliverables with zero placeholders.`
    };

    try {
      const raw = await ai.generateText(expansionPrompt, { category: 'agentic', source: 'GenesisExpander' });
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        inferred = { ...inferred, ...parsed };
      }
    } catch (_err) {
      console.warn('[GenesisBrainService] Minimal expansion fallback used:', _err);
    }

    return this.synthesizeBrain({
      businessName: inferred.businessName,
      businessType: inferred.businessType,
      jurisdiction: inferred.jurisdiction,
      governingStandards: inferred.governingStandards,
      primaryGoal: inferred.primaryGoal
    });
  }

  /**
   * Deconstructs a sample work product to extract structural patterns & variables
   */
  public async analyzeSampleWork(sampleText: string, businessType: string): Promise<string> {
    if (!sampleText || sampleText.trim().length < 50) {
      return 'Sample text is brief; will synthesize based on standard domain archetypes.';
    }

    try {
      const ai = AIServiceFactory.getInstance();
      const prompt = `You are a Principal Enterprise Systems Architect. Analyze this sample deliverable for a ${businessType} business.
Extract:
1. Core Document Type (e.g. Legal Brief, Construction Estimate, Medical Review, Audit Report)
2. Primary Headings & Required Structural Sections
3. Tone & Writing Style (e.g. 28-line legal pleading, formal executive, technical trade)
4. Key Variables / Tokens (e.g. [Client Name], [Date of Loss], [Total Sum])
5. Governing Standards or Statutory Authorities detected

SAMPLE WORK PRODUCT:
${sampleText.slice(0, 4000)}

Provide a concise 4-bullet executive deconstruction summary.`;

      return await ai.generateText(prompt, { category: 'legal', source: 'GenesisAnalyzer' });
    } catch (err) {
      return 'Sample deconstructed: Extracted headings, tone, and standard operating parameters.';
    }
  }

  /**
   * Integrate a newly created domain pack into the ONE central Unified Brain Manifest
   * (`SOVEREIGN_BRAINS/MASTER_MANIFEST.md`) so every business/vertical lives under one brain.
   */
  private async upsertUnifiedMasterManifest(params: {
    storageRoot: string;
    bizName: string;
    bizType: string;
    jurisdiction: string;
    standards: string;
    domainDir: string;
    unpackedSkills: string[];
  }): Promise<string | null> {
    const manifestPath = `${params.storageRoot}\\MASTER_MANIFEST.md`;
    const rowKey = `| **${params.bizName}** |`;
    const skillsCell = params.unpackedSkills.length > 0 ? params.unpackedSkills.map(s => `\`${s}\``).join(', ') : '`core`';
    const newRow = `| **${params.bizName}** | ${params.bizType} | ${params.jurisdiction} | \`${params.domainDir}\` | ${skillsCell} | ${new Date().toISOString().slice(0, 10)} |`;

    let existing = '';
    try {
      const readRes = await sovereignFs.readFile({ path: manifestPath });
      if (readRes?.success && typeof readRes.content === 'string') {
        existing = readRes.content;
      }
    } catch {}

    let nextContent = '';
    if (!existing.trim()) {
      nextContent = `# 🧠 SUTRAFLOW UNIFIED MASTER BRAIN MANIFEST

> **Single-Brain Architecture:** All business verticals, practice areas, skills, workflows, and custom tools are integrated under this single unified brain root (\`${params.storageRoot}\`).

## 1. Integrated Domain Packs

| Domain / Business | Vertical | Jurisdiction | Pack Folder | Skills | Updated |
| :--- | :--- | :--- | :--- | :--- | :---: |
${newRow}

## 2. Shared Brain Spine
- **Skills Library:** \`.agents/skills/\` (auto-discovered by \`SkillRegistry\`)
- **Autonomous Workflows:** \`.agents/workflows/\`
- **Custom Reusable Tools:** \`.agents/tools/\` (hot-registered via \`create_custom_tool\`)
- **Generated Deliverables & Apps:** \`AI_GENERATED_DOCS/\`
`;
    } else {
      const lines = existing.split('\n');
      const existingIdx = lines.findIndex((l) => l.trim().startsWith(rowKey));
      if (existingIdx >= 0) {
        lines[existingIdx] = newRow;
        nextContent = lines.join('\n');
      } else {
        const tableHeaderIdx = lines.findIndex((l) => l.includes('| Domain / Business |'));
        if (tableHeaderIdx >= 0) {
          // Insert right after the separator row
          let insertAt = tableHeaderIdx + 2;
          while (insertAt < lines.length && lines[insertAt].trim().startsWith('|')) {
            insertAt++;
          }
          lines.splice(insertAt, 0, newRow);
          nextContent = lines.join('\n');
        } else {
          nextContent = `${existing.trimEnd()}\n\n## Integrated Domain Packs\n\n| Domain / Business | Vertical | Jurisdiction | Pack Folder | Skills | Updated |\n| :--- | :--- | :--- | :--- | :--- | :---: |\n${newRow}\n`;
        }
      }
    }

    try {
      const writeRes = await sovereignFs.writeFile({ path: manifestPath, content: nextContent });
      return writeRes?.success ? manifestPath : null;
    } catch {
      return null;
    }
  }

  /**
   * Race an AI call against a timeout so Brain synthesis never hangs indefinitely
   * when a local GPU model is cold-starting or offline.
   */
  private async generateWithTimeout(
    prompt: string,
    source: string,
    fallback: string,
    timeoutMs = 15000
  ): Promise<string> {
    try {
      const ai = AIServiceFactory.getInstance();
      const result = await Promise.race([
        ai.generateText(prompt, { category: 'agentic', source }),
        new Promise<string>((_, reject) =>
          setTimeout(() => reject(new Error(`${source} timed out after ${timeoutMs}ms`)), timeoutMs)
        )
      ]);
      return result && result.trim() ? result : fallback;
    } catch (err) {
      console.warn(`[GenesisBrainService] ${source} fallback used:`, err);
      return fallback;
    }
  }

  /**
   * Autonomously compiles BUSINESS.md, AGENTS.md, RULES.md, and custom workflow
   */
  public async synthesizeBrain(input: GenesisInput): Promise<GenesisOutput> {
    const bizName = input.businessName.trim() || 'Sovereign Enterprise';
    const bizType = input.businessType.trim() || 'General Operations';
    const jurisdiction = input.jurisdiction?.trim() || 'California';
    const standards = input.governingStandards?.trim() || 'Standard Industry Best Practices';

    const fallbackBusinessMd = `# 🏢 BUSINESS IDENTITY & OPERATIONAL SCOPE: ${bizName.toUpperCase()}

## 1. Executive Profile & Core Mission
- **Organization:** ${bizName}
- **Domain / Vertical:** ${bizType}
- **Jurisdiction:** ${jurisdiction}
- **Governing Standards:** ${standards}

## 2. Scope of Services & Key Deliverables
- Primary Objective: ${input.primaryGoal || `Execute high-precision ${bizType} workflows and client deliverables.`}

## 3. Intake & Client File Standard Operating Procedures
1. Collect source records and intake facts into isolated client/project folders.
2. Cross-reference every claim, figure, and citation against ${standards}.

## 4. Retainer & Billing Policies
- Maintain itemized time/deliverable logs and clear scope approvals prior to execution.

## 5. Sovereign Privacy & Local Disk Storage Mandates
- Keep all private client records on local disk; strip direct identifiers before any external inference.
`;

    const fallbackAgentsMd = `# 🤖 AGENTS SPECIFICATION: ${bizName.toUpperCase()}

## 1. Senior Practitioner Persona
- **Role:** Lead ${bizType} Director for ${bizName}
- **Tone:** Direct, authoritative, practitioner-grade, zero filler.
- **Standards:** Strictly enforces ${standards} (${jurisdiction}).

## 2. Forensic Intake & Quality Auditor Persona
- Audits all inputs for missing facts, contradictions, and unverified numbers before compilation.

## 3. Standing Directives & Strict Guardrails
- Zero hallucination: flag missing facts instead of guessing.
- Read-only protection on source evidence; write drafts in Markdown first.
`;

    const fallbackRulesMd = `# 📜 OPERATING RULES: ${bizName.toUpperCase()}

1. **Zero Sycophancy & Straight-Shooter Protocol:** Push back immediately on flawed assumptions, procedural risks, or missing evidence.
2. **Markdown-First Workflow:** Draft all deliverables, playbooks, and briefs in \`.md\` first.
3. **Evidentiary Grounding & Zero-Placeholder Policy:** Never leave \`[TBD]\` or unverified citations in final outputs.
4. **Local Disk & Secret Protection:** Keep sensitive client files local and never commit secrets or keys.
`;

    const bizPrompt = `You are an expert Chief Operating Officer. Create a comprehensive BUSINESS.md document for:
Business Name: ${bizName}
Industry / Domain: ${bizType}
Jurisdiction: ${jurisdiction}
Governing Standards: ${standards}
Sample Deliverable Excerpt: ${input.sampleText ? input.sampleText.slice(0, 1500) : 'None provided'}

Structure:
# 🏢 BUSINESS IDENTITY & OPERATIONAL SCOPE: ${bizName.toUpperCase()}
1. Executive Profile & Core Mission
2. Scope of Services & Key Deliverables
3. Intake & Client File Standard Operating Procedures
4. Retainer & Billing Policies
5. Sovereign Privacy & Local Disk Storage Mandates`;

    const agentsPrompt = `You are a Principal AI Agent Architect. Create an AGENTS.md specification for ${bizName} (${bizType}).
Define:
1. Senior Practitioner Persona (Name, Role, Tone, Standard Operating Procedures)
2. Forensic Intake & Quality Auditor Persona (Validation, Error-Checking, Compliance)
3. Standing Directives & Strict Guardrails (Zero-Hallucination, Verbatim Authorities, Local Storage Only)
Make it practitioner-grade, actionable, and strictly tailored to ${bizType}.`;

    const rulesPrompt = `Create a deterministic RULES.md operating policy for ${bizName}.
Include:
1. Zero Sycophancy & Straight-Shooter Protocol (push back on flawed directives)
2. Markdown-First Workflow (always draft in .md before Word/PDF)
3. Evidentiary Grounding Rules & Zero-Placeholder Bracket Policy
4. Local Disk & Secret Protection Guardrails`;

    const workflowPrompt = `Create a step-by-step repeatable workflow for ${bizName} (${bizType}).
Sample context: ${input.sampleText ? input.sampleText.slice(0, 1000) : input.primaryGoal || 'Generate primary deliverable'}
Output a JSON object with:
{
  "title": "Short punchy workflow title (e.g. Master Settlement Demand or Commercial Ad Strategy)",
  "description": "1 sentence description of what the workflow does",
  "icon": "A single appropriate emoji (e.g. ⚡, 🚀, 🎯, 📊, ⚖️)",
  "prompt": "The detailed execution prompt for the agent that guides Phase 1 Intake, Phase 2 Analysis, and Phase 3 Deliverable Compilation."
}`;

    const [businessMd, agentsMd, rulesMd, rawWf] = await Promise.all([
      this.generateWithTimeout(bizPrompt, 'GenesisSynthesizer:BUSINESS', fallbackBusinessMd),
      this.generateWithTimeout(agentsPrompt, 'GenesisSynthesizer:AGENTS', fallbackAgentsMd),
      this.generateWithTimeout(rulesPrompt, 'GenesisSynthesizer:RULES', fallbackRulesMd),
      this.generateWithTimeout(workflowPrompt, 'GenesisWorkflowCompiler', '')
    ]);

    let workflowData = {
      title: `${bizType} Master Deliverable`,
      description: `Autonomously compile complete ${bizType} deliverable for ${bizName}`,
      icon: '⚡',
      prompt: `Analyze attached client file or evidence context. Cross-reference against ${standards}. Draft complete practitioner deliverable for ${bizName} according to our standing BUSINESS.md and AGENTS.md rules.`
    };

    try {
      const jsonMatch = rawWf.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.title && parsed.prompt) {
          workflowData = {
            title: parsed.title,
            description: parsed.description || workflowData.description,
            icon: parsed.icon || '⚡',
            prompt: parsed.prompt
          };
        }
      }
    } catch (_wfErr) {
      console.warn('Using standard workflow fallback:', _wfErr);
    }

    // 5. Register in workflowData.ts
    const wfId = `custom-genesis-${Date.now()}`;
    const workflowItem: WorkflowItem = {
      id: wfId,
      name: workflowData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: workflowData.title,
      description: workflowData.description,
      category: 'custom',
      domain: 'custom',
      icon: workflowData.icon,
      prompt: workflowData.prompt,
      isCustom: true
    };
    saveCustomWorkflow(workflowItem);

    // 6. Persist Domain Pack under ONE Unified Brain Root & Sync MASTER_MANIFEST.md
    const createdFiles: string[] = [];
    const unpackedSkills: string[] = [];
    const sanitizedBizFolder = bizName.replace(/[^a-zA-Z0-9_-]/g, '_');
    const brainSlug = bizName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sovereign-brain';
    const storageRoot = await this.getBrainStorageRoot();
    const baseDir = `${storageRoot}\\domains\\${sanitizedBizFolder}`;
    const skillsRoot = `${baseDir}\\.agents\\skills`;

    const planMd = `# ${bizName} — Execution & Architecture Plan

**Vertical:** ${bizType} | **Jurisdiction:** ${jurisdiction}  
**Governing Standards:** ${standards}  
**Unified Brain Pack:** \`${baseDir}\`

## Phase 1: Operational Foundation
- [x] Initialize \`BUSINESS.md\`, \`AGENTS.md\`, and \`RULES.md\`
- [x] Register domain pack inside central \`MASTER_MANIFEST.md\`
- [x] Unpack core & primary workflow \`SKILL.md\` modules

## Phase 2: Primary Deliverable Pipeline
- [ ] Run **${workflowItem.title}** against live client/project inputs
- [ ] Verify all financials, deadlines, and statutory citations via Python / MCP tools
- [ ] Publish client-ready deliverables and interactive dashboards to \`AI_GENERATED_DOCS/\`
`;

    const coreSkillMd = `---
name: ${brainSlug}-core
description: Core operating skill and domain guardrails for ${bizName} (${bizType}).
version: 1.0.0
brain: ${bizName}
---

# ${bizName} — Core Operating Skill

Use this skill whenever operating inside the **${bizName}** domain pack (${bizType}, ${jurisdiction}).

## Governing Standards
${standards}

## Standing Execution Rules
1. Ground all outputs in \`BUSINESS.md\`, \`AGENTS.md\`, \`RULES.md\`, and \`PLAN.md\` inside \`${baseDir}\`.
2. Draft deliverables in Markdown first and verify all citations/numbers before finalizing.
3. Never alter read-only source evidence; write drafts and outputs only to permitted workspace folders.
`;

    const workflowSkillMd = `---
name: ${workflowItem.name}
description: ${workflowItem.description.replace(/\r?\n/g, ' ')}
version: 1.0.0
brain: ${bizName}
---

# ${workflowItem.title}

${workflowItem.prompt}
`;

    try {
      await sovereignFs.mkdir({ path: `${storageRoot}\\domains` });
      await sovereignFs.mkdir({ path: baseDir });
      await sovereignFs.mkdir({ path: `${skillsRoot}\\brain-core` });
      await sovereignFs.mkdir({ path: `${skillsRoot}\\${workflowItem.name}` });

      const filesToWrite = [
        { path: `${baseDir}\\BUSINESS.md`, content: businessMd, isSkill: false, skillName: '' },
        { path: `${baseDir}\\AGENTS.md`, content: agentsMd, isSkill: false, skillName: '' },
        { path: `${baseDir}\\RULES.md`, content: rulesMd, isSkill: false, skillName: '' },
        { path: `${baseDir}\\PLAN.md`, content: planMd, isSkill: false, skillName: '' },
        { path: `${baseDir}\\WORKFLOW_${workflowItem.name}.md`, content: `# 🚀 ${workflowItem.title}\n\n${workflowItem.prompt}`, isSkill: false, skillName: '' },
        { path: `${skillsRoot}\\brain-core\\SKILL.md`, content: coreSkillMd, isSkill: true, skillName: `${brainSlug}-core` },
        { path: `${skillsRoot}\\${workflowItem.name}\\SKILL.md`, content: workflowSkillMd, isSkill: true, skillName: workflowItem.name }
      ];

      for (const f of filesToWrite) {
        const res = await sovereignFs.writeFile({ path: f.path, content: f.content });
        if (res?.success) {
          createdFiles.push(f.path);
          if (f.isSkill) unpackedSkills.push(f.skillName);
        }
      }

      const manifestPath = await this.upsertUnifiedMasterManifest({
        storageRoot,
        bizName,
        bizType,
        jurisdiction,
        standards,
        domainDir: baseDir,
        unpackedSkills
      });
      if (manifestPath) {
        createdFiles.unshift(manifestPath);
      }

      skillRegistry.registerBrainPath(storageRoot);
      skillRegistry.registerBrainPath(baseDir);
      await skillRegistry.discover(true);

      try {
        const { useAttachedDriveStore } = await import('../../store/attachedDriveStore');
        void useAttachedDriveStore.getState().refreshGeneratedDocs();
      } catch {}
    } catch (fsErr) {
      console.warn('Could not write genesis files to disk via bridge:', fsErr);
    }

    const suggestedPrompts = [
      `Assemble 3 core workflows for ${bizName}`,
      `Define ideal client avatar and intake checklist for ${bizName}`,
      `Audit standard contract terms against ${standards}`,
      `Review unified MASTER_MANIFEST.md and expand ${bizName} PLAN.md`
    ];

    return {
      success: true,
      businessName: bizName,
      businessType: bizType,
      businessMd,
      agentsMd,
      rulesMd,
      workflowItem,
      createdFiles,
      unpackedSkills,
      suggestedPrompts,
      superpowerSummary: `Integrated ${bizName} into your Unified Brain (MASTER_MANIFEST.md) with BUSINESS.md, AGENTS.md, RULES.md, PLAN.md, workflow "${workflowItem.title}", and ${unpackedSkills.length} unpacked SKILL.md module(s) in ${baseDir}.`
    };
  }
}

export const genesisBrainService = GenesisBrainService.getInstance();
