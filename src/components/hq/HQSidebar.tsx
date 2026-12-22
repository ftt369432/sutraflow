import React, { useState, useRef, useEffect } from 'react';
import {
  Zap, Bot, BookOpen, Settings, HardDrive,
  ChevronDown, ChevronRight, ChevronLeft, Folder, Sparkles,
  X, Plus, Activity, Search, Clock, Play, FileCode, CheckCircle2,
  PanelLeftClose, PanelLeftOpen, Trash2, RefreshCw, Pencil, Layers, ExternalLink
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useReviewQueueStore } from '../../store/reviewQueueStore';
import { cn } from '../../lib/utils';
import { Badge } from '../ui/Badge';
import { Switch } from '../ui/Switch';
import { GenieDriveTree } from '../geniedrive/GenieDriveTree';
import { ChatModelSelector } from '../chat/ChatModelSelector';
import { ResourceMonitor } from './ResourceMonitor';
import { Mission, useHQStore } from '../../store/hqStore';
import { AIAssistant } from '../../types/ai';
import { useRoutineStore, AutonomousRoutine } from '../../store/routineStore';
import { RoutineEditorModal } from './RoutineEditorModal';
import { resolveRoutineModelTarget } from '../../config/aiModels';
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
  runningRoutineIds?: string[];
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
  setActiveViewportFile,
  pinItem: _pinItem,
  secureMode,
  setSecureMode,
  isResourceMonitorOpen,
  setIsResourceMonitorOpen,
  onOpenHireModal,
  onExecuteRoutineNow,
  runningRoutineIds = []
}: HQSidebarProps) {
  const navigate = useNavigate();
  const { routines, toggleRoutine, deleteRoutine, syncFromDisk } = useRoutineStore();
  const { items: reviewItems, approveItem, removeItem: removeReviewItem } = useReviewQueueStore();
  const runningMissionIds = useHQStore((s) => s.runningMissionIds);
  const { user } = useAuth();
  const drives = useAttachedDriveStore((s) => s.drives);
  const attachedDrivesCount = drives.filter(d => d.type !== 'generated').length;

  useEffect(() => {
    void syncFromDisk();
  }, [sidebarTab, syncFromDisk]);

  // Auto-collapse setting persisted in localStorage (defaults to true so hover-expand works out of the box)
  const [autoCollapse, setAutoCollapse] = useState<boolean>(() => {
    try {
      return localStorage.getItem('genieflow_hq_autocollapse_v2') !== 'false';
    } catch {
      return true;
    }
  });

  const toggleAutoCollapse = () => {
    setAutoCollapse((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('genieflow_hq_autocollapse_v2', String(next));
      } catch {}
      return next;
    });
  };

  const sidebarRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoutineForEdit, setSelectedRoutineForEdit] = useState<AutonomousRoutine | null>(null);
  const [isRoutineModalOpen, setIsRoutineModalOpen] = useState(false);
  const [autonomyEnabled, setAutonomyEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('genieflow_autonomy_enabled') === 'true';
    } catch {
      return false;
    }
  });
  const handleToggleAutonomy = () => {
    const next = !autonomyEnabled;
    setAutonomyEnabled(next);
    try {
      localStorage.setItem('genieflow_autonomy_enabled', String(next));
      window.dispatchEvent(new CustomEvent('sutraflow:autonomy-changed', { detail: { enabled: next } }));
    } catch {}
  };

  // Compact Projects -> Nested Missions state (Antigravity style)
  const [projects, setProjects] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sutraflow_hq_projects_v1');
      const parsed = saved ? JSON.parse(saved) : null;
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {}
    return ['My Work', 'My Drive'];
  });
  const [missionProjectMap, setMissionProjectMap] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('sutraflow_hq_mission_projects_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [collapsedProjects, setCollapsedProjects] = useState<Record<string, boolean>>({});
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newProjectName.trim();
    if (!clean) return;
    if (!projects.includes(clean)) {
      const next = [...projects, clean];
      setProjects(next);
      try { localStorage.setItem('sutraflow_hq_projects_v1', JSON.stringify(next)); } catch {}
    }
    setNewProjectName('');
    setIsAddingProject(false);
  };

  const formatCompactAge = (ts?: any) => {
    if (!ts) return '';
    const diffMs = Date.now() - new Date(ts).getTime();
    if (isNaN(diffMs) || diffMs < 0) return '';
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return `${Math.max(1, mins)}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  };

  const getCleanMissionTitle = (m: Mission) => {
    const raw = (m.title || '').trim();
    if (raw && raw !== 'New Autonomous Mission' && raw !== 'Untitled Mission') return raw;
    const firstUser = (m.history || []).find((h: any) => h.role === 'user' && h.content && !String(h.content).startsWith('[CONTINUE'));
    if (firstUser?.content) {
      return String(firstUser.content).replace(/\s+/g, ' ').trim().slice(0, 46);
    }
    return raw || 'New Mission';
  };

  const handleSidebarMouseEnter = React.useCallback(() => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    if (autoCollapse && isSidebarMinimized) {
      setIsSidebarMinimized(false);
    }
  }, [autoCollapse, isSidebarMinimized, setIsSidebarMinimized]);

  const handleSidebarMouseLeave = React.useCallback(() => {
    if (!autoCollapse || isRoutineModalOpen) return;
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    hoverTimeoutRef.current = setTimeout(() => {
      if (!isRoutineModalOpen) {
        setIsSidebarMinimized(true);
      }
      hoverTimeoutRef.current = null;
    }, 450);
  }, [autoCollapse, isRoutineModalOpen, setIsSidebarMinimized]);

  // Read business profile or fallback to personal account profile
  const meta = user?.user_metadata || {};
  const companyName = meta.company || meta.business_name || meta.practice_name || meta.organization;
  const personalName = meta.full_name || meta.name || user?.email?.split('@')[0] || 'Workspace User';
  const displayName = companyName || personalName;
  const displaySubtitle = companyName 
    ? (personalName !== companyName ? `${personalName} • Business Profile` : 'Business Profile')
    : (user?.email || 'Personal Profile');
  const userInitials = displayName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() || 'SP';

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

  const activeReviewItems = reviewItems.filter((item) => item.status !== 'cancelled');
  const pendingReviewCount = activeReviewItems.filter(
    (item) => item.status === 'ready_for_review' || item.status === 'running'
  ).length;
  const filteredReviewItems = activeReviewItems.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.workspace.toLowerCase().includes(q) ||
      (item.summary || '').toLowerCase().includes(q)
    );
  });

  const filteredRoutines = routines.filter(r => 
    r.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    r.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div 
      ref={sidebarRef}
      onMouseEnter={handleSidebarMouseEnter}
      onMouseLeave={handleSidebarMouseLeave}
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

      {/* Compact Antigravity-Style Top Stack (Zero Horizontal Scrollbar) */}
      <div className="shrink-0 border-b border-slate-200/70 dark:border-white/5 bg-white/70 dark:bg-[#0a0a0f] backdrop-blur-md">
        {!isSidebarMinimized ? (
          <div className="p-2.5 space-y-1.5">
            {/* Primary 3D Sculpted Silver Action + Collapse Chevron */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSidebarTab('workspaces');
                  handleStartNewMission();
                }}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold sutra-silver-create shimmer-button-energy shadow-xs hover:brightness-105 transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-blue-600" />
                <span>New Mission</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSidebarMinimized(true)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/5 transition shrink-0 cursor-pointer"
                title="Collapse Panel"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>

            {/* Clean Vertical Navigation Stack */}
            <div className="space-y-0.5 pt-1">
              {[
                {
                  id: 'workspaces' as const,
                  label: 'Missions',
                  icon: Zap,
                  badge: missions.length,
                  liveDot: runningMissionIds.length > 0,
                },
                {
                  id: 'routines' as const,
                  label: 'Routines',
                  icon: Clock,
                  badge: routines.filter((r) => r.isActive).length,
                },
                {
                  id: 'knowledge' as const,
                  label: 'Drives & Vaults',
                  icon: HardDrive,
                  badge: attachedDrivesCount,
                },
                {
                  id: 'assistants' as const,
                  label: 'Review Queue',
                  icon: Layers,
                  badge: pendingReviewCount,
                  liveDot: activeReviewItems.some((i) => i.status === 'running'),
                },
                {
                  id: 'settings' as const,
                  label: 'Engine & Guardrails',
                  icon: Settings,
                },
              ].map((item) => {
                const Icon = item.icon;
                const active = sidebarTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSidebarTab(item.id)}
                    className={cn(
                      'w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer',
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white font-medium'
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className={cn('h-3.5 w-3.5 shrink-0', active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400')} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {item.liveDot && (
                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" title="Mission running" />
                      )}
                      {typeof item.badge === 'number' && (
                        <span className={cn(
                          'text-[10px] font-mono px-1.5 py-0.2 rounded-full',
                          active ? 'bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300' : 'text-slate-400'
                        )}>
                          {item.badge}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="h-12 flex items-center justify-center">
            <button
              type="button"
              onClick={() => setIsSidebarMinimized(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              title="Expand Panel"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Main Body */}
      {!isSidebarMinimized ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Search Strip */}
          {(sidebarTab === 'assistants' || sidebarTab === 'routines') && (
            <div className="shrink-0 p-2 border-b border-slate-100 dark:border-white/5 flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={sidebarTab === 'assistants' ? "Search deliverables..." : "Search routines..."}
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
            </div>
          )}

          {/* Scrollable Container */}
          <div className="flex-1 min-h-0 overflow-y-auto p-2 pb-10 space-y-1">
            {/* TAB 1: REVIEW QUEUE (SYNCED 1:1 WITH DASHBOARD) */}
            {sidebarTab === 'assistants' && (
              <div className="space-y-1.5">
                {filteredReviewItems.length === 0 ? (
                  <div className="p-5 text-center text-xs text-slate-400 space-y-1.5">
                    <Layers className="w-6 h-6 mx-auto text-slate-300 dark:text-slate-600" />
                    <p className="font-semibold text-slate-600 dark:text-slate-300">No deliverables yet</p>
                    <p className="text-[11px] leading-relaxed">
                      Completed Workbench drafts, Agent HQ missions, and scheduled routines land here and on your Dashboard for 1-click review.
                    </p>
                  </div>
                ) : (
                  filteredReviewItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (item.source === 'hq' && item.sessionId) {
                          setActiveMission(item.sessionId);
                          setSidebarTab('workspaces');
                          return;
                        }
                        if (item.source === 'workbench' && item.sessionId) {
                          try {
                            sessionStorage.setItem('sutraflow_target_workbench_session', item.sessionId);
                          } catch {}
                          navigate('/workbench');
                          return;
                        }
                        if (item.content) {
                          window.dispatchEvent(new CustomEvent('genieflow:create-canvas', {
                            detail: { id: item.id, title: item.title, content: item.content, type: 'document' }
                          }));
                          setActiveViewportFile(item.id);
                        }
                      }}
                      className="p-2.5 rounded-xl border border-slate-200/70 dark:border-white/10 bg-white/80 dark:bg-white/[0.03] hover:border-blue-400/60 transition-all cursor-pointer group space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                          {item.source === 'workbench' ? 'Workbench' : item.source === 'routine' ? 'Scheduled' : 'Agent HQ'}
                        </span>
                        <span className={cn(
                          'text-[9px] font-bold',
                          item.status === 'running'
                            ? 'text-amber-600 dark:text-amber-400 animate-pulse'
                            : item.status === 'ready_for_review'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-400'
                        )}>
                          {item.status === 'running' ? '● Running' : item.status === 'ready_for_review' ? '● Review' : '✓ Approved'}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100 line-clamp-1 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        {item.title}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {item.workspace} · {formatCompactAge(item.updatedAt)}
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/5">
                        <div className="flex items-center gap-1">
                          {item.status === 'ready_for_review' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                approveItem(item.id);
                              }}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold cursor-pointer"
                            >
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              <span>Approve</span>
                            </button>
                          )}
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-blue-600 dark:text-blue-400 font-medium px-1">
                            <ExternalLink className="h-2.5 w-2.5" />
                            <span>Open</span>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeReviewItem(item.id);
                          }}
                          className="p-0.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Remove from queue"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 2: ROUTINES (.MD AUTOMATIONS) */}
            {sidebarTab === 'routines' && (
              <div className="space-y-2">
                <div className="px-1 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between gap-1">
                  <span>Schedules (.md)</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleToggleAutonomy}
                      className={cn(
                        'px-1.5 py-0.5 rounded font-bold text-[9px] border transition cursor-pointer',
                        autonomyEnabled
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                      )}
                      title={autonomyEnabled ? 'Background Autonomy is LIVE (click to pause)' : 'Background Autonomy is PAUSED — Run button still works anytime'}
                    >
                      {autonomyEnabled ? 'Auto: LIVE' : 'Auto: PAUSED'}
                    </button>
                    <button
                      onClick={() => void syncFromDisk()}
                      className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition cursor-pointer"
                      title="Sync .md routines from .agents/workflows/"
                    >
                      <RefreshCw className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => {
                        setSelectedRoutineForEdit(null);
                        setIsRoutineModalOpen(true);
                      }}
                      className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1 transition cursor-pointer shadow-2xs"
                      title="Create New .md Routine"
                    >
                      <Plus className="h-2.5 w-2.5" />
                      <span>New</span>
                    </button>
                  </div>
                </div>
                {filteredRoutines.map((routine) => (
                  <div
                    key={routine.id}
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('sutraflow:create-canvas', {
                        detail: {
                          id: routine.fileName || `${routine.id}.md`,
                          title: routine.fileName || `${routine.title}.md`,
                          content: routine.instructionsMarkdown,
                          type: 'markdown'
                        }
                      }));
                    }}
                    className="group p-2.5 rounded-xl border border-slate-200/80 dark:border-white/5 hover:border-blue-500/50 dark:hover:border-blue-400/40 bg-white dark:bg-white/[0.02] hover:bg-blue-50/20 dark:hover:bg-blue-950/10 shadow-2xs hover:shadow-md transition-all cursor-pointer space-y-1.5"
                    title="Click to inspect .md in Viewport"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <FileCode className="h-3.5 w-3.5 text-blue-500 shrink-0 group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                          {routine.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <Switch
                          checked={routine.isActive}
                          onCheckedChange={() => toggleRoutine(routine.id)}
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {routine.description}
                    </p>
                    <div className="flex items-center justify-between gap-1 text-[9px] text-slate-500 dark:text-slate-400">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/5 font-semibold">
                        {resolveRoutineModelTarget(routine).shortLabel}
                      </span>
                      {routine.lastRunTimestamp && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (routine.lastRunMissionId) {
                              setActiveMission(routine.lastRunMissionId);
                            }
                          }}
                          className={cn(
                            'truncate text-emerald-600 dark:text-emerald-400 font-medium',
                            routine.lastRunMissionId && 'hover:underline cursor-pointer'
                          )}
                          title={routine.lastRunMissionId ? 'Click to open Mission trace' : (routine.lastReceipt || '')}
                        >
                          Last: {routine.lastRunTimestamp}{routine.lastRunMissionId ? ' • Trace →' : ''}
                        </button>
                      )}
                    </div>
                    {routine.lastReceipt && (
                      <p className="text-[10px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-white/[0.03] px-2 py-1 rounded-md truncate" title={routine.lastReceipt}>
                        {routine.lastReceipt}
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 dark:border-white/5 text-[10px]" onClick={(e) => e.stopPropagation()}>
                      <span className="text-slate-400 font-mono flex items-center gap-1 truncate max-w-[115px]" title={routine.schedule}>
                        <Clock className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">{routine.schedule}</span>
                      </span>
                      <div className="flex items-center gap-1">
                        {(() => {
                          const isRoutineRunning = runningRoutineIds.includes(routine.id);
                          return (
                            <button
                              onClick={() => onExecuteRoutineNow?.(routine)}
                              disabled={isRoutineRunning}
                              className={cn(
                                'px-2 py-0.5 rounded font-bold flex items-center gap-1 transition',
                                isRoutineRunning
                                  ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 cursor-wait'
                                  : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 cursor-pointer'
                              )}
                              title={isRoutineRunning ? 'Running in background...' : 'Execute Routine Now'}
                            >
                              <Play className={cn('h-2.5 w-2.5', isRoutineRunning && 'animate-pulse')} />
                              <span>{isRoutineRunning ? 'Running...' : 'Run'}</span>
                            </button>
                          );
                        })()}
                        <button
                          onClick={() => {
                            setSelectedRoutineForEdit(routine);
                            setIsRoutineModalOpen(true);
                          }}
                          className="px-2 py-0.5 rounded bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-blue-600 hover:text-white font-semibold flex items-center gap-1 cursor-pointer transition"
                          title="Edit Routine (.md)"
                        >
                          <Pencil className="h-2.5 w-2.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => deleteRoutine(routine.id)}
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition"
                          title="Delete Routine (.md)"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 3: PROJECTS & NESTED MISSIONS (Antigravity Clean Footprint) */}
            {sidebarTab === 'workspaces' && (
              <div className="px-2 py-2 space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Projects
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsAddingProject((v) => !v)}
                    title="Create new project"
                    className="p-1 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {isAddingProject && (
                  <form onSubmit={handleCreateProject} className="flex items-center gap-1 px-1">
                    <input
                      autoFocus
                      value={newProjectName}
                      onChange={(e) => setNewProjectName(e.target.value)}
                      placeholder="Project name..."
                      className="flex-1 px-2 py-1 text-xs rounded-lg bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 outline-none focus:border-blue-500"
                    />
                    <button
                      type="submit"
                      className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                    >
                      Add
                    </button>
                  </form>
                )}

                <div className="space-y-1">
                  {projects.map((proj) => {
                    const isCollapsed = Boolean(collapsedProjects[proj]);
                    const projMissions = missions.filter((m) => (missionProjectMap[m.id] || projects[0]) === proj);
                    return (
                      <div key={proj} className="space-y-0.5">
                        {/* Project Folder Row */}
                        <div className="group flex items-center justify-between px-1.5 py-1 rounded-lg hover:bg-slate-200/50 dark:hover:bg-white/5 transition-colors">
                          <button
                            type="button"
                            onClick={() => setCollapsedProjects((prev) => ({ ...prev, [proj]: !prev[proj] }))}
                            className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            {isCollapsed ? (
                              <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
                            ) : (
                              <ChevronDown className="h-3 w-3 text-slate-400 shrink-0" />
                            )}
                            <Folder className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                              {proj}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const newId = `mission-${Date.now()}`;
                              const nextMap = { ...missionProjectMap, [newId]: proj };
                              setMissionProjectMap(nextMap);
                              try { localStorage.setItem('sutraflow_hq_mission_projects_v1', JSON.stringify(nextMap)); } catch {}
                              setCollapsedProjects((prev) => ({ ...prev, [proj]: false }));
                              handleStartNewMission(newId);
                            }}
                            title={`New mission in ${proj}`}
                            className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        {/* Nested Missions */}
                        {!isCollapsed && (
                          <div className="pl-4 space-y-0.5">
                            {projMissions.length === 0 ? (
                              <p className="px-2 py-1 text-[11px] text-slate-400/70 italic">No sessions yet</p>
                            ) : (
                              projMissions.map((mission) => {
                                const isRunning = runningMissionIds.includes(mission.id);
                                const isActive = activeMissionId === mission.id;
                                const age = formatCompactAge((mission as any).updatedAt || (mission as any).createdAt);
                                return (
                                  <div
                                    key={mission.id}
                                    onClick={() => setActiveMission(mission.id)}
                                    className={cn(
                                      'px-2 py-1.5 rounded-lg transition-all cursor-pointer group/item flex items-center justify-between gap-2',
                                      isActive
                                        ? 'bg-white dark:bg-white/[0.08] text-slate-900 dark:text-white shadow-2xs border border-slate-200/80 dark:border-white/10'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-white/[0.04]'
                                    )}
                                  >
                                    <span className="text-xs truncate flex-1 font-medium">
                                      {getCleanMissionTitle(mission)}
                                    </span>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      {isRunning ? (
                                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" title="Running" />
                                      ) : age ? (
                                        <span className="text-[10px] text-slate-400 group-hover/item:hidden">{age}</span>
                                      ) : null}
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          deleteMission(mission.id);
                                        }}
                                        className="hidden group-hover/item:inline-flex p-0.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                                        title="Delete Mission"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 4: KNOWLEDGE & DRIVES */}
            {sidebarTab === 'knowledge' && (
              <div className="p-1">
                <GenieDriveTree
                  onFileSelect={(file) => {
                    const targetPath = file.path || file.id;
                    if (typeof window !== 'undefined') {
                      window.dispatchEvent(new CustomEvent('genieflow:create-canvas', {
                        detail: {
                          id: targetPath,
                          title: file.name,
                          content: file.content ?? '',
                          type: 'document'
                        }
                      }));
                    }
                    setActiveViewportFile(targetPath);
                  }}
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
              onMouseEnter={() => { if (autoCollapse) { setSidebarTab('knowledge'); setIsSidebarMinimized(false); } }}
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
              onMouseEnter={() => { if (autoCollapse) { setSidebarTab('assistants'); setIsSidebarMinimized(false); } }}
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
              onMouseEnter={() => { if (autoCollapse) { setSidebarTab('routines'); setIsSidebarMinimized(false); } }}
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
              onMouseEnter={() => { if (autoCollapse) { setSidebarTab('workspaces'); setIsSidebarMinimized(false); } }}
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
              onMouseEnter={() => { if (autoCollapse) { setSidebarTab('settings'); setIsSidebarMinimized(false); } }}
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
          onRunNow={onExecuteRoutineNow}
        />
      )}
    </div>
  );
}
