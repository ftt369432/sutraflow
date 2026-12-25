import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Layers,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  Plus,
  Check,
} from 'lucide-react';
import {
  listVerticalPacks,
  getActiveHudPreset,
  setActiveVerticalPack,
  type HudMetricKey,
  type PackHudRecommendedRoutine,
} from '../../services/packs/verticalPackEngine';
import { useRoutineStore } from '../../store/routineStore';
import { useReviewQueueStore } from '../../store/reviewQueueStore';
import { useHQStore } from '../../store/hqStore';
import { useAttachedDriveStore } from '../../store/attachedDriveStore';
import { useTaskStore } from '../../store/taskStore';

const ACCENT_STYLES: Record<string, { badge: string; ring: string; pill: string }> = {
  blue: {
    badge: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    ring: 'hover:border-blue-400/60',
    pill: 'hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:border-blue-400/50',
  },
  indigo: {
    badge: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
    ring: 'hover:border-indigo-400/60',
    pill: 'hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:border-indigo-400/50',
  },
  emerald: {
    badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    ring: 'hover:border-emerald-400/60',
    pill: 'hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-400/50',
  },
  amber: {
    badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
    ring: 'hover:border-amber-400/60',
    pill: 'hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:border-amber-400/50',
  },
};

export const VerticalPackHudStrip: React.FC = () => {
  const navigate = useNavigate();
  const packs = listVerticalPacks();
  const [packTick, setPackTick] = useState(0);

  const routines = useRoutineStore((s) => s.routines);
  const addRoutine = useRoutineStore((s) => s.addRoutine);
  const reviewItems = useReviewQueueStore((s) => s.items);
  const missions = useHQStore((s) => s.missions);
  const drives = useAttachedDriveStore((s) => s.drives);
  const tasks = useTaskStore((s) => s.tasks);

  useEffect(() => {
    const onPackChange = () => setPackTick((n) => n + 1);
    window.addEventListener('sutraflow:vertical-pack-changed', onPackChange);
    return () => window.removeEventListener('sutraflow:vertical-pack-changed', onPackChange);
  }, []);

  // Re-evaluate active HUD preset declaratively from .agents/packs/*/vertical_manifest.json
  void packTick;
  const active = getActiveHudPreset();
  const accent = ACCENT_STYLES[active.preset.accent || 'blue'] || ACCENT_STYLES.blue;

  const metricValues: Record<HudMetricKey, number> = {
    active_routines: routines.filter((r) => r.isActive).length,
    review_queue: reviewItems.filter((i) => i.status === 'ready_for_review' || i.status === 'running').length,
    pending_tasks: tasks.filter((t: any) => !t.completed && t.status !== 'completed' && t.status !== 'done').length,
    active_missions: missions.length,
    attached_drives: drives.filter((d) => d.type !== 'generated').length,
    pre_flight_gates: active.preFlightGateCount,
  };

  const handleSelectPack = (verticalId: string) => {
    setActiveVerticalPack(verticalId === 'universal-core' ? null : verticalId);
    setPackTick((n) => n + 1);
  };

  const handleLaunchPrompt = (prompt: string) => {
    try {
      sessionStorage.setItem('sutraflow_pending_hq_prompt', prompt);
      window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
    } catch {}
    navigate('/hq');
  };

  const handleActivateRoutine = (r: PackHudRecommendedRoutine) => {
    const exists = routines.some((ex) => ex.title.toLowerCase() === r.title.toLowerCase());
    if (exists) return;
    const slug = r.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 48);
    addRoutine({
      title: r.title,
      fileName: `${slug}.md`,
      category: active.verticalId === 'universal-core' ? 'business' : 'legal',
      schedule: r.schedule,
      description: r.description,
      isActive: true,
      localOnly: Boolean(r.localOnly),
      modelTier: 'auto',
      instructionsMarkdown: r.instructionsMarkdown,
    });
  };

  return (
    <div className="mb-5 rounded-2xl bg-white/95 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800/80 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.14)] p-4 space-y-3.5">
      {/* Top Bar: Active Vertical Pack Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 shrink-0 ${accent.badge}`}>
            <Layers className="w-3.5 h-3.5" />
            <span>{active.displayName}</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {active.preset.subtitle}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {active.preFlightGateCount > 0 && (
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-semibold">
              <ShieldCheck className="w-3 h-3" />
              {active.preFlightGateCount} Deficit Gates Active
            </span>
          )}
          <select
            aria-label="Active Vertical Pack"
            value={active.verticalId}
            onChange={(e) => handleSelectPack(e.target.value)}
            className="text-xs font-semibold rounded-lg px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          >
            <option value="universal-core">Universal Core (No Pack)</option>
            {packs.map((p) => (
              <option key={p.verticalId} value={p.verticalId}>
                {p.displayName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Manifest-Driven KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {active.preset.kpis.map((kpi) => (
          <button
            key={kpi.id}
            type="button"
            onClick={() => navigate(kpi.route)}
            className={`group text-left rounded-xl p-3 bg-slate-50/80 dark:bg-slate-950/50 border border-slate-200/70 dark:border-slate-800 transition-all cursor-pointer ${accent.ring}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xl font-black text-slate-900 dark:text-white font-mono">
                {metricValues[kpi.metric] ?? 0}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 transition-colors" />
            </div>
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-1 truncate">
              {kpi.label}
            </div>
            <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
              {kpi.hint}
            </div>
          </button>
        ))}
      </div>

      {/* Quick-Launch Prompts & 1-Click Starter Routines */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 mr-1">
          <Sparkles className="w-3 h-3 text-blue-500" />
          Launch
        </span>
        {active.preset.quick_prompts.map((qp, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleLaunchPrompt(qp.prompt)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 transition-all cursor-pointer ${accent.pill}`}
          >
            {qp.label}
          </button>
        ))}

        {active.preset.recommended_routines.map((r, idx) => {
          const alreadyAdded = routines.some((ex) => ex.title.toLowerCase() === r.title.toLowerCase());
          return (
            <button
              key={`rr-${idx}`}
              type="button"
              disabled={alreadyAdded}
              onClick={() => handleActivateRoutine(r)}
              className={`ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                alreadyAdded
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400 cursor-default'
                  : 'bg-blue-600 hover:bg-blue-700 border-blue-600 text-white cursor-pointer'
              }`}
              title={r.description}
            >
              {alreadyAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
              <span>{alreadyAdded ? `Routine Active: ${r.title}` : `Enable ${r.title}`}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
