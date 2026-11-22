import React, { useState } from 'react';
import {
  Layers,
  BookOpen,
  Brain,
  ListChecks,
  FileText,
  Search,
  Sparkles,
  ArrowUpRight,
  ChevronRight,
} from 'lucide-react';
import rocketIcon from '../../assets/icons/3d/rocket.png';
import booksIcon from '../../assets/icons/3d/books.png';
import brainIcon from '../../assets/icons/3d/brain.png';
import bullseyeIcon from '../../assets/icons/3d/bullseye.png';
import memoIcon from '../../assets/icons/3d/memo.png';
import magnifierIcon from '../../assets/icons/3d/magnifier.png';
import sparklesIcon from '../../assets/icons/3d/sparkles.png';

interface AgentHQEmptyLaunchpadProps {
  onLaunchPrompt: (prompt: string) => void;
}

const STYLE_STORAGE_KEY = 'agent_hq_launchpad_style';

const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

const PRIMARY_CARDS = [
  {
    id: 'parallel-swarm',
    title: 'Run Parallel Agents',
    badge: 'Multi-Project',
    description:
      'Spin up parallel workstreams across multiple projects, track checkpoints, and merge outputs.',
    icon3d: rocketIcon,
    classicIcon: Layers,
    classicAccent: 'from-blue-600 to-indigo-600',
    surfaceGradient:
      'bg-gradient-to-b from-[#EDF3FA] via-[#F7F9FC] to-[#FFFFFF] dark:from-[#172136] dark:via-[#12192A] dark:to-[#0F1523]',
    edgeBorder: 'border-[#C9DCF5] hover:border-blue-400 dark:border-blue-400/25 dark:hover:border-blue-400/60',
    topSheen: 'from-blue-500/45 via-indigo-400/25 to-transparent',
    pedestalBg: 'from-white via-blue-50/70 to-blue-100/50 dark:from-blue-500/25 dark:to-indigo-950/60',
    badgeClass:
      'bg-white/90 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-400/25',
    prompt:
      'Help me set up and run parallel agent workstreams across my active projects. First ask me which 2–3 projects or tasks I want running in parallel, then create a coordinated PLAN.md with parallel tracks and checkpoints.',
  },
  {
    id: 'skill-playbook',
    title: 'Create Skill or Playbook',
    badge: 'Guided Walkthrough',
    description:
      'Step-by-step interview to craft a reusable SKILL.md or playbook and save it straight to your brain.',
    icon3d: booksIcon,
    classicIcon: BookOpen,
    classicAccent: 'from-violet-600 to-purple-600',
    surfaceGradient:
      'bg-gradient-to-b from-[#F2EFFA] via-[#F9F8FD] to-[#FFFFFF] dark:from-[#1F1A36] dark:via-[#171429] dark:to-[#121020]',
    edgeBorder: 'border-[#DCD3F6] hover:border-violet-400 dark:border-violet-400/25 dark:hover:border-violet-400/60',
    topSheen: 'from-violet-500/45 via-purple-400/25 to-transparent',
    pedestalBg: 'from-white via-violet-50/70 to-purple-100/50 dark:from-violet-500/25 dark:to-purple-950/60',
    badgeClass:
      'bg-white/90 text-violet-700 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-400/25',
    prompt:
      'Walk me step-by-step through creating a new reusable Skill or Playbook. Interview me with 3 short questions about the goal, rules, and output format, then write the finished SKILL.md or playbook file into my vault.',
  },
  {
    id: 'upgrade-brain',
    title: 'Organize & Upgrade Brain',
    badge: 'Vault Health',
    description:
      'Audit folders, update VAULT_MANIFEST.md, remove clutter, and surface workflow bottlenecks.',
    icon3d: brainIcon,
    classicIcon: Brain,
    classicAccent: 'from-emerald-600 to-teal-600',
    surfaceGradient:
      'bg-gradient-to-b from-[#ECF7F3] via-[#F6FBFA] to-[#FFFFFF] dark:from-[#122926] dark:via-[#10201E] dark:to-[#0E1818]',
    edgeBorder: 'border-[#C5E8DC] hover:border-emerald-400 dark:border-emerald-400/25 dark:hover:border-emerald-400/60',
    topSheen: 'from-emerald-500/45 via-teal-400/25 to-transparent',
    pedestalBg: 'from-white via-emerald-50/70 to-teal-100/50 dark:from-emerald-500/25 dark:to-teal-950/60',
    badgeClass:
      'bg-white/90 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/25',
    prompt:
      'Inspect my workspace and memory vault using list_dir and view_file, audit organization and any bottlenecks, and propose 3 concrete upgrades to keep my brain clean and fast before making edits.',
  },
  {
    id: 'project-plan',
    title: 'Build Plan & Stay on Track',
    badge: 'Plan-First',
    description:
      'Draft a structured PLAN.md with numbered phases, milestones, and verifiable checkboxes.',
    icon3d: bullseyeIcon,
    classicIcon: ListChecks,
    classicAccent: 'from-amber-500 to-orange-600',
    surfaceGradient:
      'bg-gradient-to-b from-[#FAF3EB] via-[#FDF9F5] to-[#FFFFFF] dark:from-[#2B2014] dark:via-[#201912] dark:to-[#18130F]',
    edgeBorder: 'border-[#F2DAC0] hover:border-amber-400 dark:border-amber-400/25 dark:hover:border-amber-400/60',
    topSheen: 'from-amber-500/45 via-orange-400/25 to-transparent',
    pedestalBg: 'from-white via-amber-50/70 to-orange-100/50 dark:from-amber-500/25 dark:to-orange-950/60',
    badgeClass:
      'bg-white/90 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/25',
    prompt:
      'Ask me what project or goal I want to tackle, then draft a structured AI_GENERATED_DOCS/PLAN.md with numbered phases, - [ ] checkboxes, and clear verification steps so we stay on track.',
  },
];

const SECONDARY_CHIPS = [
  {
    id: 'draft-deliverable',
    title: 'Draft Deliverable to Viewport',
    subtitle: 'Reports, briefs, dashboards & code',
    icon3d: memoIcon,
    classicIcon: FileText,
    classicAccent: 'from-sky-500 to-blue-600',
    badge: 'Viewport Ready',
    prompt:
      'I want to draft a complete deliverable straight into the right-hand Viewport. Ask me what type of document, dashboard, or script we are creating and who the audience is, then build it with zero placeholders.',
  },
  {
    id: 'research-audit',
    title: 'Deep Research & Bottleneck Audit',
    subtitle: 'Local files + DuckDuckGo / Perplexity',
    icon3d: magnifierIcon,
    classicIcon: Search,
    classicAccent: 'from-rose-500 to-pink-600',
    badge: 'Verified Facts',
    prompt:
      'Run a grounded research and bottleneck audit. Ask me for the topic, folder, or URL to investigate, inspect the real sources first, and present findings with concrete next-step options.',
  },
];

export const AgentHQEmptyLaunchpad: React.FC<AgentHQEmptyLaunchpadProps> = ({
  onLaunchPrompt,
}) => {
  const [styleMode, setStyleMode] = useState<'studio' | 'classic'>(() => {
    try {
      return localStorage.getItem(STYLE_STORAGE_KEY) === 'classic' ? 'classic' : 'studio';
    } catch {
      return 'studio';
    }
  });

  const toggleStyle = (next: 'studio' | 'classic') => {
    setStyleMode(next);
    try {
      localStorage.setItem(STYLE_STORAGE_KEY, next);
    } catch {}
  };

  if (styleMode === 'classic') {
    const allClassic = [
      ...PRIMARY_CARDS.map((c) => ({
        id: c.id,
        title: c.title,
        badge: c.badge,
        description: c.description,
        icon: c.classicIcon,
        accent: c.classicAccent,
        prompt: c.prompt,
      })),
      ...SECONDARY_CHIPS.map((c) => ({
        id: c.id,
        title: c.title,
        badge: c.badge,
        description: c.subtitle,
        icon: c.classicIcon,
        accent: c.classicAccent,
        prompt: c.prompt,
      })),
    ];

    return (
      <div className="w-full max-w-4xl mx-auto py-4 px-2 flex flex-col items-center animate-in fade-in duration-300">
        <div className="w-full flex justify-end mb-2">
          <div className="inline-flex items-center p-0.5 rounded-xl bg-white dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06] shadow-sm text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => toggleStyle('studio')}
              className="px-2.5 py-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Studio 3D
            </button>
            <button
              type="button"
              onClick={() => toggleStyle('classic')}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
            >
              Classic
            </button>
          </div>
        </div>

        <div className="text-center max-w-2xl mb-6 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/20 text-[11px] font-bold text-blue-700 dark:text-blue-300 tracking-wide uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Parallel Command Center
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            {getTimeGreeting()}. What are we moving forward?
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
          {allClassic.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onLaunchPrompt(card.prompt)}
                className="group text-left p-3.5 rounded-2xl bg-white dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.06] hover:border-blue-400/70 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`h-8 w-8 rounded-xl bg-gradient-to-br ${card.accent} flex items-center justify-center text-white shrink-0`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300">
                    {card.badge}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                      {card.title}
                    </h3>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-500 shrink-0" />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                    {card.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto py-1 sm:py-2 px-1 flex flex-col gap-4 animate-in fade-in duration-500">
      {/* TOP LIFTED BENTO TRAY (Groq-Inspired Architectural Header Panel) */}
      <section className="sutra-bento-tray rounded-[22px] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/75 dark:divide-white/[0.07]">
          {/* Left: Greeting & Value Prop */}
          <div className="lg:col-span-8 p-5 sm:p-6 flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-b from-[#EDF3FA] to-white dark:from-blue-500/20 dark:to-slate-900 border border-[#C9DCF5] dark:border-blue-400/25 shadow-[0_6px_16px_-6px_rgba(37,99,235,0.22),inset_0_1px_0_rgba(255,255,255,0.95)] flex items-center justify-center shrink-0">
              <img
                src={sparklesIcon}
                alt=""
                className="h-9 w-9 object-contain drop-shadow-[0_4px_8px_rgba(37,99,235,0.28)] select-none"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                {getTimeGreeting()}. What are we moving forward?
              </h1>
              <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Coordinate parallel agents, build reusable skills & playbooks, or audit and organize your brain.
              </p>
            </div>
          </div>

          {/* Right: Live Local Engine Status & Style Switcher */}
          <div className="lg:col-span-4 p-4 sm:p-5 bg-slate-50/60 dark:bg-white/[0.015] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span>RTX 4090 · Local Ready</span>
              </div>

              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-white/[0.06] border border-slate-200/90 dark:border-white/[0.08] text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => toggleStyle('studio')}
                  className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-sm"
                >
                  Studio
                </button>
                <button
                  type="button"
                  onClick={() => toggleStyle('classic')}
                  className="px-2 py-0.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Classic
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                29 Unified MCP Tools · Plan-First
              </span>
              <button
                type="button"
                onClick={() => onLaunchPrompt(PRIMARY_CARDS[0].prompt)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-300/80 dark:border-white/15 shadow-[0_1px_2px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] hover:border-blue-400 text-[11px] font-bold text-slate-800 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-300 transition-all"
              >
                Quick Start
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM LIFTED BENTO TRAY (Nested Sculpted Tactile Cards + Matte Texture) */}
      <section className="sutra-bento-tray rounded-[22px] p-4 sm:p-5 space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {PRIMARY_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onLaunchPrompt(card.prompt)}
              className={`sutra-sculpted-card group text-left p-4 rounded-[18px] border ${card.surfaceGradient} ${card.edgeBorder} flex items-start gap-4`}
            >
              {/* Colored Top Edge Sheen */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${card.topSheen}`}
              />

              {/* Sculpted 3D Icon Pedestal */}
              <div
                className={`relative z-10 h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-2xl bg-gradient-to-b ${card.pedestalBg} border border-white/90 dark:border-white/15 shadow-[0_6px_14px_-6px_rgba(15,23,42,0.18),inset_0_1px_1px_rgba(255,255,255,0.95)] flex items-center justify-center transition-transform duration-300 group-hover:scale-105`}
              >
                <img
                  src={card.icon3d}
                  alt={card.title}
                  className="h-9 w-9 object-contain drop-shadow-[0_6px_8px_rgba(15,23,42,0.22)] transition-transform duration-300 group-hover:-rotate-3 select-none"
                />
              </div>

              {/* Card Text */}
              <div className="relative z-10 flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[14px] font-bold tracking-tight text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors truncate">
                    {card.title}
                  </h3>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0 ${card.badgeClass}`}
                  >
                    {card.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                  {card.description}
                </p>
                <div className="pt-0.5 flex items-center justify-end text-[11px] font-semibold text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  <span>Launch</span>
                  <ChevronRight className="h-3.5 w-3.5 ml-0.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Hairline Divider + Slim Sculpted Secondary Row */}
        <div className="pt-3 border-t border-slate-200/75 dark:border-white/[0.07] grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SECONDARY_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => onLaunchPrompt(chip.prompt)}
              className="sutra-sculpted-card group flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-gradient-to-b from-[#F4F6FA] to-[#FFFFFF] dark:from-[#161D2E] dark:to-[#111624] border border-slate-200/90 dark:border-white/[0.09] hover:border-blue-400/80 dark:hover:border-blue-400/50"
            >
              <div className="relative z-10 flex items-center gap-3 min-w-0">
                <div className="h-8 w-8 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/10 shadow-sm flex items-center justify-center shrink-0">
                  <img
                    src={chip.icon3d}
                    alt={chip.title}
                    className="h-5 w-5 object-contain group-hover:scale-110 transition-transform select-none"
                  />
                </div>
                <div className="text-left min-w-0">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-300 truncate">
                    {chip.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {chip.subtitle}
                  </div>
                </div>
              </div>
              <ChevronRight className="relative z-10 h-4 w-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
