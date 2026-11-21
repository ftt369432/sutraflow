import React from 'react';
import {
  Layers,
  BookOpen,
  Brain,
  ListChecks,
  FileText,
  Search,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';

interface AgentHQEmptyLaunchpadProps {
  onLaunchPrompt: (prompt: string) => void;
}

const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

const QUICK_LAUNCH_CARDS = [
  {
    id: 'parallel-swarm',
    title: 'Run Parallel Agents',
    badge: 'Multi-Project',
    description:
      'Spin up parallel workstreams across multiple projects, track progress, and merge outputs.',
    icon: Layers,
    accent: 'from-blue-600 to-indigo-600',
    prompt:
      'Help me set up and run parallel agent workstreams across my active projects. First ask me which 2–3 projects or tasks I want running in parallel, then create a coordinated PLAN.md with parallel tracks and checkpoints.',
  },
  {
    id: 'skill-playbook',
    title: 'Create Skill or Playbook',
    badge: 'Guided Walkthrough',
    description:
      'Step-by-step interview to build a reusable SKILL.md or playbook and save it to your brain.',
    icon: BookOpen,
    accent: 'from-violet-600 to-purple-600',
    prompt:
      'Walk me step-by-step through creating a new reusable Skill or Playbook. Interview me with 3 short questions about the goal, rules, and output format, then write the finished SKILL.md or playbook file into my vault.',
  },
  {
    id: 'upgrade-brain',
    title: 'Organize & Upgrade Brain',
    badge: 'Vault Health',
    description:
      'Audit folders, update VAULT_MANIFEST.md, clean up clutter, and spot workflow bottlenecks.',
    icon: Brain,
    accent: 'from-emerald-600 to-teal-600',
    prompt:
      'Inspect my workspace and memory vault using list_dir and view_file, audit organization and any bottlenecks, and propose 3 concrete upgrades to keep my brain clean and fast before making edits.',
  },
  {
    id: 'project-plan',
    title: 'Build a Plan & Stay on Track',
    badge: 'Plan-First',
    description:
      'Draft a structured PLAN.md with numbered phases, milestones, and checkboxes.',
    icon: ListChecks,
    accent: 'from-amber-500 to-orange-600',
    prompt:
      'Ask me what project or goal I want to tackle, then draft a structured AI_GENERATED_DOCS/PLAN.md with numbered phases, - [ ] checkboxes, and clear verification steps so we stay on track.',
  },
  {
    id: 'draft-deliverable',
    title: 'Draft Deliverable to Viewport',
    badge: 'Viewport Ready',
    description:
      'Build a polished report, business plan, interactive dashboard, or code directly in the canvas.',
    icon: FileText,
    accent: 'from-sky-500 to-blue-600',
    prompt:
      'I want to draft a complete deliverable straight into the right-hand Viewport. Ask me what type of document, dashboard, or script we are creating and who the audience is, then build it with zero placeholders.',
  },
  {
    id: 'research-audit',
    title: 'Deep Research & Audit',
    badge: 'Verified Facts',
    description:
      'Inspect real files or search the web (DuckDuckGo / Perplexity) and synthesize verified insights.',
    icon: Search,
    accent: 'from-rose-500 to-pink-600',
    prompt:
      'Run a grounded research and bottleneck audit. Ask me for the topic, folder, or URL to investigate, inspect the real sources first, and present findings with concrete next-step options.',
  },
];

export const AgentHQEmptyLaunchpad: React.FC<AgentHQEmptyLaunchpadProps> = ({
  onLaunchPrompt,
}) => {
  return (
    <div className="w-full max-w-4xl mx-auto py-6 sm:py-10 px-2 flex flex-col items-center animate-in fade-in duration-500">
      {/* Greeting & Introduction */}
      <div className="text-center max-w-2xl mb-8 space-y-2.5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/20 text-[11px] font-bold text-blue-700 dark:text-blue-300 tracking-wide uppercase">
          <Sparkles className="h-3.5 w-3.5" />
          Agent HQ · Parallel Command Center
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
          {getTimeGreeting()}. What are we moving forward?
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          Launch parallel agent workstreams, build new skills and playbooks with a guided walkthrough, or organize your brain and stay on track.
        </p>
      </div>

      {/* 2x3 Fast-Launch Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 w-full">
        {QUICK_LAUNCH_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onLaunchPrompt(card.prompt)}
              className="group text-left p-4 rounded-2xl bg-white dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.06] hover:border-blue-400/70 dark:hover:border-blue-500/40 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`h-9 w-9 rounded-xl bg-gradient-to-br ${card.accent} flex items-center justify-center text-white shadow-sm shrink-0`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300">
                  {card.badge}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {card.title}
                  </h3>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {card.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
