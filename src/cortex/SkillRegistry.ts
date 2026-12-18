import { skillBridge } from './SkillBridge';
import yaml from 'js-yaml';
import { NVIDIA_AGENTIC_SKILLS, NVIDIA_AGENT_BLUEPRINTS, type NvidiaSkill, type NvidiaAgentBlueprint } from './nvidia/nvidiaEcosystemRegistry';
import { isSovereignOperatorSession } from '../lib/runtimeMode';

export interface SkillMetadata {
    name: string;
    description: string;
    version?: string;
    author?: string;
    domain?: string;
    tags?: string[];
    [key: string]: any;
}

export interface SkillDefinition {
    path: string;
    metadata: SkillMetadata;
    instructions: string;
    instructionsLoaded?: boolean;
    type: 'local' | 'external';
}

export interface SkillIndexEntry {
    name: string;
    description: string;
    path: string;
    domain?: string;
}

/**
 * 🗺️ SkillRegistry
 * Discover, index, and lazily load Sovereign Skills (SKILL.md) for the Cortex.
 * Implements Antigravity-style Progressive Disclosure: index metadata upfront,
 * load full SKILL.md procedure bodies on demand via `loadSkillInstructions()`.
 */
export class SkillRegistry {
    private static instance: SkillRegistry;
    private skills: Map<string, SkillDefinition> = new Map();
    private bundledRawCache: Map<string, string> = new Map();
    private isInitialized: boolean = false;
    private discoveryPromise: Promise<void> | null = null;
    private customSkillPaths: string[] = [];
    private customWorkflowPaths: string[] = [];
    private registeredBrainRoots: Set<string> = new Set();

    private static readonly BRAIN_ROOTS_STORAGE_KEY = 'sutraflow_active_brain_roots_v1';

    private readonly LOAD_PATHS = [
        '.agents/skills',
        'C:/00 apps/sutraflow/.agents/skills',
        'C:/sutraflow/.agents/skills',
        'G:/My Drive/.GENIEFLOW_MASTER/.agents/skills',
        'G:/.genieflowai.brain/.agents/skills',
        'I:/.genieflowai.brain/.agents/skills',
        'H:/My Drive/.GENIEFLOW_MASTER/.agents/skills',
        'K:/My Drive/.GENIEFLOW_MASTER/.agents/skills',
        'skills_library'
    ];

    private readonly WORKFLOW_PATHS = [
        '.agents/workflows',
        'G:/My Drive/.GENIEFLOW_MASTER/.agents/workflows',
        'G:/.genieflowai.brain/.agents/workflows',
        'I:/.genieflowai.brain/.agents/workflows',
        'H:/My Drive/.GENIEFLOW_MASTER/.agents/workflows',
        'K:/My Drive/.GENIEFLOW_MASTER/.agents/workflows'
    ];

    public static getInstance(): SkillRegistry {
        if (!SkillRegistry.instance) {
            SkillRegistry.instance = new SkillRegistry();
        }
        return SkillRegistry.instance;
    }

    private async listDir(basePath: string): Promise<Array<{ name: string; isDir: boolean; path?: string }>> {
        try {
            const bridge = (window as any).electronBridge;
            if (bridge?.fs?.listFiles) {
                const res = await bridge.fs.listFiles({ path: basePath });
                if (res && res.success && Array.isArray(res.files)) {
                    return res.files.map((f: any) => ({
                        name: f.name,
                        isDir: !!f.isDirectory,
                        path: f.path
                    }));
                }
                return [];
            }
            const result = await skillBridge.nodeInvoke('main', 'fs.list_files', { path: basePath });
            if (Array.isArray(result)) {
                return result.map((item: any) => ({
                    name: item.name,
                    isDir: item.isDir ?? item.isDirectory ?? false,
                    path: item.path
                }));
            }
            if (result && Array.isArray(result.files)) {
                return result.files.map((item: any) => ({
                    name: item.name,
                    isDir: item.isDir ?? item.isDirectory ?? false,
                    path: item.path
                }));
            }
        } catch {
            // bridge offline or path not accessible
        }
        return [];
    }

    private async readFile(filePath: string): Promise<string> {
        try {
            const bridge = (window as any).electronBridge;
            if (bridge?.fs?.readFile) {
                const res = await bridge.fs.readFile({ path: filePath });
                if (res && res.success && typeof res.content === 'string') {
                    return res.content;
                }
                return '';
            }
            const content = await skillBridge.nodeInvoke('main', 'fs.read_file', { path: filePath });
            if (typeof content === 'string') return content;
            if (content && typeof content.content === 'string') return content.content;
        } catch {
            // failed
        }
        return '';
    }

    /**
     * 🧠 Register a user Brain / Memory Vault root so its unpacked SKILL.md
     * packages and playbooks are discovered alongside global skills.
     */
    public registerBrainPath(brainRoot: string, persist = true): void {
        const normalized = brainRoot.trim().replace(/\\/g, '/').replace(/\/+$/, '');
        if (!normalized) return;

        this.registeredBrainRoots.add(normalized);

        const skillCandidates = [
            `${normalized}/.agents/skills`,
            `${normalized}/skills`,
            `${normalized}/05_SKILLS_AND_MCP`
        ];
        for (const p of skillCandidates) {
            if (!this.customSkillPaths.includes(p)) {
                this.customSkillPaths.push(p);
            }
        }

        const workflowCandidates = [
            `${normalized}/.agents/workflows`,
            `${normalized}/03_PLAYBOOKS`
        ];
        for (const p of workflowCandidates) {
            if (!this.customWorkflowPaths.includes(p)) {
                this.customWorkflowPaths.push(p);
            }
        }

        if (persist && typeof localStorage !== 'undefined') {
            try {
                localStorage.setItem(
                    SkillRegistry.BRAIN_ROOTS_STORAGE_KEY,
                    JSON.stringify(Array.from(this.registeredBrainRoots))
                );
            } catch {
                // ignore storage quota errors
            }
        }

        this.isInitialized = false;
    }

    public getRegisteredBrainPaths(): string[] {
        return Array.from(this.registeredBrainRoots);
    }

    private hydrateSavedBrainPaths(): void {
        if (typeof localStorage === 'undefined') return;
        try {
            const rawRoots = localStorage.getItem(SkillRegistry.BRAIN_ROOTS_STORAGE_KEY);
            if (rawRoots) {
                const parsed = JSON.parse(rawRoots);
                if (Array.isArray(parsed)) {
                    for (const root of parsed) {
                        if (typeof root === 'string' && root.trim()) {
                            this.registerBrainPath(root, false);
                        }
                    }
                }
            }
            const rawVault = localStorage.getItem('sutraflow_active_memory_vault_v1');
            if (rawVault) {
                const vault = JSON.parse(rawVault);
                if (vault?.rootPath && typeof vault.rootPath === 'string') {
                    this.registerBrainPath(vault.rootPath, false);
                }
            }
        } catch {
            // ignore malformed localStorage
        }
    }

    /**
     * 🔍 Discovery Engine
     * Scans the known paths and registered Brain roots for SKILL.md and workflow files.
     * Uses progressive disclosure by default: indexes YAML frontmatter metadata upfront
     * and defers loading full SKILL.md instruction bodies until `loadSkillInstructions()`.
     */
    public async discover(forceOrOptions: boolean | { force?: boolean; eager?: boolean } = false): Promise<void> {
        const force = typeof forceOrOptions === 'boolean' ? forceOrOptions : Boolean(forceOrOptions?.force);
        const eager = typeof forceOrOptions === 'object' && forceOrOptions !== null ? Boolean(forceOrOptions.eager) : false;

        if (!force && this.isInitialized && this.skills.size > 0) return;
        if (this.discoveryPromise) return this.discoveryPromise;

        this.discoveryPromise = (async () => {
            console.log('🗺️ SkillRegistry: Starting sovereign discovery...');
            this.hydrateSavedBrainPaths();
            this.skills.clear();
            this.bundledRawCache.clear();

        const activeEmail = typeof localStorage !== 'undefined'
            ? (localStorage.getItem('sutraflow_active_account_email') || '').trim().toLowerCase()
            : '';
        const isSovereignOperator = isSovereignOperatorSession(activeEmail);

        // Always include local workspace .agents/skills & .agents/workflows alongside universal skills_library
        const baseSkillPaths = isSovereignOperator ? this.LOAD_PATHS : ['.agents/skills', 'skills_library'];
        const baseWorkflowPaths = isSovereignOperator ? this.WORKFLOW_PATHS : ['.agents/workflows'];

        const skillLoadPaths = Array.from(new Set([...baseSkillPaths, ...this.customSkillPaths]));
        const workflowLoadPaths = Array.from(new Set([...baseWorkflowPaths, ...this.customWorkflowPaths]));

        // 1. Discover SKILL.md bundles
        for (const basePath of skillLoadPaths) {
            let discoveredInPath = 0;
            try {
                const items = await this.listDir(basePath);
                for (const item of items) {
                    if (item.isDir) {
                        const skillPath = `${basePath}/${item.name}`;
                        const skillMdPath = `${skillPath}/SKILL.md`;

                        try {
                            const content = await this.readFile(skillMdPath);
                            if (content) {
                                this.parseAndRegister(
                                    skillPath,
                                    content,
                                    basePath.includes('moltbot') ? 'external' : 'local',
                                    eager
                                );
                                discoveredInPath++;
                            }
                        } catch (e) {
                            console.warn(`⚠️ SkillRegistry: Failed to read ${skillMdPath}`, e);
                        }
                    }
                }
            } catch {
                // Handled below if skills_library
            }

            // FALLBACK: Use Vite glob if bridge is offline or returned empty for skills_library
            if (basePath === 'skills_library' && discoveredInPath === 0) {
                console.log('🗺️ SkillRegistry: Bridge offline or empty. Attempting Vite glob fallback for skills_library...');
                try {
                    const modules = import.meta.glob('../../skills_library/*/SKILL.md', { query: '?raw', import: 'default', eager: true });
                    Object.entries(modules).forEach(([path, content]) => {
                        const skillPath = path.replace('../../', '').replace('/SKILL.md', '');
                        const raw = content as string;
                        this.bundledRawCache.set(`${skillPath}/SKILL.md`, raw);
                        this.parseAndRegister(skillPath, raw, 'local', eager);
                    });
                } catch (globError) {
                    console.warn('⚠️ SkillRegistry: Vite glob fallback failed.', globError);
                }
            }
        }

        // 2. Discover conformed workflows
        for (const wfPath of workflowLoadPaths) {
            try {
                const items = await this.listDir(wfPath);
                for (const item of items) {
                    if (!item.isDir && item.name.endsWith('.md')) {
                        const fullPath = `${wfPath}/${item.name}`;
                        const content = await this.readFile(fullPath);
                        if (content) {
                            this.parseAndRegisterWorkflow(fullPath, item.name, content, eager);
                        }
                    }
                }
            } catch {
                // path unavailable
            }
        }

            this.isInitialized = true;
            console.log(`🗺️ SkillRegistry: Discovery complete. Indexed ${this.skills.size} sovereign skills and workflows.`);
        })().finally(() => {
            this.discoveryPromise = null;
        });

        return this.discoveryPromise;
    }

    private extractSkillParts(
        skillPath: string,
        content: string
    ): { metadata: SkillMetadata; instructions: string } | null {
        const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
        if (fmMatch) {
            const loaded = yaml.load(fmMatch[1]) as SkillMetadata;
            if (loaded && loaded.name) {
                return {
                    metadata: loaded,
                    instructions: fmMatch[2].trim(),
                };
            }
        }

        // Legacy split fallback
        const parts = content.split('---');
        if (parts.length >= 3) {
            const loaded = yaml.load(parts[1]) as SkillMetadata;
            if (loaded && loaded.name) {
                return {
                    metadata: loaded,
                    instructions: parts.slice(2).join('---').trim(),
                };
            }
        }

        // Heading-based fallback for frontmatter-less SKILL.md files
        const slug = skillPath.split(/[\\/]/).filter(Boolean).pop();
        if (slug) {
            const firstHeading = content
                .split(/\r?\n/)
                .map((l) => l.trim())
                .find((l) => l.startsWith('#'));
            return {
                metadata: {
                    name: slug,
                    description: firstHeading ? firstHeading.replace(/^#+\s*/, '') : `Sovereign skill: ${slug}`,
                },
                instructions: content.trim(),
            };
        }

        return null;
    }

    private inferSkillDomain(skill: SkillDefinition): string {
        const explicit = skill.metadata.domain || skill.metadata.category || skill.metadata.pack;
        if (typeof explicit === 'string' && explicit.trim()) {
            return explicit.trim().toLowerCase();
        }
        const haystack = `${skill.metadata.name} ${skill.metadata.description || ''} ${skill.path}`.toLowerCase();
        if (/\b(legal|wcab|pdrs|omfs|pleading|depo|courtlistener|labor[\s_-]?code|howell|lien|litigation|8ccr|pqme)\b/.test(haystack)) {
            return 'legal';
        }
        if (/\b(medical|icd10|clinical|hipaa|pathology|radiology)\b/.test(haystack)) {
            return 'medical';
        }
        if (/\b(finance|tax|accounting|ledger|polygon|portfolio|valuation)\b/.test(haystack)) {
            return 'finance';
        }
        if (/\b(business|reddit|radar|marketing|sales|crm|lead|seo|outreach|enterprise|revenue)\b/.test(haystack)) {
            return 'business';
        }
        return 'core';
    }

    private parseAndRegisterWorkflow(
        filePath: string,
        fileName: string,
        content: string,
        eager: boolean = false
    ) {
        try {
            const cleanName = fileName.replace(/\.md$/, '').replace(/^[0-9]+_/, '');
            const key = `wf-${cleanName}`;
            if (this.skills.has(key)) return;

            let description = `Conformed legal workflow: ${cleanName}`;
            
            // Extract first heading or summary line
            const lines = content.split(/\r?\n/);
            for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith('# ') || trimmed.startsWith('## ')) {
                    description = trimmed.replace(/^#+\s*/, '');
                    break;
                }
            }

            this.skills.set(key, {
                path: filePath,
                metadata: {
                    name: cleanName,
                    description,
                    type: 'workflow'
                },
                instructions: eager ? content.trim() : '',
                instructionsLoaded: eager,
                type: 'local'
            });
            console.log(`✅ SkillRegistry: Indexed workflow '${cleanName}'`);
        } catch (e) {
            console.warn(`⚠️ SkillRegistry: Failed to register workflow ${filePath}`, e);
        }
    }

    private parseAndRegister(
        path: string,
        content: string,
        type: 'local' | 'external',
        eager: boolean = false
    ) {
        try {
            const extracted = this.extractSkillParts(path, content);
            if (!extracted) {
                console.warn(`⚠️ SkillRegistry: Invalid SKILL.md format at ${path}.`);
                return;
            }

            const { metadata, instructions } = extracted;
            if (this.skills.has(metadata.name)) {
                return;
            }

            this.skills.set(metadata.name, {
                path,
                metadata,
                instructions: eager ? instructions : '',
                instructionsLoaded: eager,
                type
            });
            console.log(`✅ SkillRegistry: Indexed skill '${metadata.name}' [${type}]`);
        } catch (e) {
            console.error(`❌ SkillRegistry: Failed to parse SKILL.md at ${path}`, e);
        }
    }

    public getSkills(): SkillDefinition[] {
        return Array.from(this.skills.values());
    }

    public getAllSkills(): SkillDefinition[] {
        return Array.from(this.skills.values());
    }

    public getSkill(name: string): SkillDefinition | undefined {
        const direct = this.skills.get(name) || this.skills.get(`wf-${name}`);
        if (direct) return direct;

        const lower = name.toLowerCase();
        for (const skill of this.skills.values()) {
            if (
                skill.metadata.name.toLowerCase() === lower ||
                skill.path.toLowerCase().endsWith(`/${lower}`)
            ) {
                return skill;
            }
        }
        return undefined;
    }

    /**
     * 🔎 Keyword-scored skill lookup for query-aware context injection
     */
    public getRelevantSkills(query: string, maxResults: number = 6): SkillDefinition[] {
        if (!query || !query.trim()) {
            return this.getAllSkills().slice(0, maxResults);
        }
        const tokens = query
            .toLowerCase()
            .split(/[^a-z0-9_-]+/)
            .filter((t) => t.length > 2);
        if (tokens.length === 0) {
            return this.getAllSkills().slice(0, maxResults);
        }

        const scored = this.getAllSkills()
            .map((skill) => {
                const nameLower = skill.metadata.name.toLowerCase();
                const descLower = (skill.metadata.description || '').toLowerCase();
                const tagsLower = Array.isArray(skill.metadata.tags)
                    ? skill.metadata.tags.join(' ').toLowerCase()
                    : '';
                let score = 0;
                for (const token of tokens) {
                    if (nameLower === token) score += 8;
                    else if (nameLower.includes(token)) score += 4;
                    if (tagsLower.includes(token)) score += 3;
                    if (descLower.includes(token)) score += 2;
                }
                return { skill, score };
            })
            .filter((entry) => entry.score > 0)
            .sort((a, b) => b.score - a.score);

        return scored.slice(0, maxResults).map((s) => s.skill);
    }

    /**
     * 📇 Lightweight Progressive Disclosure Index (Antigravity `<skills>` style)
     */
    public getSkillIndex(): SkillIndexEntry[] {
        return Array.from(this.skills.values()).map((skill) => {
            const mdPath = skill.path.endsWith('.md') ? skill.path : `${skill.path}/SKILL.md`;
            return {
                name: skill.metadata.name,
                description: (skill.metadata.description || '').replace(/\s+/g, ' ').trim(),
                path: mdPath,
                domain: this.inferSkillDomain(skill),
            };
        });
    }

    /**
     * 📖 Lazily load and cache the full SKILL.md instruction body on demand
     */
    public async loadSkillInstructions(name: string): Promise<string | null> {
        if (!this.isInitialized && this.skills.size === 0) {
            await this.discover();
        }

        const skill = this.getSkill(name);
        if (!skill) {
            return null;
        }

        if (skill.instructionsLoaded && skill.instructions) {
            return skill.instructions;
        }

        const mdPath = skill.path.endsWith('.md') ? skill.path : `${skill.path}/SKILL.md`;
        const rawContent = (await this.readFile(mdPath)) || this.bundledRawCache.get(mdPath) || '';
        if (!rawContent) {
            return skill.instructions || null;
        }

        let body = '';
        if (skill.metadata.type === 'workflow' && !rawContent.startsWith('---')) {
            body = rawContent.trim();
        } else {
            const extracted = this.extractSkillParts(skill.path, rawContent);
            body = extracted ? extracted.instructions : rawContent.trim();
        }

        skill.instructions = body;
        skill.instructionsLoaded = true;
        return body;
    }

    /**
     * 🧩 Compact skill index formatter for system prompts (progressive disclosure)
     */
    public formatSkillIndexForPrompt(filterDomain?: string): string {
        const index = this.getSkillIndex();
        if (index.length === 0) return '';

        const normalizedDomain = filterDomain?.trim().toLowerCase();
        const filtered =
            !normalizedDomain || normalizedDomain === 'all' || normalizedDomain === 'universal'
                ? index
                : index.filter(
                      (entry) =>
                          entry.domain === normalizedDomain ||
                          entry.domain === 'core' ||
                          (normalizedDomain.includes(entry.domain || '') && Boolean(entry.domain))
                  );

        if (filtered.length === 0) return '';

        const lines = filtered.map(
            (entry) => `- ${entry.name} (${entry.path})${entry.domain ? ` [${entry.domain}]` : ''}: ${entry.description}`
        );

        return [
            '<available_skills>',
            'If a skill is relevant to the current task, load its full SKILL.md instructions on demand (via read_file or loadSkillInstructions) before executing it:',
            ...lines,
            '</available_skills>',
        ].join('\n');
    }

    /**
     * 📝 Backwards-compatible prompt formatter
     * Renders full instructions for loaded skills and compact summaries for unloaded skills.
     */
    public formatSkillsForPrompt(skillsOrDomain?: SkillDefinition[] | string): string {
        if (!Array.isArray(skillsOrDomain)) {
            const domainFilter: string | undefined = skillsOrDomain;
            const targetSkills =
                typeof domainFilter === 'string' &&
                domainFilter !== 'all' &&
                domainFilter !== 'universal'
                    ? this.getAllSkills().filter((s) => {
                          const dom = this.inferSkillDomain(s);
                          const needle = domainFilter.toLowerCase();
                          return dom === needle || dom === 'core' || needle.includes(dom);
                      })
                    : this.getAllSkills();

            if (targetSkills.length === 0) return '';
            const anyLoaded = targetSkills.some((s) => s.instructionsLoaded && s.instructions);
            if (!anyLoaded) {
                return this.formatSkillIndexForPrompt(domainFilter);
            }
            return this.formatSkillsForPrompt(targetSkills);
        }

        if (skillsOrDomain.length === 0) return '';
        return skillsOrDomain
            .map((skill) => {
                const mdPath = skill.path.endsWith('.md') ? skill.path : `${skill.path}/SKILL.md`;
                if (skill.instructionsLoaded && skill.instructions) {
                    return `### Skill: ${skill.metadata.name} (${mdPath})\n${skill.metadata.description}\n\n${skill.instructions}`;
                }
                return `- **${skill.metadata.name}** (${mdPath}): ${skill.metadata.description}`;
            })
            .join('\n\n');
    }

    /**
     * 🧠 Get definitions for Soul Context
     */
    public getSoulContextDefinitions(): string {
        if (!this.isInitialized) return '';

        let context = '\n### AVAILABLE SOVEREIGN SKILLS\n';
        this.skills.forEach((skill) => {
            context += `- **${skill.metadata.name}**: ${skill.metadata.description}\n`;
        });
        context += '\nUse the EXECUTE_SKILL action to invoke these. Example: { "action": "EXECUTE_SKILL", "payload": { "skill": "skill-name", "args": { ... } } }\n';

        return context;
    }

    public getNvidiaSkills(): NvidiaSkill[] {
        return NVIDIA_AGENTIC_SKILLS;
    }

    public getNvidiaBlueprints(): NvidiaAgentBlueprint[] {
        return NVIDIA_AGENT_BLUEPRINTS;
    }

        public async saveCustomSkill(slug: string, markdownContent: string): Promise<boolean> {
        try {
            const path = `skills_library/${slug}/SKILL.md`;
            const result = await skillBridge.nodeInvoke('main', 'fs.write_file', {
                path,
                content: markdownContent
            });
            
            // Re-trigger discovery to load the new skill immediately
            await this.discover();
            return result.success || result.status === 'success';
        } catch (e) {
            console.error('Failed to dynamically write custom skill', e);
            return false;
        }
    }
}

export const skillRegistry = SkillRegistry.getInstance();
