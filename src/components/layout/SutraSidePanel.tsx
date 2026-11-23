import React, { useState } from 'react';
import {
  X,
  Maximize2,
  Minimize2,
  ExternalLink,
  RotateCcw,
  Globe,
  Home,
  Folder,
  Wrench,
  Activity,
  Layers,
  ChevronRight,
  Sparkles,
  Bot,
  LayoutGrid,
  CheckCircle2,
  Clock,
  Terminal as TerminalIcon,
  FileText,
  Scale,
  ShieldCheck,
  Cpu,
  Plus,
  Code2,
  Monitor
} from 'lucide-react';
import { useUIStore, SidePanelTabType } from '../../store/uiStore';
import { BrowserPanel } from '../browser/BrowserPanel';
import { GenieDriveTree } from '../geniedrive/GenieDriveTree';
import { displayManager } from '../../services/ui/DisplayManager';
import { LiveOodarStream } from '../agents/OodarThoughtStream';
import { SutraTerminal } from '../terminal/SutraTerminal';
import { cn } from '../../lib/utils';
import { BRAND_CONFIG } from '../../config/brand';

interface SideTab {
  id: SidePanelTabType;
  label: string;
  icon: React.ElementType;
  isCodeIcon?: boolean;
  url?: string;
  closable?: boolean;
}

export function SutraSidePanel() {
  const { sidePanelOpen, sidePanelTab, setSidePanelTab, toggleSidePanel } = useUIStore();
  const [isExpanded, setIsExpanded] = useState(false);
  const [dashboardView, setDashboardView] = useState<'app' | 'master'>('master');
  const [showAddMenu, setShowAddMenu] = useState(false);

  // Dynamic tabs mirroring Antigravity double-screen setup
  const originHost = typeof window !== 'undefined' ? window.location.host : '127.0.0.1:3000';
  const baseOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:3000';

  const [tabs, setTabs] = useState<SideTab[]>([
    { id: 'dashboard', label: 'Dashboard Panel', icon: Home, isCodeIcon: true },
    { id: 'sutraflow' as any, label: 'Sutraflow Panel', icon: Code2, isCodeIcon: true },
    { id: 'browser', label: originHost, icon: Globe },
    { id: 'tasks' as any, label: 'Terminal', icon: TerminalIcon },
    { id: 'files', label: 'Files', icon: Folder },
    { id: 'missions', label: 'Live Swarm', icon: Activity },
  ]);

  if (!sidePanelOpen) return null;

  // 🖥️ POP-OUT FOR DOUBLE SCREEN SETUP
  const handlePopout = () => {
    const width = Math.min(window.screen.availWidth * 0.85, 1360);
    const height = Math.min(window.screen.availHeight * 0.9, 900);
    const left = Math.max(window.screen.availWidth - width - 40, 20);
    const top = 40;

    const tabStr = String(sidePanelTab || 'dashboard');
    let panelRoute = 'dashboard';
    if (tabStr.startsWith('sutraflow')) {
      panelRoute = 'sutraflow';
    } else if (tabStr.startsWith('browser')) {
      panelRoute = 'browser';
    } else if (tabStr.startsWith('tasks') || tabStr.startsWith('terminal')) {
      panelRoute = 'terminal';
    } else if (tabStr.startsWith('files')) {
      panelRoute = 'files';
    } else if (tabStr.startsWith('missions')) {
      panelRoute = 'missions';
    } else {
      panelRoute = 'dashboard';
    }

    const targetUrl = `${baseOrigin}/detached/${panelRoute}`;

    const popoutWin = window.open(
      targetUrl,
      `SutraFlow_SecondaryScreen`,
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes,status=no`
    );

    if (popoutWin) {
      console.log(`🖥️ Popped out ${panelRoute} for double-screen monitor at:`, targetUrl);
      displayManager.syncState({ type: 'DOUBLE_SCREEN_POPOUT', panel: panelRoute, url: targetUrl });
    }
  };

  const addNewTab = (type: SidePanelTabType, label: string, icon: React.ElementType) => {
    const newId = `${type}-${Date.now()}` as SidePanelTabType;
    setTabs(prev => [...prev, { id: newId, label, icon, closable: true }]);
    setSidePanelTab(newId);
    setShowAddMenu(false);
  };

  return (
    <aside
      className={cn(
        "h-full flex flex-col border-l border-slate-200 dark:border-slate-800 bg-white/98 dark:bg-[#0c1017]/98 backdrop-blur-xl transition-all duration-300 z-40 shadow-2xl overflow-hidden shrink-0 select-none",
        isExpanded ? "w-full md:w-[760px] lg:w-[940px]" : "w-full md:w-[500px] lg:w-[580px]"
      )}
    >
      {/* 🧭 ANTIGRAVITY DOUBLE-SCREEN TOP TAB BAR */}
      <div className="h-11 border-b border-slate-200/90 dark:border-slate-800/90 px-2 flex items-center justify-between bg-slate-100/70 dark:bg-slate-900/80 shrink-0">

        {/* Navigation Tabs (Dashboard Panel | Sutraflow Panel | localhost:3001 | Terminal | +) */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1 flex-1 min-w-0 pr-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = sidePanelTab === tab.id;
            return (
              <div
                key={tab.id}
                onClick={() => setSidePanelTab(tab.id)}
                className={cn(
                  "flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer shrink-0 border",
                  isActive
                    ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 border-slate-300 dark:border-slate-700 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800/40"
                )}
                title={tab.label}
              >
                {tab.isCodeIcon ? (
                  <span className="text-[10px] font-mono text-indigo-500 dark:text-indigo-400 font-bold">&lt;/&gt;</span>
                ) : (
                  <Icon size={12} className={isActive ? "text-indigo-500 dark:text-indigo-400" : "text-slate-500"} />
                )}
                <span className="truncate max-w-[120px]">{tab.label}</span>
                {tab.closable && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setTabs(prev => prev.filter(t => t.id !== tab.id));
                      if (sidePanelTab === tab.id) setSidePanelTab('dashboard');
                    }}
                    className="p-0.5 rounded hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-400 hover:text-rose-400 ml-0.5"
                  >
                    <X size={10} />
                  </button>
                )}
              </div>
            );
          })}

          {/* Plus button to add tabs */}
          <div className="relative shrink-0">
            <button
              onClick={() => setShowAddMenu(!showAddMenu)}
              className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 transition"
              title="Add Panel / Viewport"
            >
              <Plus size={13} />
            </button>

            {showAddMenu && (
              <div className="absolute left-0 top-8 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl p-1.5 z-50 text-xs">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200 dark:border-slate-800 mb-1">
                  Open Panel View
                </div>
                <button
                  onClick={() => addNewTab('dashboard', 'Master Dashboard', Home)}
                  className="w-full px-2 py-1.5 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <Home size={13} className="text-indigo-400" />
                  <span>Master Operations</span>
                </button>
                <button
                  onClick={() => addNewTab('browser', 'Legal Browser', Globe)}
                  className="w-full px-2 py-1.5 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <Globe size={13} className="text-cyan-400" />
                  <span>EAMS / WCAB Browser</span>
                </button>
                <button
                  onClick={() => addNewTab('tasks', 'Terminal Session', TerminalIcon)}
                  className="w-full px-2 py-1.5 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <TerminalIcon size={13} className="text-emerald-400" />
                  <span>Interactive Terminal</span>
                </button>
                <button
                  onClick={() => addNewTab('files', 'Drive Vaults', Folder)}
                  className="w-full px-2 py-1.5 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <Folder size={13} className="text-amber-400" />
                  <span>Client File Vaults</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 🖥️ RIGHT WINDOW CONTROLS (Pop-out for Double Screen | Maximize | Close) */}
        <div className="flex items-center gap-1 shrink-0 ml-1 border-l border-slate-200 dark:border-slate-800 pl-2">
          {/* POP-OUT / DETACH FOR DOUBLE SCREEN */}
          <button
            onClick={handlePopout}
            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition"
            title="Pop out panel into separate window (Double Screen Dual-Monitor Setup)"
          >
            <ExternalLink size={14} />
          </button>

          {/* MAXIMIZE / EXPAND WIDTH */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 transition"
            title={isExpanded ? "Collapse Width" : "Expand Full Half-Screen Width"}
          >
            {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>

          {/* CLOSE PANEL */}
          <button
            onClick={toggleSidePanel}
            className="p-1.5 rounded-lg text-slate-500 hover:text-red-500 hover:bg-red-500/10 transition"
            title="Close Side Panel"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* 📱 TAB CONTENT VIEWPORTS */}
      <div className="flex-1 w-full h-full min-h-0 overflow-hidden relative">

        {/* 1. DASHBOARD PANEL */}
        {(sidePanelTab === 'dashboard' || (sidePanelTab as string).startsWith('dashboard')) && (
          <div className="w-full h-full flex flex-col overflow-hidden bg-slate-950">
            {/* View Sub-switch */}
            <div className="h-9 px-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[11px] shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-slate-300 font-bold uppercase tracking-wider text-[10px]">Operations View:</span>
              </div>
              <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                <button
                  onClick={() => setDashboardView('master')}
                  className={cn(
                    "px-2.5 py-0.5 rounded text-[10px] font-semibold transition cursor-pointer",
                    dashboardView === 'master' ? "bg-indigo-600 text-white shadow-sm" : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  Memory Vault Hub
                </button>
                <button
                  onClick={() => setDashboardView('app')}
                  className={cn(
                    "px-2.5 py-0.5 rounded text-[10px] font-semibold transition cursor-pointer",
                    dashboardView === 'app' ? "bg-indigo-600 text-white shadow-sm" : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  Life In Action
                </button>
              </div>
            </div>

            {/* Embedded Iframe Dashboard (static HTML only — never nest a duplicate SPA instance) */}
            <div className="flex-1 w-full h-full relative">
              {dashboardView === 'master' ? (
                <iframe
                  src={`${baseOrigin}/dashboards/master_dashboard.html`}
                  title="SutraFlow Integrated Dashboard"
                  className="w-full h-full border-0 bg-transparent"
                  sandbox="allow-scripts allow-forms allow-popups allow-top-navigation-by-user-activation"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-950 text-slate-200 gap-3">
                  <div className="text-sm font-semibold">Life In Action Dashboard</div>
                  <p className="text-xs text-slate-400 max-w-xs">
                    Opens directly in the main workspace window to avoid booting a duplicate background app instance.
                  </p>
                  <button
                    onClick={() => { window.location.assign(`${baseOrigin}/dashboard`); }}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Open Dashboard View
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. SUTRAFLOW WORKSPACE PANEL */}
        {((sidePanelTab as string) === 'sutraflow' || (sidePanelTab as string).startsWith('sutraflow')) && (
          <div className="w-full h-full flex flex-col overflow-hidden bg-slate-950">
            <div className="h-8 px-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-[11px] shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-indigo-400 font-mono text-[10px]">&lt;/&gt;</span>
                <span className="text-slate-300 font-bold text-[10px]">Workbench Quick Switch</span>
              </div>
              <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                Zero-Duplicate Mode
              </span>
            </div>
            <div className="flex-1 w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3 text-slate-200">
              <div className="text-sm font-semibold">Universal Workbench</div>
              <p className="text-xs text-slate-400 max-w-xs">
                Switch directly to Workbench or Agent HQ in the main window without spawning a redundant embedded React instance.
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => { window.location.assign(`${baseOrigin}/workbench`); }}
                  className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Open Workbench
                </button>
                <button
                  onClick={() => { window.location.assign(`${baseOrigin}/hq`); }}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Open Agent HQ
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3. BROWSER & HTML PAGES TAB */}
        {(sidePanelTab === 'browser' || (sidePanelTab as string).startsWith('browser')) && (
          <div className="w-full h-full flex flex-col overflow-hidden">
            <BrowserPanel
              initialUrl=""
              title="Research Browser & HTML Pages"
              onClose={toggleSidePanel}
            />
          </div>
        )}

        {/* 4. TERMINAL TAB */}
        {(sidePanelTab === 'tasks' || (sidePanelTab as string).startsWith('tasks') || (sidePanelTab as string) === 'terminal') && (
          <div className="w-full h-full flex flex-col overflow-hidden">
            <SutraTerminal className="h-full w-full" />
          </div>
        )}

        {/* 5. FILES / VAULTS TAB */}
        {(sidePanelTab === 'files' || (sidePanelTab as string).startsWith('files')) && (
          <div className="w-full h-full overflow-y-auto p-4 bg-slate-900/40">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-700/50">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Vaults & Client Files</span>
              <span className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded">Active Drive</span>
            </div>
            <GenieDriveTree />
          </div>
        )}

        {/* 6. MISSIONS TAB */}
        {(sidePanelTab === 'missions' || (sidePanelTab as string).startsWith('missions')) && (
          <div className="w-full h-full overflow-y-auto p-4 bg-slate-950">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Live OODAR Thought Stream</span>
              <span className="text-[10px] text-cyan-400 font-mono bg-cyan-500/10 px-2 py-0.5 rounded animate-pulse">Running</span>
            </div>
            <LiveOodarStream />
          </div>
        )}

        {/* 7. OVERVIEW TAB */}
        {sidePanelTab === 'overview' && (
          <div className="w-full h-full overflow-y-auto p-4 space-y-4 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100">
            <div className="p-4 rounded-xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/40 via-slate-900/50 to-slate-950 shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">System Operational</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">{BRAND_CONFIG.kernelName}</span>
              </div>
              <h3 className="text-sm font-bold text-white mb-1">SutraFlow Auxiliary Enclave</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Parallel multi-agent workspace running side-by-side with Sovereign HQ and Universal Workbench.
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Services</span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-800 dark:text-slate-200">SutraFlow Core</div>
                    <div className="text-[10px] text-slate-400 font-mono">localhost:3001</div>
                  </div>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 font-bold">ACTIVE</span>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-800 dark:text-slate-200">Master Ops</div>
                    <div className="text-[10px] text-slate-400 font-mono">localhost:7777</div>
                  </div>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 font-bold">ONLINE</span>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </aside>
  );
}
