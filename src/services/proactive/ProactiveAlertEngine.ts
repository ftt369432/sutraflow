/**
 * ProactiveAlertEngine.ts
 * ============================================================================
 * SutraFlow Proactive Reminder, Calendar Auto-Prep & Popup Alert Engine.
 *
 * - Polls upcoming Calendar events (default 30m lead window)
 * - Grounds reminders with matching Vault & Drive vector snippets
 * - Optionally auto-runs background prep briefs before meetings/deadlines
 * - Supports Popups ON/OFF, global Snooze (15m / 1h / until tomorrow),
 *   per-alert Snooze, Dismiss, Read state, and 1-click Workbench/Agent HQ launch
 * ============================================================================
 */

import { useCalendarStore, CalendarEvent } from '../../store/calendarStore';
import { localVaultVectorIndex } from '../vectordb/localVaultVectorIndex';
import { domainPackRegistry } from '../packs/DomainPackRegistry';

export type AlertSeverity = 'info' | 'reminder' | 'urgent' | 'prep-ready';

export interface ProactiveAlert {
  id: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  createdAt: number;
  read: boolean;
  dismissed: boolean;
  snoozedUntil?: number;
  eventId?: string;
  eventTitle?: string;
  eventStart?: string;
  prepPrompt?: string;
  vaultMatches?: Array<{ name: string; path: string }>;
}

export interface ProactiveSettings {
  popupsEnabled: boolean;
  autoPrepEnabled: boolean;
  leadMinutes: number;
  snoozedUntil: number | null;
}

const ALERTS_KEY = 'sutraflow_proactive_alerts_v1';
const SETTINGS_KEY = 'sutraflow_proactive_settings_v1';
const TRIGGERED_EVENTS_KEY = 'sutraflow_proactive_triggered_events_v1';

export const PROACTIVE_ALERTS_EVENT = 'sutraflow:proactive-alerts-updated';
export const PROACTIVE_POPUP_EVENT = 'sutraflow:proactive-popup';

function readJson<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, val: unknown): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

class ProactiveAlertEngine {
  private static instance: ProactiveAlertEngine;
  private timerId: number | null = null;
  private alerts: ProactiveAlert[] = [];
  private settings: ProactiveSettings;
  private triggeredKeys: Set<string> = new Set();

  private constructor() {
    this.alerts = readJson<ProactiveAlert[]>(ALERTS_KEY, []);
    this.settings = readJson<ProactiveSettings>(SETTINGS_KEY, {
      popupsEnabled: true,
      autoPrepEnabled: true,
      leadMinutes: 30,
      snoozedUntil: null,
    });
    this.triggeredKeys = new Set(readJson<string[]>(TRIGGERED_EVENTS_KEY, []));
  }

  public static getInstance(): ProactiveAlertEngine {
    if (!ProactiveAlertEngine.instance) {
      ProactiveAlertEngine.instance = new ProactiveAlertEngine();
    }
    return ProactiveAlertEngine.instance;
  }

  private emitUpdate(): void {
    writeJson(ALERTS_KEY, this.alerts.slice(0, 50));
    writeJson(SETTINGS_KEY, this.settings);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(PROACTIVE_ALERTS_EVENT, { detail: this.getSnapshot() }));
    }
  }

  public start(): void {
    if (this.timerId !== null || typeof window === 'undefined') return;
    // Initial check shortly after boot, then every 30s
    window.setTimeout(() => void this.checkUpcomingEvents(), 4000);
    this.timerId = window.setInterval(() => void this.checkUpcomingEvents(), 30000);
  }

  public stop(): void {
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public getSettings(): ProactiveSettings {
    return { ...this.settings };
  }

  public isGloballySnoozed(): boolean {
    return Boolean(this.settings.snoozedUntil && Date.now() < this.settings.snoozedUntil);
  }

  public updateSettings(patch: Partial<ProactiveSettings>): ProactiveSettings {
    this.settings = { ...this.settings, ...patch };
    this.emitUpdate();
    return this.getSettings();
  }

  public snoozeGlobal(minutes: number): void {
    const until = minutes <= 0 ? null : Date.now() + minutes * 60 * 1000;
    this.settings.snoozedUntil = until;
    this.emitUpdate();
  }

  public getAlerts(): ProactiveAlert[] {
    const now = Date.now();
    return this.alerts
      .filter(a => !a.dismissed && (!a.snoozedUntil || a.snoozedUntil <= now))
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  public getUnreadCount(): number {
    return this.getAlerts().filter(a => !a.read).length;
  }

  public getSnapshot() {
    return {
      alerts: this.getAlerts(),
      unreadCount: this.getUnreadCount(),
      settings: this.getSettings(),
      globallySnoozed: this.isGloballySnoozed(),
    };
  }

  public pushAlert(
    input: Omit<ProactiveAlert, 'id' | 'createdAt' | 'read' | 'dismissed'>
  ): ProactiveAlert {
    const alert: ProactiveAlert = {
      ...input,
      id: `alert_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
      read: false,
      dismissed: false,
    };
    this.alerts.unshift(alert);
    this.alerts = this.alerts.slice(0, 50);
    this.emitUpdate();

    if (this.settings.popupsEnabled && !this.isGloballySnoozed() && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(PROACTIVE_POPUP_EVENT, { detail: alert }));
    }
    return alert;
  }

  public markRead(id: string): void {
    const target = this.alerts.find(a => a.id === id);
    if (target) {
      target.read = true;
      this.emitUpdate();
    }
  }

  public markAllRead(): void {
    for (const a of this.alerts) a.read = true;
    this.emitUpdate();
  }

  public dismissAlert(id: string): void {
    const target = this.alerts.find(a => a.id === id);
    if (target) {
      target.dismissed = true;
      target.read = true;
      this.emitUpdate();
    }
  }

  public snoozeAlert(id: string, minutes: number): void {
    const target = this.alerts.find(a => a.id === id);
    if (target) {
      target.snoozedUntil = Date.now() + minutes * 60 * 1000;
      target.read = true;
      this.emitUpdate();
    }
  }

  public clearAllAlerts(): void {
    this.alerts = [];
    this.emitUpdate();
  }

  public async buildPrepPromptForEvent(evt: CalendarEvent): Promise<{
    prompt: string;
    vaultMatches: Array<{ name: string; path: string }>;
  }> {
    const pack = domainPackRegistry.resolveEffectivePack(`${evt.title} ${evt.description || ''}`);
    let vaultMatches: Array<{ name: string; path: string }> = [];
    try {
      const hits = await localVaultVectorIndex.searchVault(
        `${evt.title} ${evt.description || ''}`,
        4
      );
      vaultMatches = hits.map(h => ({ name: h.name, path: h.path }));
    } catch {}

    const vaultBlock =
      vaultMatches.length > 0
        ? `\n\nRelevant Vault & Drive files found:\n${vaultMatches.map(m => `- ${m.name} (\`${m.path}\`)`).join('\n')}`
        : '';

    const prompt = [
      `Prepare a crisp, executive action brief for my upcoming event (Domain Pack: ${pack.name}):`,
      `- **Event:** ${evt.title}`,
      `- **When:** ${new Date(evt.start).toLocaleString()}`,
      evt.location ? `- **Location:** ${evt.location}` : '',
      evt.description ? `- **Notes:** ${evt.description}` : '',
      vaultBlock,
      `\nSummarize key objectives, inspect any linked Vault files, list open questions or statutory/operational risks, and draft a ready-to-use agenda or talking points.`,
    ]
      .filter(Boolean)
      .join('\n');

    return { prompt, vaultMatches };
  }

  public async checkUpcomingEvents(): Promise<void> {
    try {
      const events = useCalendarStore.getState().events || [];
      if (events.length === 0) return;

      const now = Date.now();
      const windowMs = Math.max(5, this.settings.leadMinutes) * 60 * 1000;

      for (const evt of events) {
        if (!evt?.start) continue;
        const startMs = new Date(evt.start).getTime();
        if (Number.isNaN(startMs)) continue;

        const diff = startMs - now;
        // Trigger when event starts within [0, leadMinutes]
        if (diff >= -60000 && diff <= windowMs) {
          const triggerKey = `${evt.id}::${evt.start}`;
          if (this.triggeredKeys.has(triggerKey)) continue;

          this.triggeredKeys.add(triggerKey);
          writeJson(TRIGGERED_EVENTS_KEY, Array.from(this.triggeredKeys).slice(-200));

          const minsLeft = Math.max(0, Math.round(diff / 60000));
          const { prompt, vaultMatches } = await this.buildPrepPromptForEvent(evt);

          this.pushAlert({
            title: minsLeft <= 1 ? `Starting now: ${evt.title}` : `In ${minsLeft}m: ${evt.title}`,
            message:
              vaultMatches.length > 0
                ? `Found ${vaultMatches.length} related file(s) in Vault & Drive. Ready to prep in Workbench.`
                : `Upcoming ${(evt as any).type || (evt as any).category || 'event'} — click Prep Now to launch your brief.`,
            severity: minsLeft <= 10 ? 'urgent' : 'reminder',
            eventId: evt.id,
            eventTitle: evt.title,
            eventStart: new Date(evt.start).toISOString(),
            prepPrompt: prompt,
            vaultMatches,
          });
        }
      }
    } catch {
      // non-fatal background check
    }
  }
}

export const proactiveAlertEngine = ProactiveAlertEngine.getInstance();
