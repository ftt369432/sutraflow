import React from 'react';
import {
  Activity,
  Bot,
  Clock,
  HardDrive,
  Sparkles,
  CheckCircle2,
  Cpu,
  Layers,
  ArrowUpRight,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { useHQStore } from '../../store/hqStore';
import { useRoutineStore } from '../../store/routineStore';
import { useAttachedDriveStore } from '../../store/attachedDriveStore';

interface ProfileUsageStatsTabProps {
  subscription: any;
  onNavigateAgents: () => void;
}

export const ProfileUsageStatsTab: React.FC<ProfileUsageStatsTabProps> = ({
  subscription,
  onNavigateAgents,
}) => {
  const missions = useHQStore((s) => s.missions || []);
  const routines = useRoutineStore((s) => s.routines || []);
  const drives = useAttachedDriveStore((s) => s.drives || []);

  const activeRoutines = routines.filter((r) => r.isActive);
  const localOnlyRoutines = routines.filter((r) => r.localOnly);
  const totalFiles = drives.reduce((sum, d) => sum + (d.fileCount || 0), 0);
  const totalMessages = missions.reduce((sum, m: any) => sum + (m.history?.length || 0), 0);

  const localGpuStatus =
    typeof window !== 'undefined' ? (window as any).__SUTRAFLOW_LOCAL_GPU__ : null;

  return (
    <div className="space-y-6">
      {/* Live Workspace Telemetry Overview */}
      <Card className="rounded-3xl border-emerald-200/70 dark:border-emerald-500/20 bg-gradient-to-br from-emerald-50/70 via-white to-blue-50/60 dark:from-emerald-950/20 dark:via-[#0f1422] dark:to-blue-950/20 shadow-xs overflow-hidden">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  Live Sovereign Telemetry
                </CardTitle>
                <CardDescription className="text-xs">
                  Real metrics from your active missions, routines, drives, and local GPU engine
                </CardDescription>
              </div>
            </div>
            <Badge className="rounded-full px-2.5 py-1 text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 shadow-none">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              {subscription?.plan ? `${String(subscription.plan).toUpperCase()} Tier` : 'Live'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Agent Missions
              </p>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{missions.length}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {totalMessages} logged turns
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Active Routines
              </p>
              <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {activeRoutines.length}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {routines.length} total · {localOnlyRoutines.length} zero-egress
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Attached Drives
              </p>
              <p className="text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-1">{drives.length}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {totalFiles.toLocaleString()} indexed files
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Local GPU Engine
              </p>
              <p className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">
                {localGpuStatus?.connected ? 'Online' : 'Cloud'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {localGpuStatus?.recommendedChatModel || 'Auto-detect ready'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Active Routines List */}
        <Card className="rounded-3xl border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0f1422] shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Clock className="h-4 w-4 text-blue-500" />
              Saved Autonomous Routines
            </CardTitle>
            <CardDescription className="text-xs">
              Live status directly from your workspace routine store
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {routines.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center rounded-2xl border border-dashed border-slate-200 dark:border-white/10">
                No routines created yet. Ask Agent HQ to build a Quick Routine anytime.
              </p>
            ) : (
              routines.slice(0, 6).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200/70 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        r.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{r.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {r.schedule || 'On-Demand'}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className={`rounded-full text-[10px] font-bold shrink-0 ${
                      r.isActive
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                        : 'text-slate-500'
                    }`}
                  >
                    {r.isActive ? 'Active' : 'Paused'}
                  </Badge>
                </div>
              ))
            )}
            <Button
              className="w-full mt-2 rounded-xl text-xs font-bold"
              variant="outline"
              onClick={onNavigateAgents}
            >
              <Bot className="h-3.5 w-3.5 mr-1.5" />
              Manage Agents &amp; Routines
              <ArrowUpRight className="h-3.5 w-3.5 ml-auto opacity-60" />
            </Button>
          </CardContent>
        </Card>

        {/* Local GPU & Vault Breakdown */}
        <Card className="rounded-3xl border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0f1422] shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Cpu className="h-4 w-4 text-indigo-500" />
              Local Compute &amp; Vaults
            </CardTitle>
            <CardDescription className="text-xs">
              Hardware-agnostic auto-detected engine and mounted drives
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-3.5 rounded-2xl border border-indigo-200/60 dark:border-indigo-500/20 bg-indigo-50/50 dark:bg-indigo-950/20 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                  {localGpuStatus?.connected
                    ? `${String(localGpuStatus.backend).toUpperCase()} (${localGpuStatus.latencyMs}ms)`
                    : 'Auto-Detect Standby'}
                </span>
                <Badge
                  className={`rounded-full text-[10px] font-bold shadow-none ${
                    localGpuStatus?.connected
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {localGpuStatus?.connected ? '$0 Local' : 'Cloud Fallback'}
                </Badge>
              </div>
              {localGpuStatus?.chatModels?.length > 0 && (
                <p className="text-[11px] font-mono text-slate-600 dark:text-slate-400 truncate">
                  {localGpuStatus.chatModels.map((m: any) => m.name).join(' · ')}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Layers className="h-3 w-3" />
                Mounted Drives ({drives.length})
              </p>
              {drives.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                  No drives mounted yet. Attach a folder in Vault &amp; Drive.
                </p>
              ) : (
                drives.slice(0, 4).map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200/70 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/50"
                  >
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2 truncate">
                      <HardDrive className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      <span className="truncate">{d.name}</span>
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0 ml-2">
                      {d.fileCount || 0} files
                    </span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
