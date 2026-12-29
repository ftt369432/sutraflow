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
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react';
import { SEO } from '../components/SEO';

interface SuiteApp {
  id: string;
  name: string;
  emoji: string;
  tagline: string;
  description: string;
  url: string;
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
    emoji: '🍳',
    tagline: 'Turn food videos into dinner — without pausing 47 times',
    description:
      'Ever save a mouthwatering TikTok or Instagram Reel, then stare at your fridge because the chef never listed a single measurement? Drop any link into SavorDeck and watch it turn into a clean recipe card with smart quantity estimates, 1-tap serving scaling, an instant grocery list, and dinner plans right on your phone calendar.',
    url: 'https://savordeck.sutraflow.us',
    price: '5 Free · $4.99/mo · $29.99/yr',
    badge: 'Phone & Web App',
    accent: 'from-sky-500 to-cyan-400',
    icon: BookOpen,
    highlights: [
      'Listens to the whole video & reads recipe photo slides for you',
      'Fills in smart estimated measurements when chefs skip them',
      'Filter by your favorite creators + 1-tap Apple / Google Calendar',
    ],
  },
  {
    id: 'formvault',
    name: 'FormVault',
    emoji: '🥊',
    tagline: 'Your lifting, mobility & boxing coach — right in your pocket',
    description:
      'Stop screenshotting workout carousels and burying them in your camera roll. FormVault reads the exercises straight off workout photos and videos, organizes your Mon–Sun split, fires up live 30s, 60s, and 2–3 minute boxing round timers, and drops your weekly routine straight onto your iPhone or Google Calendar.',
    url: 'https://formvault.sutraflow.us',
    price: '5 Free · $4.99/mo · $29.99/yr',
    badge: 'Phone & Web App',
    accent: 'from-emerald-500 to-teal-400',
    icon: Dumbbell,
    highlights: [
      'Reads exercises right off Instagram workout carousels & Reels',
      'Built-in Boxing & Combat mode with live 2m / 3m round timers',
      'Build custom workouts + export your whole week to your calendar',
    ],
  },
  {
    id: 'actiondeck',
    name: 'ActionDeck',
    emoji: '⚡',
    tagline: 'Where saved business videos & voice notes become real plans',
    description:
      'Your bookmarks folder shouldn’t be where great ideas go to die. Paste any business, creator, or tutorial video — or just tap the mic and talk out what you’re building — and ActionDeck turns it into a personalized step-by-step playbook you can check off, schedule, or export straight into your AI workspace.',
    url: 'https://actiondeck.sutraflow.us',
    price: '5 Free · $9.99/mo · $49.99/yr',
    badge: 'Creator & Founder App',
    accent: 'from-violet-500 to-indigo-400',
    icon: Zap,
    highlights: [
      'Captures every spoken word + key takeaways in seconds',
      'Tap the voice mic to customize any playbook for your own business',
      '1-click Markdown & PDF export + sprint calendar reminders',
    ],
  },
  {
    id: 'trading-desk',
    name: 'SutraFlow Trading Desk',
    emoji: '📈',
    tagline: 'Disciplined desk tools where your keys never leave your machine',
    description:
      'Built for independent traders who want calm structure instead of guesswork. Test strategies in an isolated sandbox, enforce automatic daily risk lockouts to keep emotions out of the driver’s seat, and keep your broker credentials encrypted locally on your own computer.',
    url: 'https://trade.sutraflow.us',
    price: 'Sovereign License',
    badge: 'Desktop Workstation',
    accent: 'from-amber-500 to-orange-400',
    icon: LineChart,
    highlights: [
      'Local encrypted key vault — zero cloud custody of broker keys',
      'Isolated out-of-sample testing & daily morning summaries',
      'Hard risk lockouts & human-in-the-loop approval rails',
    ],
  },
];

export default function AppsPage() {
  return (
    <div
      className="h-[100dvh] w-full overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y bg-white dark:bg-[#050510] text-gray-900 dark:text-white selection:bg-blue-500/30"
      style={{ WebkitOverflowScrolling: 'touch' }}
    >
      <SEO
        title="Apps & Deck Suite — SutraFlow OS"
        description="Explore SavorDeck, FormVault, ActionDeck, and SutraFlow Trading Desk — fun, fast everyday apps powered by one SutraFlow Hub."
      />

      {/* Top Bar */}
      <header className="sticky top-0 z-40 px-4 py-3.5 bg-white/85 dark:bg-[#050510]/85 backdrop-blur-xl border-b border-gray-200/70 dark:border-white/10">
        <div className="container mx-auto max-w-6xl flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300 hover:text-blue-500 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            SutraFlow OS
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/mcp"
              className="text-xs font-bold uppercase tracking-widest text-cyan-600 dark:text-cyan-400 hover:text-blue-500 transition-colors"
            >
              MCP Cloud
            </Link>
            <Link
              to="/workbench"
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-blue-500/20 transition"
            >
              Workbench
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl px-4 pt-10 pb-28 sm:py-14 space-y-10">
        {/* Hero */}
        <section className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-cyan-400 text-xs font-bold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5" />
            Pocket-Sized Apps · One Supercharged Hub
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Everyday Apps That{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-cyan-400 to-emerald-500">
              Actually Do the Work
            </span>
          </h1>
          <p className="text-sm sm:text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
            Fast, fun tools for your kitchen, your workouts, and your biggest ideas. Every app works right in your
            phone’s browser in seconds — no cluttered dashboards, no bloated monthly subscriptions — and plugs into your
            SutraFlow Hub whenever you’re ready to automate more.
          </p>

          {/* 1-Tap Phone Install Tip */}
          <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>
              <strong>On your phone?</strong> Open any app below, tap <strong>Share → Add to Home Screen</strong>{' '}
              (iPhone) or <strong>Install App</strong> (Android) for instant 1-tap access.
            </span>
          </div>
        </section>

        {/* Apps Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {DECK_SUITE_APPS.map((app) => {
            const Icon = app.icon;
            return (
              <article
                key={app.id}
                className="rounded-3xl p-5 sm:p-7 bg-gray-50/90 dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 shadow-xl flex flex-col justify-between gap-5 hover:border-blue-500/40 transition"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${app.accent} text-white flex items-center justify-center shadow-lg shrink-0`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className="text-xl font-black tracking-tight flex items-center gap-1.5">
                          <span>{app.emoji}</span>
                          <span>{app.name}</span>
                        </h2>
                        <div className="text-xs font-bold text-blue-600 dark:text-cyan-400 leading-snug">
                          {app.tagline}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-300 shrink-0">
                      {app.badge}
                    </span>
                  </div>

                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{app.description}</p>

                  <ul className="space-y-2 text-xs font-semibold text-gray-700 dark:text-gray-200">
                    {app.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 mt-1.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-gray-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    {app.price}
                  </span>
                  {app.url.startsWith('/') ? (
                    <Link
                      to={app.url}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-blue-500/20 transition"
                    >
                      Request Access
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  ) : (
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-blue-500/20 transition"
                    >
                      Open App
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </section>

        {/* MCP Hub Cross-Sync CTA */}
        <section className="rounded-3xl p-6 sm:p-9 bg-gradient-to-br from-blue-600/10 via-cyan-500/10 to-emerald-500/10 border border-blue-500/20 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              <Cpu className="w-4 h-4" />
              SutraFlow Smart Hub
            </div>
            <h3 className="text-xl sm:text-2xl font-black tracking-tight">
              Want All Your Apps Talking to Each Other Automatically?
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
              Keep each app fast and clutter-free on your phone while SutraFlow runs the heavy lifting behind the
              scenes — syncing your meal plans, workouts, business playbooks, and weekly calendar without lifting a
              finger.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0 w-full md:w-auto">
            <Link
              to="/mcp"
              className="flex-1 md:flex-none justify-center px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black uppercase tracking-widest inline-flex items-center gap-2 shadow-lg shadow-blue-500/20 transition"
            >
              <Calendar className="w-4 h-4" />
              Explore MCP Cloud
            </Link>
            <Link
              to="/masterclass"
              className="flex-1 md:flex-none text-center px-5 py-3 rounded-2xl bg-white dark:bg-white/10 border border-gray-200 dark:border-white/15 text-xs font-black uppercase tracking-widest hover:border-blue-500 transition"
            >
              Build-Along Class
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
