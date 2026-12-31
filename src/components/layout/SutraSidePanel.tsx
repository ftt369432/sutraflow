import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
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
import { useHQStore } from '../../store/hqStore';
import { SutraTerminal } from '../terminal/SutraTerminal';
import { DocumentViewer } from '../knowledge/DocumentViewer';
import { sovereignFs } from '../../services/fs/sovereignFsBridge';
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
  const [panelWidth, setPanelWidth] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('sutraflow_sidepanel_width'));
      if (saved && saved >= 320 && saved <= 1400) return saved;
    } catch {}
    return 580;
  });
  const [isResizing, setIsResizing] = useState(false);
  const resizeStartXRef = useRef<number>(0);
  const resizeStartWidthRef = useRef<number>(580);

  const handleStartResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    resizeStartXRef.current = e.clientX;
    resizeStartWidthRef.current = panelWidth;
    setIsResizing(true);
  }, [panelWidth]);

  useEffect(() => {
    if (!isResizing) return;
    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = resizeStartXRef.current - e.clientX;
      const maxW = Math.max(480, Math.floor(window.innerWidth * 0.82));
      const next = Math.max(320, Math.min(maxW, resizeStartWidthRef.current + deltaX));
      setPanelWidth(next);
    };
    const handleMouseUp = () => {
      setIsResizing(false);
      setPanelWidth((current) => {
        try {
          localStorage.setItem('sutraflow_sidepanel_width', String(Math.round(current)));
        } catch {}
        return current;
      });
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  useEffect(() => {
    if (isExpanded) {
      setPanelWidth((prev) => Math.max(prev, Math.min(960, Math.floor(window.innerWidth * 0.65))));
    }
  }, [isExpanded]);
  const [dashboardView, setDashboardView] = useState<'app' | 'master'>('master');
  const [showAddMenu, setShowAddMenu] = useState(false);
  const addBtnRef = useRef<HTMLButtonElement>(null);
  const [addMenuPos, setAddMenuPos] = useState<{ top: number; right: number }>({ top: 44, right: 16 });
  const hqMissions = useHQStore((s) => s.missions);
  const hqRunningId = useHQStore((s) => s.runningMissionId);

  const handleToggleAddMenu = () => {
    if (!showAddMenu && addBtnRef.current) {
      const rect = addBtnRef.current.getBoundingClientRect();
      setAddMenuPos({
        top: rect.bottom + 6,
        right: Math.max(12, window.innerWidth - rect.right),
      });
    }
    setShowAddMenu((v) => !v);
  };

  // Built Apps Live Preview state (auto-synced with /api/fs/apps & sutraflow:open-app-preview)
  const [builtApps, setBuiltApps] = useState<Array<{ name: string; title: string; path: string; url: string; modifiedAt: string }>>([]);
  const [activeAppUrl, setActiveAppUrl] = useState<string>('');
  const [activeAppHtml, setActiveAppHtml] = useState<string>('');
  const [activeAppTitle, setActiveAppTitle] = useState<string>('Built Apps Preview');
  const [appPreviewTick, setAppPreviewTick] = useState(0);

  // Unified Document / HTML Artifact Tabs (Antigravity-style: docs & live HTML live in the SAME right panel!)
  const [docStore, setDocStore] = useState<Record<string, { id: string; title: string; content: string; path?: string; isHtml?: boolean }>>({});
  const [docHtmlMode, setDocHtmlMode] = useState<'preview' | 'code'>('preview');

  const refreshBuiltApps = useCallback(async () => {
    try {
      const res = await fetch('/api/fs/apps', { signal: AbortSignal.timeout(5000) });
      const data = await res.json();
      if (data?.success && Array.isArray(data.apps)) {
        setBuiltApps(data.apps);
        setActiveAppUrl((prev) => prev || data.apps[0]?.url || '');
        setActiveAppTitle((prev) => (prev === 'Built Apps Preview' && data.apps[0]?.title ? data.apps[0].title : prev));
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (sidePanelOpen) {
      void refreshBuiltApps();
    }
  }, [sidePanelOpen, refreshBuiltApps]);

  useEffect(() => {
    const onOpenAppPreview = (e: Event) => {
      const detail = (e as CustomEvent)?.detail || {};
      if (detail.url) {
        setActiveAppUrl(detail.url);
        setActiveAppHtml('');
      } else if (detail.path) {
        setActiveAppUrl(`/api/fs/serve?path=${encodeURIComponent(detail.path)}`);
        setActiveAppHtml('');
      } else if (detail.html) {
        setActiveAppUrl('');
        setActiveAppHtml(detail.html);
      }
      if (detail.title) setActiveAppTitle(detail.title);
      setAppPreviewTick((t) => t + 1);
      setSidePanelTab('app-preview' as any);
      if (!useUIStore.getState().sidePanelOpen) {
        useUIStore.getState().toggleSidePanel();
      }
      void refreshBuiltApps();
    };

    const onFileWritten = (e: Event) => {
      const detail = (e as CustomEvent)?.detail || {};
      const p = String(detail.path || '');
      if (/\.html?$/i.test(p)) {
        setActiveAppUrl(`/api/fs/serve?path=${encodeURIComponent(p)}`);
        setActiveAppHtml('');
        setActiveAppTitle(p.split(/[\\/]/).pop() || 'Live App');
        setAppPreviewTick((t) => t + 1);
        void refreshBuiltApps();
      }
    };

    const onOpenSideDoc = async (e: Event) => {
      const detail = (e as CustomEvent)?.detail || {};
      const rawId = String(detail.id || detail.path || `doc-${Date.now()}`);
      const tabId = (rawId.startsWith('doc-') ? rawId : `doc-${rawId}`) as SidePanelTabType;
      const title = String(detail.title || rawId.split(/[\\/]/).pop() || 'Document').trim();
      let content = typeof detail.content === 'string' ? detail.content : '';
      const path = detail.path || (!rawId.startsWith('deliverable_') && !rawId.startsWith('msg_') ? rawId : undefined);

      // If no content passed, read lazily from disk via sovereignFs
      if (!content && path) {
        try {
          const r = await sovereignFs.readFile({ path });
          if (r?.success && typeof r.content === 'string') content = r.content;
        } catch {}
      }

      const isHtml =
        /\.html?$/i.test(title) ||
        /\.html?$/i.test(String(path || '')) ||
        /^\s*<!doctype\s+html/i.test(content) ||
        /^\s*<html[\s>]/i.test(content);

      setDocStore((prev) => ({
        ...prev,
        [tabId]: { id: tabId, title, content, path, isHtml },
      }));
      setTabs((prev) => {
        if (prev.some((t) => t.id === tabId)) {
          return prev.map((t) => (t.id === tabId ? { ...t, label: title } : t));
        }
        return [
          ...prev,
          { id: tabId, label: title, icon: isHtml ? Globe : FileText, closable: true },
        ];
      });
      setDocHtmlMode('preview');
      setSidePanelTab(tabId);
      if (!useUIStore.getState().sidePanelOpen) {
        useUIStore.getState().toggleSidePanel();
      }
    };

    window.addEventListener('sutraflow:open-app-preview', onOpenAppPreview as EventListener);
    window.addEventListener('sutraflow:file-written', onFileWritten as EventListener);
    window.addEventListener('sutraflow:open-side-doc', onOpenSideDoc as EventListener);
    return () => {
      window.removeEventListener('sutraflow:open-app-preview', onOpenAppPreview as EventListener);
      window.removeEventListener('sutraflow:file-written', onFileWritten as EventListener);
      window.removeEventListener('sutraflow:open-side-doc', onOpenSideDoc as EventListener);
    };
  }, [refreshBuiltApps, setSidePanelTab]);

  // Dynamic Antigravity-style compact tabs: minimal default footprint, every tab closable, + menu to open on demand
  const originHost = typeof window !== 'undefined' ? window.location.host : '127.0.0.1:3000';
  const baseOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:3000';

  const [tabs, setTabs] = useState<SideTab[]>(() => {
    try {
      const saved = localStorage.getItem('sutraflow_sidepanel_tabs_v2');
      if (saved) {
        const parsed = JSON.parse(saved) as Array<{ id: string; label: string; kind: string }>;
        if (Array.isArray(parsed) && parsed.length > 0) {
          const iconMap: Record<string, React.ElementType> = {
            'app-preview': LayoutGrid,
            dashboard: Home,
            browser: Globe,
            tasks: TerminalIcon,
            files: Folder,
            missions: Activity
          };
          return parsed.map((t) => ({
            id: t.id as SidePanelTabType,
            label: t.label,
            icon: iconMap[t.kind] || LayoutGrid,
            isCodeIcon: t.kind === 'dashboard',
            closable: true
          }));
        }
      }
    } catch {}
    return [
      { id: 'app-preview' as any, label: 'App Preview', icon: LayoutGrid, closable: true },
      { id: 'files', label: 'Files', icon: Folder, closable: true },
    ];
  });

  useEffect(() => {
    try {
      const serializable = tabs
        .filter((t) => !String(t.id).startsWith('doc-'))
        .map((t) => ({
          id: t.id,
          label: t.label,
          kind: String(t.id).split('-')[0] === 'app' ? 'app-preview' : String(t.id).split('-')[0]
        }));
      localStorage.setItem('sutraflow_sidepanel_tabs_v2', JSON.stringify(serializable));
    } catch {}
  }, [tabs]);

  // Ensure any externally activated tab exists in the compact tab bar
  useEffect(() => {
    if (!sidePanelTab) return;
    setTabs((prev) => {
      if (prev.some((t) => t.id === sidePanelTab)) return prev;
      const s = String(sidePanelTab);
      if (s.startsWith('app-preview')) return [...prev, { id: sidePanelTab, label: 'App Preview', icon: LayoutGrid, closable: true }];
      if (s.startsWith('dashboard')) return [...prev, { id: sidePanelTab, label: 'Dashboard', icon: Home, isCodeIcon: true, closable: true }];
      if (s.startsWith('browser')) return [...prev, { id: sidePanelTab, label: originHost, icon: Globe, closable: true }];
      if (s.startsWith('tasks') || s.startsWith('terminal')) return [...prev, { id: sidePanelTab, label: 'Terminal', icon: TerminalIcon, closable: true }];
      if (s.startsWith('files')) return [...prev, { id: sidePanelTab, label: 'Files', icon: Folder, closable: true }];
      if (s.startsWith('missions')) return [...prev, { id: sidePanelTab, label: 'Live Swarm', icon: Activity, closable: true }];
      return prev;
    });
  }, [sidePanelTab, originHost]);

  if (!sidePanelOpen) return null;

  // 🖥️ POP-OUT FOR DOUBLE SCREEN SETUP
  const handlePopout = () => {
    const width = Math.min(window.screen.availWidth * 0.85, 1360);
    const height = Math.min(window.screen.availHeight * 0.9, 900);
    const left = Math.max(window.screen.availWidth - width - 40, 20);
    const top = 40;

    const tabStr = String(sidePanelTab || 'app-preview');
    let panelRoute = 'app-preview';
    if (tabStr.startsWith('app-preview')) {
      panelRoute = 'app-preview';
    } else if (tabStr.startsWith('sutraflow')) {
      panelRoute = 'app-preview';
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

  const addNewTab = (type: SidePanelTabType, label: string, icon: React.ElementType, isCodeIcon = false) => {
    const existing = tabs.find((t) => String(t.id) === String(type));
    if (existing) {
      setSidePanelTab(existing.id);
      setShowAddMenu(false);
      return;
    }
    setTabs(prev => [...prev, { id: type, label, icon, isCodeIcon, closable: true }]);
    setSidePanelTab(type);
    setShowAddMenu(false);
  };

  const closeTab = (e: React.MouseEvent, tabId: SidePanelTabType) => {
    e.stopPropagation();
    const remaining = tabs.filter((t) => t.id !== tabId);
    setTabs(remaining);
    if (remaining.length === 0) {
      toggleSidePanel();
    } else if (sidePanelTab === tabId) {
      setSidePanelTab(remaining[remaining.length - 1].id);
    }
  };

  return (
    <aside
      style={{ width: `${panelWidth}px` }}
      className={cn(
        "relative h-full flex flex-col border-l border-slate-200 dark:border-slate-800 bg-white/98 dark:bg-[#0c1017]/98 backdrop-blur-xl z-40 shadow-2xl overflow-hidden shrink-0 select-none max-w-[85vw]",
        isResizing ? "transition-none" : "transition-[width] duration-150"
      )}
    >
      {/* Left-Edge Manual Drag Resize Handle (Double-click to reset) */}
      <div
        onMouseDown={handleStartResize}
        onDoubleClick={() => {
          setIsExpanded(false);
          setPanelWidth(580);
          try {
            localStorage.setItem('sutraflow_sidepanel_width', '580');
          } catch {}
        }}
        title="Drag left or right to resize Split Panel (double-click to reset)"
        className="group absolute left-0 top-0 bottom-0 w-2 -ml-0.5 cursor-col-resize z-[60] flex items-center justify-center hover:bg-indigo-500/20 active:bg-indigo-500/40 transition-colors"
      >
        <div className="w-0.5 h-10 rounded-full bg-slate-300 dark:bg-slate-600 group-hover:bg-indigo-500 group-active:bg-indigo-600 transition-colors" />
      </div>

      {/* Transparent Drag Overlay so iframes (App Preview / Browser) never swallow mouse events while resizing */}
      {isResizing && (
        <div className="fixed inset-0 z-[9999] cursor-col-resize bg-transparent" />
      )}
      {/* 🧭 COMPACT ANTIGRAVITY-STYLE TAB BAR */}
      <div className="h-9 border-b border-slate-200/90 dark:border-slate-800/90 px-2 flex items-center justify-between bg-slate-100/70 dark:bg-slate-900/80 shrink-0 relative z-50">

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 flex-1 min-w-0 pr-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = sidePanelTab === tab.id;
            return (
              <div
                key={tab.id}
                onClick={() => setSidePanelTab(tab.id)}
                className={cn(
                  "group flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium transition-all cursor-pointer shrink-0 border",
                  isActive
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-300/90 dark:border-slate-700 shadow-2xs font-semibold"
                    : "text-slate-500 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800/40"
                )}
                title={tab.label}
              >
                {tab.isCodeIcon ? (
                  <span className="text-[10px] font-mono text-indigo-500 dark:text-indigo-400 font-bold">&lt;/&gt;</span>
                ) : (
                  <Icon size={12} className={isActive ? "text-indigo-500 dark:text-indigo-400" : "text-slate-400"} />
                )}
                <span className="truncate max-w-[115px]">{tab.label}</span>
                <button
                  onClick={(e) => closeTab(e, tab.id)}
                  className={cn(
                    "p-0.5 rounded hover:bg-slate-300/70 dark:hover:bg-slate-700 text-slate-400 hover:text-rose-500 ml-0.5 transition-opacity cursor-pointer",
                    isActive ? "opacity-75 hover:opacity-100" : "opacity-0 group-hover:opacity-80"
                  )}
                  title={`Close ${tab.label}`}
                >
                  <X size={10} />
                </button>
              </div>
            );
          })}
        </div>

        {/* Plus button to add tabs (rendered via Portal so it ALWAYS floats above iframes!) */}
        <div className="relative shrink-0 mr-1">
          <button
            ref={addBtnRef}
            type="button"
            onClick={handleToggleAddMenu}
            className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 transition cursor-pointer"
            title="Open Panel Tab"
          >
            <Plus size={13} />
          </button>

          {showAddMenu && typeof document !== 'undefined' && createPortal(
            <>
              <div
                className="fixed inset-0 z-[9998]"
                onClick={() => setShowAddMenu(false)}
              />
              <div
                style={{ top: `${addMenuPos.top}px`, right: `${addMenuPos.right}px` }}
                className="fixed w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl p-1.5 z-[9999] text-xs text-slate-800 dark:text-slate-100"
              >
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200 dark:border-slate-800 mb-1">
                  Open Tab
                </div>
                <button
                  onClick={() => addNewTab('app-preview' as any, 'App Preview', LayoutGrid)}
                  className="w-full px-2 py-1.5 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                >
                  <LayoutGrid size={13} className="text-emerald-500" />
                  <span>App Preview</span>
                </button>
                <button
                  onClick={() => addNewTab('dashboard', 'Dashboard', Home, true)}
                  className="w-full px-2 py-1.5 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                >
                  <Home size={13} className="text-indigo-400" />
                  <span>Master Dashboard</span>
                </button>
                <button
                  onClick={() => addNewTab('browser', originHost, Globe)}
                  className="w-full px-2 py-1.5 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                >
                  <Globe size={13} className="text-cyan-400" />
                  <span>Browser</span>
                </button>
                <button
                  onClick={() => addNewTab('tasks' as any, 'Terminal', TerminalIcon)}
                  className="w-full px-2 py-1.5 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                >
                  <TerminalIcon size={13} className="text-emerald-400" />
                  <span>Terminal</span>
                </button>
                <button
                  onClick={() => addNewTab('files', 'Files', Folder)}
                  className="w-full px-2 py-1.5 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                >
                  <Folder size={13} className="text-amber-400" />
                  <span>Files</span>
                </button>
                <button
                  onClick={() => addNewTab('missions', 'Live Missions', Activity)}
                  className="w-full px-2 py-1.5 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                >
                  <Activity size={13} className="text-purple-400" />
                  <span>Live Missions</span>
                </button>
              </div>
            </>,
            document.body
          )}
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

        {/* 0. BUILT APPS LIVE PREVIEW TAB */}
        {((sidePanelTab as string) === 'app-preview' || (sidePanelTab as string).startsWith('app-preview')) && (
          <div className="w-full h-full flex flex-col overflow-hidden bg-slate-950">
            <div className="h-9 px-3 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2 text-[11px] shrink-0">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                {builtApps.length > 0 ? (
                  <select
                    value={activeAppUrl}
                    onChange={(e) => {
                      const nextUrl = e.target.value;
                      setActiveAppUrl(nextUrl);
                      setActiveAppHtml('');
                      const found = builtApps.find((a) => a.url === nextUrl);
                      if (found) setActiveAppTitle(found.title);
                      setAppPreviewTick((t) => t + 1);
                    }}
                    className="bg-slate-950 border border-slate-700 text-slate-200 rounded-md px-2 py-0.5 text-[11px] font-medium max-w-[260px] truncate focus:outline-none focus:border-indigo-500"
                  >
                    {builtApps.map((app) => (
                      <option key={app.path} value={app.url}>
                        {app.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-slate-300 font-semibold truncate">{activeAppTitle}</span>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => {
                    void refreshBuiltApps();
                    setAppPreviewTick((t) => t + 1);
                  }}
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                  title="Reload Built App & Scan Workspace"
                >
                  <RotateCcw size={12} />
                </button>
                {activeAppUrl && (
                  <a
                    href={activeAppUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition"
                    title="Open App in New Tab"
                  >
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>

            <div className="flex-1 w-full h-full relative bg-white">
              {activeAppUrl || activeAppHtml ? (
                <iframe
                  key={`${activeAppUrl || 'inline'}-${appPreviewTick}`}
                  src={activeAppUrl ? `${activeAppUrl}${activeAppUrl.includes('?') ? '&' : '?'}t=${appPreviewTick}` : undefined}
                  srcDoc={!activeAppUrl ? activeAppHtml : undefined}
                  title={activeAppTitle}
                  sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
                  className="w-full h-full border-0 bg-white"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-950 text-slate-300 gap-2">
                  <LayoutGrid size={28} className="text-indigo-400 opacity-80" />
                  <div className="text-xs font-bold">No Built HTML Apps Yet</div>
                  <p className="text-[11px] text-slate-400 max-w-xs">
                    Ask Agent HQ or Workbench to build any interactive HTML dashboard, calculator, or web app — it will automatically appear and run live here.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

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
          <div className="w-full h-full overflow-y-auto p-4 bg-slate-50 dark:bg-slate-900/40">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200 dark:border-slate-700/50">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Vaults & Client Files</span>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded">Active Drive</span>
            </div>
            <GenieDriveTree
              onFileSelect={(file) => {
                window.dispatchEvent(
                  new CustomEvent('sutraflow:open-side-doc', {
                    detail: {
                      id: file.path || file.id,
                      path: file.path || file.id,
                      title: file.name,
                      content: file.content ?? '',
                    },
                  })
                );
              }}
            />
          </div>
        )}

        {/* 5B. UNIFIED DOCUMENT & LIVE HTML ARTIFACT TABS */}
        {String(sidePanelTab || '').startsWith('doc-') && (() => {
          const activeDoc = docStore[String(sidePanelTab)];
          if (!activeDoc) {
            return (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  This document tab is no longer open.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSidePanelTab('files')}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer transition"
                  >
                    Open Files
                  </button>
                  <button
                    type="button"
                    onClick={toggleSidePanel}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition"
                  >
                    Close Split View
                  </button>
                </div>
              </div>
            );
          }
          if (activeDoc.isHtml) {
            const handlePopOutDoc = () => {
              const blob = new Blob([activeDoc.content], { type: 'text/html;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              window.open(url, '_blank', 'noopener,noreferrer,width=1280,height=820');
            };
            return (
              <div className="w-full h-full flex flex-col overflow-hidden bg-white dark:bg-slate-950">
                <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 bg-slate-50 dark:bg-slate-900">
                  <div className="inline-flex rounded-lg bg-slate-200/70 dark:bg-white/5 p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setDocHtmlMode('preview')}
                      className={cn(
                        'px-2.5 py-0.5 rounded-md transition cursor-pointer',
                        docHtmlMode === 'preview'
                          ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                      )}
                    >
                      Live Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setDocHtmlMode('code')}
                      className={cn(
                        'px-2.5 py-0.5 rounded-md transition cursor-pointer',
                        docHtmlMode === 'code'
                          ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                      )}
                    >
                      Source Code
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handlePopOutDoc}
                    className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-blue-600 hover:text-white transition cursor-pointer"
                  >
                    ↗ Pop Out
                  </button>
                </div>
                {docHtmlMode === 'preview' ? (
                  <iframe
                    title={activeDoc.title}
                    srcDoc={activeDoc.content}
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                    className="flex-1 w-full h-full border-0 bg-white"
                  />
                ) : (
                  <pre className="flex-1 overflow-auto p-4 text-xs font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words">
                    {activeDoc.content}
                  </pre>
                )}
              </div>
            );
          }
          return (
            <div className="w-full h-full flex flex-col overflow-hidden bg-white dark:bg-slate-950">
              <div className="h-9 px-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] shrink-0">
                <span className="font-mono text-slate-600 dark:text-slate-300 truncate">
                  {activeDoc.path || activeDoc.title}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeDoc.content || '');
                    }}
                    className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 font-medium cursor-pointer"
                    title="Copy Content"
                  >
                    Copy Content
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const blob = new Blob([activeDoc.content || ''], { type: 'text/plain;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = activeDoc.title || 'document.md';
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 font-medium cursor-pointer"
                    title="Download File"
                  >
                    Download
                  </button>
                  {activeDoc.path && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(activeDoc.path || '');
                      }}
                      className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 font-medium cursor-pointer"
                      title="Copy Path"
                    >
                      Copy Path
                    </button>
                  )}
                </div>
              </div>
              <div className="flex-1 min-h-0 overflow-hidden">
                {(() => {
                  const targetPath = activeDoc.path || '';
                  const lowerName = (targetPath || activeDoc.title || '').toLowerCase();
                  const isImage = /\.(png|jpe?g|webp|gif|svg|bmp|avif)$/i.test(lowerName);
                  const isVideo = /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(lowerName);
                  const isAudio = /\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(lowerName);
                  const isPdf = /\.pdf$/i.test(lowerName);
                  const mediaUrl = targetPath ? `/api/fs/read-binary?path=${encodeURIComponent(targetPath)}` : '';

                  if (mediaUrl && isImage) {
                    return (
                      <div className="w-full h-full flex items-center justify-center p-4 bg-slate-100/80 dark:bg-slate-950 overflow-auto">
                        <img
                          src={mediaUrl}
                          alt={activeDoc.title || 'Image preview'}
                          className="max-w-full max-h-full object-contain rounded-xl shadow-md border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900"
                        />
                      </div>
                    );
                  }
                  if (mediaUrl && isVideo) {
                    return (
                      <div className="w-full h-full flex items-center justify-center p-4 bg-black">
                        <video
                          key={mediaUrl}
                          src={mediaUrl}
                          controls
                          playsInline
                          preload="metadata"
                          className="max-w-full max-h-full rounded-xl shadow-lg bg-black"
                        />
                      </div>
                    );
                  }
                  if (mediaUrl && isAudio) {
                    return (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-6 bg-slate-50 dark:bg-slate-950">
                        <div className="text-sm font-bold text-slate-800 dark:text-slate-100 text-center break-all">
                          {activeDoc.title}
                        </div>
                        <audio key={mediaUrl} src={mediaUrl} controls className="w-full max-w-md" />
                      </div>
                    );
                  }
                  if (mediaUrl && isPdf) {
                    return (
                      <iframe
                        key={mediaUrl}
                        src={mediaUrl}
                        title={activeDoc.title || 'PDF preview'}
                        className="w-full h-full border-0 bg-white"
                      />
                    );
                  }

                  return (
                    <DocumentViewer
                      key={activeDoc.id}
                      document={{
                        id: activeDoc.id,
                        title: activeDoc.title,
                        content: activeDoc.content,
                        type: 'document',
                        metadata: { source: activeDoc.path || 'SutraFlow', category: 'markdown' },
                      }}
                      onSave={async (updates) => {
                        setDocStore((prev) => ({
                          ...prev,
                          [activeDoc.id]: {
                            ...prev[activeDoc.id],
                            title: updates.title,
                            content: updates.content,
                          },
                        }));
                        setTabs((prev) =>
                          prev.map((t) => (t.id === activeDoc.id ? { ...t, label: updates.title } : t))
                        );
                        if (activeDoc.path && (/^[a-zA-Z]:[\\/]/.test(activeDoc.path) || activeDoc.path.startsWith('/'))) {
                          try {
                            await sovereignFs.writeFile({ path: activeDoc.path, content: updates.content });
                          } catch (err) {
                            console.warn('[SutraSidePanel] Failed to write file to disk:', err);
                          }
                        }
                      }}
                      onClose={toggleSidePanel}
                      hideHeader={true}
                    />
                  );
                })()}
              </div>
            </div>
          );
        })()}

        {/* 6. LIVE MISSIONS TAB (Real Agent HQ Missions — Zero Simulated Demo Telemetry) */}
        {(sidePanelTab === 'missions' || (sidePanelTab as string).startsWith('missions')) && (
          <div className="w-full h-full overflow-y-auto p-4 bg-slate-50 dark:bg-slate-950 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                Live Agent HQ Missions ({hqMissions.length})
              </span>
              <span className={cn(
                'text-[10px] font-mono px-2 py-0.5 rounded-full font-semibold',
                hqRunningId
                  ? 'text-blue-600 dark:text-blue-300 bg-blue-500/15 animate-pulse'
                  : 'text-slate-500 bg-slate-200/70 dark:bg-slate-800'
              )}>
                {hqRunningId ? 'Running Live' : 'Idle'}
              </span>
            </div>

            {hqMissions.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                No Agent HQ missions yet. Launch a mission in Agent HQ to monitor live progress here.
              </p>
            ) : (
              <div className="space-y-2">
                {hqMissions.slice(0, 12).map((m: any) => {
                  const isRunning = hqRunningId === m.id;
                  const userTurns = (m.history || []).filter((h: any) => h.role === 'user').length;
                  const lastTrace = [...(m.history || [])].reverse().find((h: any) => h.metadata?.trace);
                  const stepCount = lastTrace?.metadata?.trace?.length || 0;
                  return (
                    <div
                      key={m.id}
                      onClick={() => {
                        useHQStore.getState().setActiveMission(m.id);
                        window.location.assign(`${baseOrigin}/hq`);
                      }}
                      className={cn(
                        'p-3 rounded-xl border transition cursor-pointer',
                        isRunning
                          ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-300 dark:border-blue-700'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-400'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {m.title || 'Untitled Mission'}
                        </span>
                        <span className={cn(
                          'text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0',
                          isRunning
                            ? 'bg-blue-600 text-white'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        )}>
                          {isRunning ? 'Active' : `${userTurns} turns`}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {stepCount > 0 ? `${stepCount} recorded tool/thought steps` : (m.goal || 'Ready in Agent HQ')}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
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
