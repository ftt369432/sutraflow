import React, { useEffect, useState } from 'react';
import { displayManager } from '../../services/ui/DisplayManager';
import { useAuth } from '../../contexts/AuthContext';
import { 
    Bot, 
    X, 
    Maximize2, 
    Globe, 
    Sparkles, 
    FolderOpen, 
    MailOpen, 
    PlayCircle,
    Home,
    Code2,
    Terminal as TerminalIcon,
    Activity,
    LayoutGrid as Layout
} from 'lucide-react';
import UnifiedCanvasSystem from '../canvas/UnifiedCanvasSystem';
import SovereignDocViewer from '../canvas/SovereignDocViewer';
import { GenieDriveTree } from '../geniedrive/GenieDriveTree';
import EmailPage from '../../pages/EmailPage';
import { UnifiedTaskOrchestrator } from '../ai/UnifiedTaskOrchestrator';
import { SutraTerminal } from '../terminal/SutraTerminal';
import { BrowserPanel } from '../browser/BrowserPanel';
import { LiveOodarStream } from '../agents/OodarThoughtStream';

interface DoubleScreenLayoutProps {
    panelType: string;
}

export const DoubleScreenLayout: React.FC<DoubleScreenLayoutProps> = ({ panelType }) => {
    const { user } = useAuth();
    const baseOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:3000';
    const [activePanel, setActivePanel] = useState<string>(panelType || 'dashboard');
    const [dashboardView, setDashboardView] = useState<'master' | 'app'>('master');

    useEffect(() => {
        if (panelType) {
            setActivePanel(panelType);
        }
    }, [panelType]);
    
    // Immersive glassmorphic and reactive state initialization from localStorage
    const [panelState, setPanelState] = useState<any>(() => {
        try {
            const saved = localStorage.getItem('genieflow_canvases');
            const currentCanvases = saved ? JSON.parse(saved) : [];
            const activeCanvasId = localStorage.getItem('genieflow_active_canvas') || undefined;
            const canvasViewMode = localStorage.getItem('genieflow_canvas_view_mode') || 'canvas';
            
            const savedBrowserUrl = localStorage.getItem('genieflow_browser_url') || `${baseOrigin}/dashboards/master_dashboard.html`;
            const savedBrowserComp = localStorage.getItem('genieflow_browser_compatibility') !== 'false';

            return { 
                currentCanvases, 
                activeCanvasId, 
                canvasViewMode,
                browserUrl: savedBrowserUrl,
                browserCompatibilityMode: savedBrowserComp
            };
        } catch {
            return {
                currentCanvases: [],
                activeCanvasId: undefined,
                canvasViewMode: 'canvas',
                browserUrl: `${baseOrigin}/dashboards/master_dashboard.html`,
                browserCompatibilityMode: true
            };
        }
    });

    useEffect(() => {
        // Listen for state updates from the main window
        const unsubscribe = displayManager.subscribe((data) => {
            if (data.type === 'SYNC_STATE' && data.panel === activePanel) {
                setPanelState((prev: any) => ({
                    ...prev,
                    ...data.state
                }));
            }
            if (data.type === 'UPDATE_CANVAS_VIEW_MODE') {
                setPanelState((prev: any) => ({
                    ...prev,
                    canvasViewMode: data.viewMode
                }));
            }
            if (data.type === 'REATTACH_ALL') {
                window.close();
            }
        });

        // Notify main window that we are ready
        displayManager.syncState({ type: 'DETACHED_WINDOW_READY', panel: activePanel });

        return unsubscribe;
    }, [activePanel]);

    // Immersive title helper
    const getPanelTitle = () => {
        switch (activePanel) {
            case 'dashboard':
                return 'SutraFlow Master Operations Dashboard';
            case 'sutraflow':
                return 'SutraFlow Sovereign Workspace';
            case 'terminal':
            case 'tasks':
                return 'SutraFlow Sovereign Terminal';
            case 'html':
                return 'SutraFlow HTML Deliverable Viewer';
            case 'canvas':
                return panelState.canvasViewMode === 'viewer' ? 'Sovereign Document Viewer' : 'AI Canvas Workspace';
            case 'ai-drive':
            case 'files':
                return 'Memory Vault & Drive Explorer';
            case 'email':
                return 'AI Email Automation Hub';
            case 'missions':
            case 'orchestrator':
                return 'OODAR Swarm Task Orchestrator';
            case 'browser':
                return 'Conscious Co-Pilot Web Browser';
            default:
                return activePanel.charAt(0).toUpperCase() + activePanel.slice(1);
        }
    };

    const [showAddMenu, setShowAddMenu] = useState(false);
    const [builtApps, setBuiltApps] = useState<Array<{ name: string; title: string; path: string; url: string; modifiedAt: string }>>([]);
    const [activeAppUrl, setActiveAppUrl] = useState('');
    const [appTick, setAppTick] = useState(0);

    const normalizePanelId = (raw: string) => {
        if (raw === 'tasks') return 'terminal';
        if (raw === 'ai-drive') return 'files';
        if (raw === 'orchestrator') return 'missions';
        if (raw === 'sutraflow') return 'app-preview';
        return raw || 'app-preview';
    };

    const ALL_DETACHED_TABS = [
        { id: 'app-preview', label: 'App Preview', icon: Layout, isCode: false },
        { id: 'dashboard', label: 'Dashboard', icon: Home, isCode: true },
        { id: 'browser', label: 'Browser', icon: Globe, isCode: false },
        { id: 'terminal', label: 'Terminal', icon: TerminalIcon, isCode: false },
        { id: 'files', label: 'Files', icon: FolderOpen, isCode: false },
        { id: 'missions', label: 'Live Swarm', icon: Activity, isCode: false },
    ];

    const [openTabIds, setOpenTabIds] = useState<string[]>(() => {
        const initial = normalizePanelId(panelType || 'app-preview');
        return [initial];
    });

    useEffect(() => {
        const norm = normalizePanelId(activePanel);
        setOpenTabIds((prev) => (prev.includes(norm) ? prev : [...prev, norm]));
    }, [activePanel]);

    useEffect(() => {
        fetch('/api/fs/apps')
            .then((r) => r.json())
            .then((d) => {
                if (d?.success && Array.isArray(d.apps)) {
                    setBuiltApps(d.apps);
                    setActiveAppUrl((prev) => prev || d.apps[0]?.url || '');
                }
            })
            .catch(() => {});
    }, []);

    const navTabs = ALL_DETACHED_TABS.filter((t) => openTabIds.includes(t.id));

    const closeDetachedTab = (e: React.MouseEvent, tabId: string) => {
        e.stopPropagation();
        const remaining = openTabIds.filter((id) => id !== tabId);
        if (remaining.length === 0) {
            window.close();
            return;
        }
        setOpenTabIds(remaining);
        if (normalizePanelId(activePanel) === tabId) {
            setActivePanel(remaining[remaining.length - 1]);
        }
    };

    return (
        <div className="h-screen w-screen bg-[#0a0a0f] text-slate-100 flex flex-col overflow-hidden font-sans antialiased">
            {/* 🖥️ COMPACT ANTIGRAVITY-STYLE SECOND SCREEN HEADER */}
            <div className="h-10 bg-slate-950/95 backdrop-blur-xl border-b border-white/[0.08] flex items-center justify-between px-3 flex-shrink-0 select-none gap-2">
                <div className="flex items-center gap-2 shrink-0">
                    <div className="h-6 w-6 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-500/20">
                        <Bot size={13} className="text-white" />
                    </div>
                    <span className="text-xs font-semibold text-slate-200 hidden sm:inline truncate max-w-[180px]">
                        {getPanelTitle()}
                    </span>
                </div>

                {/* 🧭 COMPACT CLOSABLE TAB BAR + '+' MENU */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar flex-1 min-w-0 px-1">
                    {navTabs.map((t) => {
                        const Icon = t.icon;
                        const isCurrent = normalizePanelId(activePanel) === t.id;
                        return (
                            <div
                                key={t.id}
                                onClick={() => setActivePanel(t.id)}
                                className={`group flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium transition-all cursor-pointer border shrink-0 ${
                                    isCurrent
                                        ? 'bg-white/10 text-white border-white/15 shadow-2xs font-semibold'
                                        : 'text-slate-400 border-transparent hover:text-slate-200 hover:bg-white/[0.04]'
                                }`}
                            >
                                {t.isCode ? (
                                    <span className="text-[10px] font-mono text-indigo-400 font-bold">&lt;/&gt;</span>
                                ) : (
                                    <Icon size={12} className={isCurrent ? 'text-indigo-400' : 'text-slate-500'} />
                                )}
                                <span>{t.label}</span>
                                <button
                                    onClick={(e) => closeDetachedTab(e, t.id)}
                                    className={`p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-rose-400 transition-opacity cursor-pointer ${
                                        isCurrent ? 'opacity-75 hover:opacity-100' : 'opacity-0 group-hover:opacity-80'
                                    }`}
                                    title={`Close ${t.label}`}
                                >
                                    <X size={10} />
                                </button>
                            </div>
                        );
                    })}

                    <div className="relative shrink-0">
                        <button
                            onClick={() => setShowAddMenu((v) => !v)}
                            className="px-1.5 py-0.5 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06] text-xs font-bold cursor-pointer"
                            title="Open Tab"
                        >
                            +
                        </button>
                        {showAddMenu && (
                            <div className="absolute left-0 top-7 w-44 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-1 z-50 text-xs">
                                {ALL_DETACHED_TABS.map((opt) => {
                                    const OptIcon = opt.icon;
                                    return (
                                        <button
                                            key={opt.id}
                                            onClick={() => {
                                                setOpenTabIds((prev) => (prev.includes(opt.id) ? prev : [...prev, opt.id]));
                                                setActivePanel(opt.id);
                                                setShowAddMenu(false);
                                            }}
                                            className="w-full px-2 py-1.5 text-left rounded-lg hover:bg-slate-800 flex items-center gap-2 text-slate-200 cursor-pointer"
                                        >
                                            <OptIcon size={12} className="text-indigo-400" />
                                            <span>{opt.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    <div className="hidden md:flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                        <div className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse" />
                        <span className="text-[9px] text-emerald-400 font-bold tracking-wider uppercase">Synced</span>
                    </div>

                    <button
                        onClick={() => {
                            displayManager.syncState({ type: 'REATTACH_PANEL', panel: activePanel });
                            window.close();
                        }}
                        className="p-1.5 hover:bg-white/[0.06] rounded-lg transition text-slate-400 hover:text-slate-200 cursor-pointer"
                        title="Reattach to Main Window"
                    >
                        <Maximize2 size={13} />
                    </button>
                    <button
                        onClick={() => window.close()}
                        className="p-1.5 hover:bg-red-500/20 rounded-lg transition text-slate-400 hover:text-red-400 cursor-pointer"
                        title="Close Window"
                    >
                        <X size={13} />
                    </button>
                </div>
            </div>

            {/* 📺 IMMERSIVE LIVE PANEL CONTENT AREA */}
            <div className="flex-1 overflow-hidden relative bg-[#060609] flex flex-col">
                {/* 📱 APP PREVIEW PANEL */}
                {normalizePanelId(activePanel) === 'app-preview' && (
                    <div className="flex-1 w-full h-full flex flex-col overflow-hidden bg-slate-950">
                        <div className="h-9 px-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 text-[11px] shrink-0">
                            <div className="flex items-center gap-2 min-w-0">
                                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                                <select
                                    value={activeAppUrl}
                                    onChange={(e) => { setActiveAppUrl(e.target.value); setAppTick((t) => t + 1); }}
                                    className="bg-slate-950 border border-slate-700 text-slate-200 rounded-md px-2 py-0.5 text-[11px] max-w-[300px] truncate"
                                >
                                    {builtApps.map((app) => (
                                        <option key={app.path} value={app.url}>{app.name}</option>
                                    ))}
                                </select>
                            </div>
                            <button
                                onClick={() => setAppTick((t) => t + 1)}
                                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-semibold cursor-pointer"
                            >
                                Reload
                            </button>
                        </div>
                        {activeAppUrl ? (
                            <iframe
                                key={`${activeAppUrl}-${appTick}`}
                                src={`${activeAppUrl}${activeAppUrl.includes('?') ? '&' : '?'}t=${appTick}`}
                                title="Built App Preview"
                                sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
                                className="w-full h-full border-0 bg-white flex-1"
                            />
                        ) : (
                            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                                No HTML apps found in workspace yet.
                            </div>
                        )}
                    </div>
                )}
                {/* 🧭 DASHBOARD PANEL */}
                {activePanel === 'dashboard' && (
                    <div className="flex-1 w-full h-full flex flex-col overflow-hidden bg-slate-950">
                        <div className="h-9 px-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[11px] shrink-0">
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                <span className="text-slate-300 font-bold uppercase tracking-wider text-[10px]">Operations View:</span>
                            </div>
                            <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                                <button
                                    onClick={() => setDashboardView('master')}
                                    className={`px-2.5 py-0.5 rounded text-[10px] font-semibold transition cursor-pointer ${
                                        dashboardView === 'master' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                                    }`}
                                >
                                    Memory Vault Hub
                                </button>
                                <button
                                    onClick={() => setDashboardView('app')}
                                    className={`px-2.5 py-0.5 rounded text-[10px] font-semibold transition cursor-pointer ${
                                        dashboardView === 'app' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                                    }`}
                                >
                                    Life In Action
                                </button>
                            </div>
                        </div>
                        <iframe
                            src={dashboardView === 'master' ? `${baseOrigin}/dashboards/master_dashboard.html` : `${baseOrigin}/dashboard`}
                            title="SutraFlow Master Dashboard"
                            className="w-full h-full border-0 bg-transparent flex-1"
                            sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
                        />
                    </div>
                )}

                {/* 🖥️ SUTRAFLOW WORKSPACE PANEL */}
                {activePanel === 'sutraflow' && (
                    <div className="flex-1 w-full h-full flex flex-col overflow-hidden bg-slate-950">
                        <iframe
                            src={`${baseOrigin}/workbench`}
                            title="SutraFlow Auxiliary Workspace"
                            className="w-full h-full border-0 bg-transparent"
                            sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
                        />
                    </div>
                )}

                {/* 💻 TERMINAL PANEL */}
                {(activePanel === 'terminal' || activePanel === 'tasks') && (
                    <div className="flex-1 w-full h-full flex flex-col overflow-hidden">
                        <SutraTerminal className="h-full w-full" />
                    </div>
                )}

                {/* 📄 HTML DELIVERABLE VIEWER */}
                {activePanel === 'html' && (
                    <div className="flex-1 w-full h-full flex flex-col overflow-hidden bg-slate-950">
                        <iframe
                            src={panelState.browserUrl || `${baseOrigin}/dashboards/master_dashboard.html`}
                            title="HTML Viewer"
                            className="w-full h-full border-0 bg-white"
                            sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
                        />
                    </div>
                )}

                {/* 🎨 CANVAS / SOVEREIGN VIEWER */}
                {activePanel === 'canvas' && (
                    <div className="flex-1 flex flex-col overflow-hidden">
                        {/* ⚖️ Premium Glassmorphic Switcher (Canvas ↔ Sovereign Viewer) */}
                        <div className="flex-shrink-0 bg-slate-950/40 border-b border-white/[0.03] p-2 flex items-center justify-between">
                            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-950/60 border border-white/[0.03]">
                                <button
                                    onClick={() => {
                                        setPanelState((prev: any) => ({ ...prev, canvasViewMode: 'canvas' }));
                                        displayManager.syncState({ type: 'UPDATE_CANVAS_VIEW_MODE', viewMode: 'canvas' });
                                    }}
                                    className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded transition-all ${
                                        panelState.canvasViewMode === 'canvas'
                                            ? 'bg-blue-600/30 text-blue-300 shadow border border-blue-500/20'
                                            : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.02]'
                                    }`}
                                >
                                    Canvas
                                </button>
                                <button
                                    onClick={() => {
                                        setPanelState((prev: any) => ({ ...prev, canvasViewMode: 'viewer' }));
                                        displayManager.syncState({ type: 'UPDATE_CANVAS_VIEW_MODE', viewMode: 'viewer' });
                                    }}
                                    className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded transition-all ${
                                        panelState.canvasViewMode === 'viewer'
                                            ? 'bg-blue-600/30 text-blue-300 shadow border border-blue-500/20'
                                            : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.02]'
                                    }`}
                                >
                                    ⚖️ Sovereign Viewer
                                </button>
                            </div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mr-2 select-none">
                                {panelState.canvasViewMode === 'viewer' ? 'Document Review Mode' : 'AI Canvas Mode'}
                            </span>
                        </div>

                        {panelState.canvasViewMode === 'viewer' ? (
                            <SovereignDocViewer
                                documents={(panelState.currentCanvases || []).map((c: any) => ({
                                    id: c.id,
                                    title: c.title,
                                    content: c.content,
                                    mimeType: 'text/markdown'
                                }))}
                                activeDocumentId={panelState.activeCanvasId}
                                onDocumentSelect={(id) => {
                                    setPanelState((prev: any) => ({ ...prev, activeCanvasId: id }));
                                    displayManager.syncState({ type: 'SELECT_CANVAS', canvasId: id });
                                }}
                                onContentChange={(id, content) => {
                                    setPanelState((prev: any) => {
                                        const updated = (prev.currentCanvases || []).map((c: any) => 
                                            c.id === id ? { ...c, content } : c
                                        );
                                        return { ...prev, currentCanvases: updated };
                                    });
                                    displayManager.syncState({ type: 'UPDATE_CANVAS', canvasId: id, content });
                                }}
                                renderFileTree={() => (
                                    <GenieDriveTree
                                        onFileSelect={(file) => {
                                            displayManager.syncState({ 
                                                type: 'FILE_OPENED', 
                                                file: {
                                                    id: file.id,
                                                    title: file.name,
                                                    content: file.content || '',
                                                    mimeType: file.mime_type || 'application/pdf',
                                                    fileId: file.id
                                                } 
                                            });
                                        }}
                                        className="h-full"
                                    />
                                )}
                            />
                        ) : (
                            <UnifiedCanvasSystem
                                activeCanvasId={panelState.activeCanvasId}
                                onCanvasChange={(id, content) => {
                                    displayManager.syncState({ type: 'UPDATE_CANVAS', canvasId: id, content });
                                }}
                            />
                        )}
                    </div>
                )}

                {/* 📂 REAL LIVE AI DRIVE / MEMORY VAULT FILES */}
                {(activePanel === 'ai-drive' || activePanel === 'files') && (
                    <div className="flex-1 flex flex-col overflow-hidden p-6">
                        <div className="mb-4 flex-shrink-0 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <FolderOpen className="h-5 w-5 text-blue-400" />
                                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Memory Vault & Attached Drives</h3>
                            </div>
                            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 font-mono">
                                Active Local & Cloud Vaults
                            </span>
                        </div>
                        <div className="flex-1 overflow-y-auto bg-slate-950/40 border border-white/[0.05] rounded-2xl p-4">
                            <GenieDriveTree 
                                onFileSelect={(file) => {
                                    displayManager.syncState({ 
                                        type: 'FILE_OPENED', 
                                        file: {
                                            id: file.id,
                                            title: file.name,
                                            content: file.content || '',
                                            mimeType: file.mime_type || 'application/pdf',
                                            fileId: file.id
                                        } 
                                    });
                                }} 
                                className="h-full" 
                            />
                        </div>
                    </div>
                )}

                {/* 📧 REAL LIVE EMAIL AUTOMATION HUB */}
                {activePanel === 'email' && (
                    <div className="flex-1 flex flex-col overflow-hidden">
                        <div className="p-4 bg-slate-950/20 border-b border-white/[0.02] flex items-center gap-2 flex-shrink-0">
                            <MailOpen className="h-4 w-4 text-indigo-400" />
                            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">Detached Multi-Screen Mailroom</span>
                        </div>
                        <div className="flex-1 overflow-hidden">
                            <EmailPage />
                        </div>
                    </div>
                )}

                {/* 🤖 REAL LIVE OODAR AGENT TASK ORCHESTRATOR */}
                {(activePanel === 'missions' || activePanel === 'orchestrator') && (
                    <div className="flex-1 flex flex-col overflow-y-auto p-6 bg-[#08080c] gap-4">
                        <div className="flex-shrink-0 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <PlayCircle className="h-5 w-5 text-indigo-400" />
                                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">OODAR Loop Executive Swarm</h3>
                            </div>
                            <span className="text-[10px] text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/20 font-bold uppercase tracking-wide">
                                Active Orchestration
                            </span>
                        </div>
                        <div className="rounded-2xl border border-white/[0.06] overflow-hidden bg-slate-950/60">
                            <LiveOodarStream />
                        </div>
                        <div className="flex-1 bg-slate-950/30 border border-white/[0.05] rounded-2xl p-4 min-h-0">
                            <UnifiedTaskOrchestrator 
                                isVisible={true} 
                                onToggle={() => {}} 
                                userId={user?.id}
                            />
                        </div>
                    </div>
                )}

                {/* 🌐 PREMIUM WEB CO-PILOT BROWSER PANEL */}
                {activePanel === 'browser' && (
                    <div className="flex-1 flex flex-col overflow-hidden">
                        <BrowserPanel
                            initialUrl=""
                            title="Second Screen Co-Pilot Browser"
                            onClose={() => window.close()}
                        />
                    </div>
                )}
            </div>

            {/* ⚡️ CONNECTION FOOTER */}
            <div className="h-6 bg-slate-950/80 border-t border-white/[0.04] flex items-center justify-between px-4 flex-shrink-0 text-[9px] text-slate-500 font-bold uppercase tracking-wider select-none">
                <div className="flex items-center gap-2">
                    <Sparkles size={9} className="text-blue-400" />
                    <span>Real-Time Second Screen Synchronization Active</span>
                </div>
                <span>SutraFlow Sovereign OS</span>
            </div>
        </div>
    );
};
