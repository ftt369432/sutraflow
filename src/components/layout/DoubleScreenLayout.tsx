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
    Activity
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

    const navTabs = [
        { id: 'dashboard', label: 'Dashboard Panel', icon: Home, isCode: true },
        { id: 'sutraflow', label: 'Sutraflow Panel', icon: Code2, isCode: true },
        { id: 'browser', label: 'Browser', icon: Globe },
        { id: 'terminal', label: 'Terminal', icon: TerminalIcon },
        { id: 'files', label: 'Files', icon: FolderOpen },
        { id: 'missions', label: 'Live Swarm', icon: Activity },
    ];

    return (
        <div className="h-screen w-screen bg-[#0a0a0f] text-slate-100 flex flex-col overflow-hidden font-sans antialiased">
            {/* 🖥️ PREMIUM GLASSMORPHIC DETACHED HEADER */}
            <div className="h-12 bg-slate-950/90 backdrop-blur-xl border-b border-white/[0.08] flex items-center justify-between px-4 flex-shrink-0 select-none">
                <div className="flex items-center gap-3 shrink-0">
                    <div className="h-7 w-7 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                        <Bot size={15} className="text-white" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[10px] text-blue-400 font-bold uppercase tracking-widest leading-none">
                            SutraFlow Second Screen
                        </span>
                        <span className="text-xs font-semibold text-slate-200 mt-0.5">
                            {getPanelTitle()}
                        </span>
                    </div>
                </div>

                {/* 🧭 SECOND SCREEN MULTI-TAB SWITCHER */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar px-3">
                    {navTabs.map((t) => {
                        const Icon = t.icon;
                        const isCurrent =
                            activePanel === t.id ||
                            (t.id === 'terminal' && activePanel === 'tasks') ||
                            (t.id === 'files' && activePanel === 'ai-drive') ||
                            (t.id === 'missions' && activePanel === 'orchestrator');
                        return (
                            <button
                                key={t.id}
                                onClick={() => setActivePanel(t.id)}
                                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border ${
                                    isCurrent
                                        ? 'bg-indigo-600/25 text-indigo-300 border-indigo-500/40 shadow-sm'
                                        : 'text-slate-400 border-transparent hover:text-slate-200 hover:bg-white/[0.04]'
                                }`}
                            >
                                {t.isCode ? (
                                    <span className="text-[10px] font-mono text-indigo-400 font-bold">&lt;/&gt;</span>
                                ) : (
                                    <Icon size={12} className={isCurrent ? 'text-indigo-400' : 'text-slate-500'} />
                                )}
                                <span>{t.label}</span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {/* Synchronized status badge */}
                    <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                        <div className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse" />
                        <span className="text-[9px] text-emerald-400 font-bold tracking-widest uppercase">Synced</span>
                    </div>

                    <div className="h-4 w-[1px] bg-white/[0.08]" />

                    <button
                        onClick={() => {
                            displayManager.syncState({ type: 'REATTACH_PANEL', panel: activePanel });
                            window.close();
                        }}
                        className="p-2 hover:bg-white/[0.05] active:bg-white/[0.1] rounded-xl transition text-slate-400 hover:text-slate-200"
                        title="Reattach to Main Window"
                    >
                        <Maximize2 size={14} />
                    </button>
                    <button
                        onClick={() => window.close()}
                        className="p-2 hover:bg-red-500/20 active:bg-red-500/30 rounded-xl transition text-slate-400 hover:text-red-400"
                        title="Close Window"
                    >
                        <X size={14} />
                    </button>
                </div>
            </div>

            {/* 📺 IMMERSIVE LIVE PANEL CONTENT AREA */}
            <div className="flex-1 overflow-hidden relative bg-[#060609] flex flex-col">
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
