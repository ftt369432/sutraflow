import { sovereignFs } from '../fs/sovereignFsBridge';
import { useAttachedDriveStore } from '../../store/attachedDriveStore';
import { AIDocument } from '../../types/ai';

export async function resolveAttachedViewportFile(
    activeViewportFile: string,
    activeMissionTitle?: string
): Promise<AIDocument | null> {
    const driveStore = useAttachedDriveStore.getState();
    const findInNodes = (nodes: any[]): any => {
        if (!Array.isArray(nodes)) return null;
        for (const n of nodes) {
            if (n.id === activeViewportFile || n.path === activeViewportFile || n.name === activeViewportFile) return n;
            if (n.children) {
                const found = findInNodes(n.children);
                if (found) return found;
            }
        }
        return null;
    };
    let node: any = null;
    if (Array.isArray(driveStore?.drives)) {
        for (const drive of driveStore.drives) {
            node = findInNodes(drive?.items);
            if (node) break;
        }
    }

    const cleanName = activeViewportFile.split(/[\\/]/).pop() || activeViewportFile;
    const candidatePaths: string[] = [];
    if (node?.path) candidatePaths.push(node.path);
    if (activeViewportFile.includes('\\') || activeViewportFile.includes('/')) {
        candidatePaths.push(activeViewportFile);
    }

    // Active Brain / Memory Vault paths first
    try {
        const rawVault = typeof localStorage !== 'undefined' ? localStorage.getItem('sutraflow_active_memory_vault_v1') : null;
        if (rawVault) {
            const vault = JSON.parse(rawVault);
            if (vault?.rootPath) {
                const root = String(vault.rootPath).replace(/[\\/]+$/, '');
                candidatePaths.push(
                    `${root}/${cleanName}`,
                    `${root}/02_OUTPUT/${cleanName}`,
                    `${root}/01_PROJECTS/${cleanName}`
                );
            }
        }
    } catch { }

    // Local SutraFlow workspace generated docs
    candidatePaths.push(
        `AI_GENERATED_DOCS/${cleanName}`,
        `AI_GENERATED_DOCS/missions/${cleanName}`,
        `C:\\00 apps\\sutraflow\\AI_GENERATED_DOCS\\${cleanName}`,
        cleanName
    );

    if (activeMissionTitle) {
        const safeTitle = activeMissionTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        candidatePaths.push(
            `AI_GENERATED_DOCS/missions/${safeTitle}/${cleanName}`,
            `missions/${safeTitle}/${cleanName}`
        );
    }

    const activeEmail = typeof localStorage !== 'undefined'
        ? (localStorage.getItem('sutraflow_active_account_email') || '').trim().toLowerCase()
        : '';
    const isSovereignOperator = !activeEmail || activeEmail === 'operator@sutraflow.local';

    if (isSovereignOperator) {
        candidatePaths.push(
            `C:\\Users\\Ftt\\genieflowai\\AI_GENERATED_DOCS\\${cleanName}`,
            `G:\\.genieflowai.brain\\${cleanName}`,
            `G:\\.genieflowai.brain\\AI_GENERATED_DOCS\\${cleanName}`,
            `E:\\.genieflowai.brain\\${cleanName}`,
            `E:\\${cleanName}`
        );
    }

    for (const cand of Array.from(new Set(candidatePaths))) {
        try {
            const res = await sovereignFs.readFile({ path: cand });
            if (res?.success && res.content !== undefined) {
                const resolvedSource = (res as any).path || cand;
                return {
                    id: resolvedSource,
                    title: cleanName,
                    content: typeof res.content === 'string' ? res.content : JSON.stringify(res.content, null, 2),
                    type: 'document',
                    metadata: {
                        source: resolvedSource,
                        category: cleanName.endsWith('.md') ? 'markdown' : 'file'
                    }
                } as AIDocument;
            }
        } catch { }
    }
    return null;
}

export async function gatherHqLocalDiskGrounding(
    inputToSend: string,
    pinnedItems: Array<{ id?: string; name?: string }>,
    openViewportTab: (id: string, title?: string, type?: string, content?: string) => void,
    missionGoal?: string
): Promise<string> {
    const trimmedCmd = inputToSend.trim();
    // Never inject unrelated disk folders on pure continuation/synthesis control directives —
    // those must operate strictly on the active mission's conversation history & created files.
    if (trimmedCmd.startsWith('[CONTINUE_EXECUTION]') || trimmedCmd.startsWith('[SYNTHESIZE_NOW]')) {
        return '';
    }

    const lowerInput = inputToSend.toLowerCase();
    const combinedTopic = `${missionGoal || ''} ${inputToSend}`.toLowerCase();
    let localContext = '';

    const bridge = (window as any).electronBridge;
    if (!bridge?.fs?.readFile) return localContext;

    // 1. Layer the user's active Memory Vault Markdown files ONLY if they belong to this mission's domain
    //    (prevents an older Brain like "MY BUSINESS - Law" from bleeding into a new Photography/SaaS chat).
    const activeEmail = typeof localStorage !== 'undefined'
        ? (localStorage.getItem('sutraflow_active_account_email') || '').trim().toLowerCase()
        : '';
    const isSovereignOperator = !activeEmail || activeEmail === 'operator@sutraflow.local';

    const activeBrainRoots: string[] = [];
    try {
        const rawVault = localStorage.getItem('sutraflow_active_memory_vault_v1');
        if (rawVault) {
            const vault = JSON.parse(rawVault);
            if (vault?.rootPath) activeBrainRoots.push(vault.rootPath);
        }
    } catch { }

    // Extract topic keywords from the current mission/prompt to verify relevance before injecting a Brain
    const stopWords = new Set(['about', 'build', 'create', 'draft', 'make', 'need', 'plan', 'project', 'start', 'want', 'with', 'your', 'this', 'that', 'from', 'have', 'into', 'just', 'help', 'business', 'brain', 'new']);
    const topicKeywords = Array.from(new Set(
        combinedTopic
            .replace(/[^a-z0-9\s]/g, ' ')
            .split(/\s+/)
            .filter(w => w.length >= 4 && !stopWords.has(w))
    ));

    const brainCoreFiles = ['VAULT_MANIFEST.md', 'BUSINESS.md', 'AGENTS.md', 'RULES.md', 'CONSTANTPROMPT.md'];
    for (const root of Array.from(new Set(activeBrainRoots))) {
        const cleanRoot = root.replace(/[\\/]+$/, '');
        const loadedFiles: Array<{ fname: string; content: string }> = [];
        for (const fname of brainCoreFiles) {
            try {
                const res = await bridge.fs.readFile({ path: `${cleanRoot}/${fname}` });
                if (res?.success && res.content) {
                    loadedFiles.push({ fname, content: res.content });
                }
            } catch { }
        }
        if (loadedFiles.length === 0) continue;

        // Check whether this Brain actually matches the current conversation topic (or was explicitly referenced)
        const brainBlob = `${cleanRoot} ${loadedFiles.map(f => f.content.slice(0, 1200)).join(' ')}`.toLowerCase();
        const explicitlyReferenced = lowerInput.includes('my vault') || lowerInput.includes('my brain') || lowerInput.includes('vault manifest');
        const hasTopicMatch = topicKeywords.length === 0 || topicKeywords.some(kw => brainBlob.includes(kw));

        if (explicitlyReferenced || hasTopicMatch) {
            for (const f of loadedFiles) {
                localContext += `\n\n[ACTIVE BRAIN LAYER — ${f.fname} (${cleanRoot})]:\n${f.content.slice(0, 8000)}\n`;
            }
        }
    }

    // 2. Host Master Manifest is ONLY grounded for explicit "master manifest" queries in Sovereign Operator mode
    const isExplicitMasterManifestRequest = /master\s*man[a-z]*f[a-z]*st/i.test(inputToSend);
    if (isSovereignOperator && isExplicitMasterManifestRequest) {
        const candidatePaths = [
            'G:\\.genieflowai.brain\\MASTER_MANIFEST.md',
            'H:\\My Drive\\.GENIEFLOW_MASTER\\MASTER_MANIFEST.md',
            'G:\\My Drive\\.GENIEFLOW_MASTER\\MASTER_MANIFEST.md',
            'E:\\.genieflowai.brain\\MASTER_MANIFEST.md',
            'I:\\.genieflowai.brain\\MASTER_MANIFEST.md',
        ];

        for (const cp of candidatePaths) {
            try {
                const res = await bridge.fs.readFile({ path: cp });
                if (res?.success && res.content) {
                    const excerpt = res.content.length > 45000
                        ? res.content.substring(0, 45000) + '\n\n...[Manifest continues]'
                        : res.content;
                    localContext += `\n\n[VERIFIED MASTER MANIFEST ATTACHMENT FROM ${cp}]:\n${excerpt}\n`;

                    if (/find|open|view|show|inspect|locate|manifest|manfiest/i.test(lowerInput)) {
                        openViewportTab(cp, 'MASTER MANIFEST', 'document', res.content);
                    }
                    break;
                }
            } catch { }
        }
    }

    const trimmed = inputToSend.trim();
    const rawTerms = trimmed
        .replace(/^(do you see|check|inspect|audit|read|show me|find|where is|open)\s+/i, '')
        .split(/[\s,]+/)
        .map((w) => w.replace(/[^a-zA-Z0-9_.-]/g, ''))
        .filter((w) => w.length >= 4 && !['file', 'pinned', 'record', 'drive', 'master', 'please', 'there', 'what', 'have'].includes(w.toLowerCase()));

    if (rawTerms.length > 0) {
        const drives = useAttachedDriveStore.getState().drives || [];
        for (const d of drives) {
            const scanItems = (nodes: any[]): any => {
                for (const n of nodes) {
                    if (!n.isFolder && rawTerms.some((term) => n.name.toLowerCase().includes(term.toLowerCase()))) {
                        return n;
                    }
                    if (n.children) {
                        const sub = scanItems(n.children);
                        if (sub) return sub;
                    }
                }
                return null;
            };
            const matchedNode = d.items ? scanItems(d.items) : null;
            if (matchedNode && matchedNode.path) {
                try {
                    const res = await sovereignFs.readFile({ path: matchedNode.path });
                    if (res?.success && res.content) {
                        localContext += `\n\n[AUTO-DISCOVERED ATTACHED RECORD (${matchedNode.name} - ${matchedNode.path})]:\n${typeof res.content === 'string' ? res.content.slice(0, 32000) : JSON.stringify(res.content).slice(0, 32000)}\n`;
                        break;
                    }
                } catch { }
            }
        }
    }

    const isSearchRequest = /(search|find|locate|lookup|look for)\s+(file|doc|case|brief|petition|record|template|folder|\b[a-zA-Z0-9_\-.]{3,}\b)/i.test(inputToSend);
    if (isSovereignOperator && isSearchRequest && bridge?.shell?.exec) {
        const match = inputToSend.match(/(?:search|find|locate|lookup|look for)\s+(?:for\s+)?(?:file|doc|case|brief|petition|record|template|folder\s+)?['"]?([^'"]+)['"]?/i);
        const queryTerm = match ? match[1].trim().replace(/['"`$;]/g, '') : '';
        if (queryTerm && queryTerm.length > 2 && !queryTerm.toLowerCase().includes('drive')) {
            try {
                const cmd = `powershell -NoProfile -Command "Get-ChildItem -Path 'G:\\.genieflowai.brain', 'H:\\My Drive\\.GENIEFLOW_MASTER', 'G:\\My Drive\\.GENIEFLOW_MASTER', 'E:\\.genieflowai.brain' -Filter '*${queryTerm}*' -Recurse -Depth 3 -ErrorAction SilentlyContinue | Select-Object -First 15 FullName"`;
                const sRes = await bridge.shell.exec({ command: cmd });
                if (sRes?.success && sRes.stdout) {
                    const foundFiles = sRes.stdout.split(/\r?\n/).map((l: string) => l.trim()).filter((l: string) => l && (l.includes('\\') || l.includes('/')));
                    if (foundFiles.length > 0) {
                        localContext += `\n\n[VERIFIED DISK SEARCH RESULTS FOR "${queryTerm}"]:\nFound ${foundFiles.length} matching files on attached drives:\n${foundFiles.map((f: string) => `- ${f}`).join('\n')}\n`;
                    }
                }
            } catch { }
        }
    }

    for (const item of pinnedItems) {
        const itemPath = item.id || item.name;
        if (itemPath && (itemPath.includes('\\') || itemPath.includes('/'))) {
            try {
                const pRes = await bridge.fs.readFile({ path: itemPath });
                if (pRes?.success && pRes.content) {
                    localContext += `\n\n[PINNED FILE: ${item.name || itemPath}]\n${pRes.content.substring(0, 16000)}\n`;
                }
            } catch { }
        }
    }

    return localContext;
}
