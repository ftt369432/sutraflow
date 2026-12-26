import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Cpu,
  Dumbbell,
  LineChart,
  Sparkles,
  Zap,
} from 'lucide-react';
import { SEO } from '../components/SEO';

interface SuiteApp {
  id: string;
  name: string;
  tagline: string;
  description: string;
  url: string;
  fallbackUrl?: string;
  price: string;
  badge: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
  highlights: string[];
}

const DECK_SUITE_APPS: SuiteApp[] = [
  {
    id: 'savordeck',
    name: 'SavorDeck',
    tagline: 'Recipe Clipper, Cookbooks & Smart Groceries',
    description:
      'Share any TikTok, Instagram Reel, YouTube, or web recipe link — pulls ingredients (with smart estimates when omitted), creator avatars, live 0.5x–3x scaling, grocery lists, and 1-tap Apple/Google Calendar meal scheduling.',
    url: 'https://savordeck.sutraflow.us',
    fallbackUrl: 'https://savordeck-app.netlify.app',
    price: '$4.99/mo · $29.99/yr',
    badge: 'Consumer PWA + Android',
    accent: 'from-sky-500 to-cyan-400',
    icon: BookOpen,
    highlights: [
      'Auto-pulls TikTok ASR transcripts & IG Reels via AI',
      'Creator avatars + filter by favorite creators',
      'Create your own family recipes + .ics / Google Cal',
    ],
  },
  {
    id: 'formvault',
    name: 'FormVault',
    tagline: 'Workouts, Boxing Rounds & Weekly Routine',
    description:
      'Clip lifting, mobility, boxing, heavy bag, and MMA routines from any video link or build your own from scratch. Includes built-in 30s/60s/2m/3m round timers and 1-tap recurring weekly iPhone & Google Calendar export.',
    url: 'https://formvault.sutraflow.us',
    fallbackUrl: 'https://formvault-app.netlify.app',
    price: '$4.99/mo · $29.99/yr',
    badge: 'Consumer PWA + Android',
    accent: 'from-emerald-500 to-teal-400',
    icon: Dumbbell,
    highlights: [
      'Boxing & Combat category + 2m / 3m round timer',
      'AI watches IG & TikTok videos to list spoken moves',
      'Export full weekly routine to Apple / Google Cal (.ics)',
    ],
  },
  {
    id: 'actiondeck',
    name: 'ActionDeck',
    tagline: 'Videos & Ideas → Business Playbooks & SOPs',
    description:
      'Turn YouTube tutorials, TikTok breakdowns, Instagram Reels, and raw voice notes into structured business models, tool lists, spoken hooks, checkable Action Queues, and 1-click Markdown exports for your SutraFlow Vault.',
    url: 'https://actiondeck.sutraflow.us',
    fallbackUrl: 'https://actiondeck-app.netlify.app',
    price: '$4.99/mo · $29.99/yr',
    badge: 'Founder PWA + Vault Sync',
    accent: 'from-violet-500 to-indigo-400',
    icon: Zap,
    highlights: [
      'Dual-stream extraction: full transcript + on-screen notes',
      '1-click .md export straight into SutraFlow / Antigravity',
      'Global Action Queue + Google / iPhone time-blocking',
    ],
  },
  {
    id: 'trading-desk',
    name: 'SutraFlow Trading Desk',
    tagline: 'Zero-Custody Sovereign BYOK Workstation',
    description:
      'Local-first encrypted BYOK execution engine with air-gapped read-only backtesting, hard daily risk lockouts, and zero cloud custody of customer broker keys.',
    url: 'https://trade.sutraflow.us',
    price: 'Sovereign License',
    badge: 'Desktop Workstation',
    accent: 'from-amber-500 to-orange-400',
    icon: LineChart,
    highlights: [
      'AES-256-GCM local key vault (keys never leave PC)',
      'Air-gapped out-of-sample research loop',
      'Deterministic risk rails & morning digest',
    ],
  },
];

export default function AppsPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#050510] text-gray-900 dark:text-white selection:bg-blue-500/30">
      <SEO
        title="Apps & Deck Suite — SutraFlow OS"
        description="Launch SavorDeck, FormVault, ActionDeck, and SutraFlow Trading Desk — thin-client apps powered by one SutraFlow MCP Hub."
      />

      {/* Top Bar */}
      <header className="sticky top-0 z-40 px-4 py-4 bg-white/80 dark:bg-[#050510]/80 backdrop-blur-xl border-b border-gray-200/70 dark:border-white/10">
        <div className="container mx-auto max-w-6xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300 hover:text-blue-500 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              SutraFlow OS
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/mcp"
              className="text-xs font-bold uppercase tracking-widest text-cyan-600 dark:text-cyan-400 hover:text-blue-500 transition-colors"
            >
              MCP Cloud
            </Link>
            <Link
              to="/workbench"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-blue-500/20 transition"
            >
              Workbench
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl px-4 py-14 space-y-12">
        {/* Hero */}
        <section className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-cyan-400 text-xs font-bold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5" />
            Thin-Client Apps · One Fat MCP Hub
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-tight">
            The SutraFlow{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-cyan-400 to-emerald-500">
              App Suite
            </span>
          </h1>
          <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
            Fast, focused mobile &amp; web apps that work standalone on day one — and sync seamlessly with your
            SutraFlow MCP Hub for smart rules, Markdown playbooks, and cross-app calendar automation.
          </p>
        </section>

        {/* Apps Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {DECK_SUITE_APPS.map((app) => {
            const Icon = app.icon;
            return (
              <article
                key={app.id}
                className="rounded-3xl p-6 sm:p-7 bg-gray-50/90 dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 shadow-xl flex flex-col justify-between gap-6 hover:border-blue-500/40 transition"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${app.accent} text-white flex items-center justify-center shadow-lg`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className="text-xl font-black tracking-tight">{app.name}</h2>
                        <div className="text-xs font-bold text-blue-600 dark:text-cyan-400">{app.tagline}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-300 shrink-0">
                      {app.badge}
                    </span>
                  </div>

                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{app.description}</p>

                  <ul className="space-y-2 text-xs font-semibold text-gray-700 dark:text-gray-200">
                    {app.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-gray-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    {app.price}
                  </span>
                  <div className="flex items-center gap-2">
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-blue-500/20 transition"
                    >
                      Launch App
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* MCP Hub Cross-Sync CTA */}
        <section className="rounded-3xl p-7 sm:p-9 bg-gradient-to-br from-blue-600/10 via-cyan-500/10 to-emerald-500/10 border border-blue-500/20 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              <Cpu className="w-4 h-4" />
              SutraFlow MCP Hub
            </div>
            <h3 className="text-2xl font-black tracking-tight">
              Connect SavorDeck, FormVault &amp; ActionDeck With Smart Rules
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
              Keep your mobile apps fast and clutter-free while your SutraFlow MCP Hub runs voice onboarding, dietary
              guardrails, training phases, and automatic calendar conflict resolution behind the scenes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/mcp"
              className="px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black uppercase tracking-widest inline-flex items-center gap-2 shadow-lg shadow-blue-500/20 transition"
            >
              <Calendar className="w-4 h-4" />
              Explore MCP Cloud
            </Link>
            <Link
              to="/masterclass"
              className="px-5 py-3 rounded-2xl bg-white dark:bg-white/10 border border-gray-200 dark:border-white/15 text-xs font-black uppercase tracking-widest hover:border-blue-500 transition"
            >
              App-Building Class
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
