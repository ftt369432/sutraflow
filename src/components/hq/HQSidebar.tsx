import React, { useState, useRef, useEffect } from 'react';
import {
  Zap, Bot, BookOpen, Settings, HardDrive,
  ChevronDown, ChevronRight, ChevronLeft, Folder, Sparkles,
  X, Plus, Activity, Search, Clock, Play, FileCode, CheckCircle2,
  PanelLeftClose, PanelLeftOpen
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { Badge } from '../ui/Badge';
import { Switch } from '../ui/Switch';
import { GenieDriveTree } from '../geniedrive/GenieDriveTree';
import { ChatModelSelector } from '../chat/ChatModelSelector';
import { ResourceMonitor } from './ResourceMonitor';
import { Mission } from '../../store/hqStore';
import { AIAssistant } from '../../types/ai';
import { useRoutineStore, AutonomousRoutine } from '../../store/routineStore';
import { RoutineEditorModal } from './RoutineEditorModal';
import { useAuth } from '../../contexts/AuthContext';
import { useAttachedDriveStore } from '../../store/attachedDriveStore';

interface HQSidebarProps {
  isSidebarMinimized: boolean;
  setIsSidebarMinimized: (min: boolean) => void;
  sidebarTab: 'assistants' | 'routines' | 'workspaces' | 'knowledge' | 'settings';
  setSidebarTab: (tab: 'assistants' | 'routines' | 'workspaces' | 'knowledge' | 'settings') => void;
  missions: Mission[];
  activeMissionId: string | null;
  setActiveMission: (id: string) => void;
  deleteMission: (id: string) => void;
  handleStartNewMission: (id?: string, assistantId?: string) => void;
  selectedWorkspace: string;
  setSelectedWorkspace: (ws: string) => void;
  expandedWorkspaces: string[];
  toggleWorkspaceExpansion: (ws: string) => void;
  assistants: AIAssistant[];
  setActiveViewportFile: (id: string | null) => void;
  pinItem: (missionId: string, item: any) => void;
  secureMode: boolean;
  setSecureMode: (mode: boolean) => void;
  isResourceMonitorOpen: boolean;
  setIsResourceMonitorOpen: (open: boolean) => void;
  onOpenHireModal?: () => void;
  onExecuteRoutineNow?: (routine: AutonomousRoutine) => void;
}

export function HQSidebar({
  isSidebarMinimized,
  setIsSidebarMinimized,
  sidebarTab,
  setSidebarTab,
  missions,
  activeMissionId,
  setActiveMission,
  deleteMission,
  handleStartNewMission,
  selectedWorkspace,
  setSelectedWorkspace,
  expandedWorkspaces,
  toggleWorkspaceExpansion,
  assistants,
  setActiveViewportFile: _setActiveViewportFile,
  pinItem: _pinItem,
  secureMode,
  setSecureMode,
  isResourceMonitorOpen,
  setIsResourceMonitorOpen,
  onOpenHireModal,
  onExecuteRoutineNow
}: HQSidebarProps) {
  const { routines, toggleRoutine } = useRoutineStore();
  const { user } = useAuth();
  const drives = useAttachedDriveStore((s) => s.drives);
  const attachedDrivesCount = drives.filter(d => d.type !== 'generated').length;

  // Auto-collapse setting persisted in localStorage
  const [autoCollapse, setAutoCollapse] = useState<boolean>(() => {
    try {
      return localStorage.getItem('genieflow_hq_autocollapse') === 'true';
    } catch {
      return false;
    }
  });

  const toggleAutoCollapse = () => {
    setAutoCollapse((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('genieflow_hq_autocollapse', String(next));
      } catch {}
      return next;
    });
  };

  const sidebarRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<any>(null);

  // Auto-collapse on mouse enter / mouse leave when active
  useEffect(() => {
    if (!autoCollapse) return;
    const el = sidebarRef.current;
    if (!el) return;

    const handleMouseEnter = () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
        hoverTimeoutRef.current = null;
      }
      if (isSidebarMinimized) {
        setIsSidebarMinimized(false);
      }
    };

    const handleMouseLeave = () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
      hoverTimeoutRef.current = setTimeout(() => {
        if (!isSidebarMinimized) {
          setIsSidebarMinimized(true);
        }
        hoverTimeoutRef.current = null;
      }, 500);
    };

    el.addEventListener('mouseenter', handleMouseEnter);
    el.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
      el.removeEventListener('mouseenter', handleMouseEnter);
      el.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [autoCollapse, isSidebarMinimized, setIsSidebarMinimized]);

  // Read business profile or fallback to personal account profile
  const meta = user?.user_metadata || {};
  const companyName = meta.company || meta.business_name || meta.practice_name || meta.organization;
  const personalName = meta.full_name || meta.name || user?.email?.split('@')[0] || 'Workspace User';
  const displayName = companyName || personalName;
  const displaySubtitle = companyName 
    ? (personalName !== companyName ? `${personalName} • Business Profile` : 'Business Profile')
    : (user?.email || 'Personal Profile');
  const userInitials = displayName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() || 'SP';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoutineForEdit, setSelectedRoutineForEdit] = useState<AutonomousRoutine | null>(null);
  const [isRoutineModalOpen, setIsRoutineModalOpen] = useState(false);

  const [sidebarWidth, setSidebarWidth] = React.useState<number>(() => {
    try {
      const saved = localStorage.getItem('genieflow_hq_sidebar_width');
      return saved ? Math.max(260, Math.min(520, parseInt(saved))) : 320;
    } catch {
      return 320;
    }
  });

  const [isResizing, setIsResizing] = React.useState(false);

  const startResizing = React.useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  React.useEffect(() => {
    if (!isResizing) return;
    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = Math.max(260, Math.min(520, e.clientX));
      setSidebarWidth(newWidth);
    };
    const handleMouseUp = () => {
      setIsResizing(false);
      try {
        localStorage.setItem('genieflow_hq_sidebar_width', sidebarWidth.toString());
      } catch {}
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, sidebarWidth]);

  const filteredAssistants = assistants.filter(a => 
    a.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (a.description || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredRoutines = routines.filter(r => 
    r.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    r.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div 
      ref={sidebarRef}
      style={{ width: isSidebarMinimized ? '56px' : `${sidebarWidth}px` }}
      className={cn(
        "h-full border-r border-slate-200/80 dark:border-white/5 bg-slate-50/70 dark:bg-[#07070b] flex flex-col shrink-0 relative transition-all duration-300 z-30 select-none shadow-xs"
      )}
    >
      {/* Floating edge chevron toggle button */}
      <button
        onClick={() => setIsSidebarMinimized(!isSidebarMinimized)}
        className="absolute -right-3 top-20 z-40 h-6 w-6 rounded-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 shadow-md flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-transform hover:scale-110"
        title={isSidebarMinimized ? "Expand Panel (Click to open)" : "Collapse Panel (Click to close)"}
      >
        {isSidebarMinimized ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
      </button>

      {/* Top Toolbar / Mode Selector */}
      <div className="h-12 border-b border-slate-200/60 dark:border-white/5 flex items-center justify-between px-2 bg-white/60 dark:bg-[#0a0a0f] backdrop-blur-md gap-1">
        {!isSidebarMinimized ? (
          <>
            <button
              onClick={() => setIsSidebarMinimized(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/5 transition shrink-0 cursor-pointer"
              title="Collapse Panel"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar flex-1">
              <button
                onClick={() => setSidebarTab('knowledge')}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer",
                  sidebarTab === 'knowledge'
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                )}
                title="Attached Storage Vaults, External USB Drives, and Local Folders"
              >
                <HardDrive className="h-3.5 w-3.5" />
                <span>Drives & Vaults ({attachedDrivesCount})</span>
              </button>

              <button
                onClick={() => setSidebarTab('assistants')}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer",
                  sidebarTab === 'assistants'
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                <Bot className="h-3.5 w-3.5" />
                <span>Assistants ({assistants.length})</span>
              </button>

              <button
                onClick={() => setSidebarTab('routines')}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer",
                  sidebarTab === 'routines'
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Routines ({routines.filter(r => r.isActive).length})</span>
              </button>

              <button
                onClick={() => setSidebarTab('workspaces')}
                className={cn(
                  "px-2 py-1 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer",
                  sidebarTab === 'workspaces' ? "bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white" : "text-slate-400 hover:text-slate-700"
                )}
                title="Active Missions"
              >
                <Folder className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setSidebarTab('settings')}
                className={cn(
                  "px-2 py-1 rounded-lg text-xs font-bold transition-all shrink-0 ml-auto cursor-pointer",
                  sidebarTab === 'settings' ? "bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white" : "text-slate-400 hover:text-slate-700"
                )}
                title="Settings"
              >
                <Settings className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        ) : (
          <button
            onClick={() => setIsSidebarMinimized(false)}
            className="mx-auto p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
            title="Expand Panel"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Main Body */}
      {!isSidebarMinimized ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Search Strip */}
          {(sidebarTab === 'assistants' || sidebarTab === 'routines') && (
            <div className="p-2 border-b border-slate-100 dark:border-white/5 flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={sidebarTab === 'assistants' ? "Search assistants..." : "Search routines..."}
                  className="w-full pl-8 pr-2.5 py-1 text-xs bg-white dark:bg-white/5 border border-slate-200/80 dark:border-white/10 rounded-lg outline-none font-medium placeholder:text-slate-400"
                />
              </div>
              {sidebarTab === 'routines' && (
                <button
                  onClick={() => {
                    setSelectedRoutineForEdit(null);
                    setIsRoutineModalOpen(true);
                  }}
                  title="Add New .md Routine"
                  className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs shrink-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
              {sidebarTab === 'assistants' && onOpenHireModal && (
                <button
                  onClick={onOpenHireModal}
                  title="Create or Hire Assistant"
                  className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs shrink-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Scrollable Container */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {/* TAB 1: ASSISTANTS */}
            {sidebarTab === 'assistants' && (
              <div className="space-y-1">
                {filteredAssistants.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No matching assistants found.
                  </div>
                ) : (
                  filteredAssistants.map((assistant) => (
                    <div
                      key={assistant.id}
                      onClick={() => handleStartNewMission(undefined, assistant.id)}
                      className={cn(
                        "p-2.5 rounded-xl border border-transparent hover:border-slate-200 dark:hover:border-white/10 hover:bg-white dark:hover:bg-white/[0.04] transition-all cursor-pointer group flex items-start gap-2.5",
                        activeMissionId && missions.find(m => m.id === activeMissionId)?.assistantId === assistant.id
                          ? "bg-white dark:bg-white/[0.06] border-slate-200 dark:border-white/10 shadow-xs"
                          : ""
                      )}
                    >
                      <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500/10 to-indigo-500/10 dark:from-blue-500/20 dark:to-indigo-500/20 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 font-bold text-xs group-hover:scale-105 transition-transform">
                        {assistant.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                            {assistant.name}
                          </h4>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {assistant.tier || 'Assistant'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                          {assistant.description || 'Specialized reasoning agent.'}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 2: ROUTINES (.MD AUTOMATIONS) */}
            {sidebarTab === 'routines' && (
              <div className="space-y-2">
                <div className="px-1 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>Autonomous Directives</span>
                  <span className="font-mono text-emerald-500">Live Heartbeat</span>
                </div>
                {filteredRoutines.map((routine) => (
                  <div
                    key={routine.id}
                    className="p-2.5 rounded-xl border border-slate-200/80 dark:border-white/5 bg-white dark:bg-white/[0.02] shadow-2xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <FileCode className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                          {routine.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Switch
                          checked={routine.isActive}
                          onCheckedChange={() => toggleRoutine(routine.id)}
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {routine.description}
                    </p>
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/5 text-[10px]">
                      <span className="text-slate-400 font-mono flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5" />
                        {routine.schedule}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onExecuteRoutineNow?.(routine)}
                          className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 font-bold flex items-center gap-1 cursor-pointer"
                          title="Trigger routine now"
                        >
                          <Play className="h-2.5 w-2.5" />
                          <span>Run</span>
                        </button>
                        <button
                          onClick={() => {
                            setSelectedRoutineForEdit(routine);
                            setIsRoutineModalOpen(true);
                          }}
                          className="px-2 py-0.5 rounded bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-slate-200 font-medium cursor-pointer"
                        >
                          Edit .md
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 3: WORKSPACES */}
            {sidebarTab === 'workspaces' && (
              <div className="p-1 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 py-1">
                  Active Swarms & Missions
                </div>
                {missions.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No active swarms found. Click "+ New Swarm" to initialize.
                  </div>
                ) : (
                  missions.map((mission) => (
                    <div
                      key={mission.id}
                      onClick={() => setActiveMission(mission.id)}
                      className={cn(
                        "p-2.5 rounded-xl border border-transparent hover:border-slate-200 dark:hover:border-white/10 hover:bg-white dark:hover:bg-white/[0.04] transition-all cursor-pointer group flex items-start justify-between gap-2",
                        activeMissionId === mission.id
                          ? "bg-white dark:bg-white/[0.06] border-slate-200 dark:border-white/10 shadow-xs"
                          : ""
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                          {mission.title || 'Untitled Mission'}
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Lead: {mission.leadAgent || 'Orchestrator'}
                        </p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteMission(mission.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 transition-opacity cursor-pointer"
                        title="Delete Mission"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 4: KNOWLEDGE & DRIVES */}
            {sidebarTab === 'knowledge' && (
              <div className="p-1">
                <GenieDriveTree
                  className="bg-transparent border-0 shadow-none text-xs"
                />
              </div>
            )}

            {/* TAB 5: SETTINGS */}
            {sidebarTab === 'settings' && (
              <div className="p-3 space-y-4 text-xs">
                <div className="space-y-2">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Model & Local GPU Control</h3>
                  <div className="p-3 bg-white dark:bg-white/[0.02] rounded-xl border border-slate-200/80 dark:border-white/[0.05] flex flex-col gap-2">
                    <ChatModelSelector />
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Global Security Policies</h3>
                  <div className="flex items-center justify-between p-3 bg-white dark:bg-white/[0.02] rounded-xl border border-slate-200/80 dark:border-white/[0.05]">
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Zero-PHI Local Shield</span>
                      <span className="text-[10px] text-slate-400">Strict zero-egress enforcement</span>
                    </div>
                    <Switch checked={secureMode} onCheckedChange={setSecureMode} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Bar: Auto-collapse Toggle Slider & Profile */}
          <div className="border-t border-slate-200/60 dark:border-white/5 bg-slate-50/50 dark:bg-black/20 shrink-0">
            {/* Auto-collapse Switch Row */}
            <div className="p-2 px-3 flex items-center justify-between border-b border-slate-200/40 dark:border-white/5">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <PanelLeftClose className="h-3.5 w-3.5" />
                <span className="text-[11px] font-medium">Auto-collapse</span>
              </div>
              <Switch checked={autoCollapse} onCheckedChange={toggleAutoCollapse} />
            </div>

            {/* User Profile Card */}
            <div className="p-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-2xs shrink-0">
                  {userInitials}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate leading-tight">
                    {displayName}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate leading-tight mt-0.5">
                    {displaySubtitle}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsResourceMonitorOpen(!isResourceMonitorOpen)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
                title="System Resource Monitor"
              >
                <Activity className="h-3.5 w-3.5" />
              </button>
            </div>
            {isResourceMonitorOpen && <div className="p-2 border-t border-slate-200/60 dark:border-white/5"><ResourceMonitor /></div>}
          </div>
        </div>
      ) : (
        /* Collapsed Icon Bar (56px) */
        <div className="w-[56px] h-full flex flex-col items-center py-2 justify-between">
          <div className="flex flex-col items-center gap-2.5 w-full">
            <button
              onClick={() => setIsSidebarMinimized(false)}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition cursor-pointer"
              title="Expand Panel"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
            <div className="w-6 h-px bg-slate-200 dark:bg-white/10" />
            <button
              onClick={() => { setSidebarTab('knowledge'); setIsSidebarMinimized(false); }}
              className={cn(
                "p-2 rounded-xl text-xs font-bold transition flex items-center justify-center relative cursor-pointer",
                sidebarTab === 'knowledge' ? "bg-blue-600 text-white shadow-xs" : "text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/50"
              )}
              title={`Drives & Vaults (${attachedDrivesCount})`}
            >
              <HardDrive className="h-4 w-4" />
              {attachedDrivesCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500" />
              )}
            </button>
            <button
              onClick={() => { setSidebarTab('assistants'); setIsSidebarMinimized(false); }}
              className={cn(
                "p-2 rounded-xl text-xs font-bold transition flex items-center justify-center cursor-pointer",
                sidebarTab === 'assistants' ? "bg-blue-600 text-white shadow-xs" : "text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/50"
              )}
              title={`Assistants (${assistants.length})`}
            >
              <Bot className="h-4 w-4" />
            </button>
            <button
              onClick={() => { setSidebarTab('routines'); setIsSidebarMinimized(false); }}
              className={cn(
                "p-2 rounded-xl text-xs font-bold transition flex items-center justify-center cursor-pointer",
                sidebarTab === 'routines' ? "bg-blue-600 text-white shadow-xs" : "text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/50"
              )}
              title={`Routines (${routines.filter(r => r.isActive).length})`}
            >
              <Clock className="h-4 w-4" />
            </button>
            <button
              onClick={() => { setSidebarTab('workspaces'); setIsSidebarMinimized(false); }}
              className={cn(
                "p-2 rounded-xl text-xs font-bold transition flex items-center justify-center cursor-pointer",
                sidebarTab === 'workspaces' ? "bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white" : "text-slate-400 hover:text-slate-700 hover:bg-slate-200/50"
              )}
              title="Active Missions"
            >
              <Folder className="h-4 w-4" />
            </button>
            <button
              onClick={() => { setSidebarTab('settings'); setIsSidebarMinimized(false); }}
              className={cn(
                "p-2 rounded-xl text-xs font-bold transition flex items-center justify-center cursor-pointer",
                sidebarTab === 'settings' ? "bg-slate-200 dark:bg-white/10 text-slate-900 dark:text-white" : "text-slate-400 hover:text-slate-700 hover:bg-slate-200/50"
              )}
              title="Settings"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>

          {/* Bottom Collapsed Icon */}
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={toggleAutoCollapse}
              className={cn(
                "p-1.5 rounded-lg transition cursor-pointer",
                autoCollapse ? "text-blue-600 bg-blue-50 dark:bg-blue-900/30" : "text-slate-400 hover:text-slate-600"
              )}
              title={autoCollapse ? "Auto-collapse: Enabled (click to disable)" : "Auto-collapse: Disabled (click to enable)"}
            >
              <PanelLeftClose className="h-3.5 w-3.5" />
            </button>
            <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-[10px] shadow-2xs">
              {userInitials}
            </div>
          </div>
        </div>
      )}

      {/* Routine Editor Modal */}
      {isRoutineModalOpen && (
        <RoutineEditorModal
          isOpen={isRoutineModalOpen}
          routine={selectedRoutineForEdit}
          onClose={() => setIsRoutineModalOpen(false)}
        />
      )}
    </div>
  );
}
