/**
 * Sovereign ICS Calendar Sync & Export Service
 * Zero-OAuth external calendar import (Google Calendar Secret iCal URL, Outlook ICS, Apple iCloud ICS)
 * + 1-click RFC 5545 .ics export.
 */

import { useCalendarStore, CalendarEvent } from '../../store/calendarStore';

export interface SavedIcsFeed {
  id: string;
  name: string;
  url: string;
  color: string;
  lastSynced?: string;
  eventCount?: number;
}

const ICS_FEEDS_STORAGE_KEY = 'sutraflow_ics_calendar_feeds_v1';

export function loadSavedIcsFeeds(): SavedIcsFeed[] {
  try {
    const raw = localStorage.getItem(ICS_FEEDS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveIcsFeeds(feeds: SavedIcsFeed[]): void {
  try {
    localStorage.setItem(ICS_FEEDS_STORAGE_KEY, JSON.stringify(feeds));
  } catch {}
}

function unfoldIcsLines(icsText: string): string[] {
  const normalized = icsText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = normalized.split('\n');
  const out: string[] = [];
  for (const line of rawLines) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && out.length > 0) {
      out[out.length - 1] += line.slice(1);
    } else if (line.trim()) {
      out.push(line);
    }
  }
  return out;
}

function unescapeIcsValue(val: string): string {
  return val
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function parseIcsDate(raw: string): { date: Date; allDay: boolean } | null {
  const cleaned = raw.trim();
  // All-day: YYYYMMDD
  const dateOnly = /^(\d{4})(\d{2})(\d{2})$/.exec(cleaned);
  if (dateOnly) {
    return {
      date: new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 9, 0, 0),
      allDay: true,
    };
  }
  // Date-time: YYYYMMDDTHHMMSS(Z)?
  const dtMatch = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/.exec(cleaned);
  if (dtMatch) {
    const [, y, mo, d, h, mi, s, isUtc] = dtMatch;
    const date = isUtc
      ? new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s)))
      : new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s));
    return { date, allDay: false };
  }
  const fallback = new Date(cleaned);
  return isNaN(fallback.getTime()) ? null : { date: fallback, allDay: false };
}

function inferLegalEventType(title: string, desc: string): string {
  const text = `${title} ${desc}`.toLowerCase();
  if (/\b(wcab|msc|trial|hearing|court|appearance|status conference)\b/.test(text)) return 'court-date';
  if (/\b(depo|deposition)\b/.test(text)) return 'deposition';
  if (/\b(qme|pqme|ame|medical|exam|ime)\b/.test(text)) return 'qme';
  if (/\b(travel|drive|flight|transit)\b/.test(text)) return 'transit';
  if (/\b(prep|brief|draft|review)\b/.test(text)) return 'preparation';
  return 'deep_work';
}

export function parseIcsEvents(icsText: string, sourceId: string): Omit<CalendarEvent, 'id'>[] {
  const lines = unfoldIcsLines(icsText);
  const events: Omit<CalendarEvent, 'id'>[] = [];
  let inEvent = false;
  let current: Record<string, string> = {};

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      current = {};
      continue;
    }
    if (line === 'END:VEVENT') {
      inEvent = false;
      const startParsed = current.DTSTART ? parseIcsDate(current.DTSTART) : null;
      if (startParsed && current.SUMMARY) {
        const endParsed = current.DTEND ? parseIcsDate(current.DTEND) : null;
        const start = startParsed.date;
        const end = endParsed
          ? endParsed.date
          : new Date(start.getTime() + (startParsed.allDay ? 8 * 3600000 : 3600000));
        const title = unescapeIcsValue(current.SUMMARY);
        const description = current.DESCRIPTION ? unescapeIcsValue(current.DESCRIPTION) : undefined;
        const location = current.LOCATION ? unescapeIcsValue(current.LOCATION) : undefined;
        const eventType = inferLegalEventType(title, description || '');
        events.push({
          title,
          description,
          location,
          start,
          end,
          allDay: startParsed.allDay,
          sourceId,
          eventType,
          tags: ['ics-sync', eventType],
          metadata: { icsUid: current.UID || undefined },
        });
      }
      continue;
    }
    if (!inEvent) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const rawKey = line.slice(0, colonIdx).split(';')[0].toUpperCase();
    const val = line.slice(colonIdx + 1);
    if (!current[rawKey]) current[rawKey] = val;
  }

  return events;
}

/**
 * Normalize pasted calendar URLs so users can paste:
 * - Direct .ics / basic.ics URLs
 * - webcal:// / webcals:// URLs
 * - Google Calendar Public Webpage URLs (https://calendar.google.com/calendar/embed?src=...)
 * - Google Calendar subscribe URLs (https://calendar.google.com/calendar/u/0?cid=...)
 */
export function normalizeCalendarFeedUrl(rawUrl: string): string {
  let url = rawUrl.trim();
  if (/^webcals?:\/\//i.test(url)) {
    url = url.replace(/^webcals?:\/\//i, 'https://');
  }
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('calendar.google.com') && !parsed.pathname.includes('/ical/')) {
      const src = parsed.searchParams.get('src');
      if (src) {
        return `https://calendar.google.com/calendar/ical/${encodeURIComponent(src)}/public/basic.ics`;
      }
      const cid = parsed.searchParams.get('cid');
      if (cid) {
        try {
          const decoded = atob(cid);
          if (decoded.includes('@')) {
            return `https://calendar.google.com/calendar/ical/${encodeURIComponent(decoded)}/public/basic.ics`;
          }
        } catch {
          // ignore invalid base64
        }
      }
    }
  } catch {
    // let server validate malformed URLs
  }
  return url;
}

export async function syncIcsFeed(feed: SavedIcsFeed): Promise<{ imported: number; total: number }> {
  const normalizedUrl = normalizeCalendarFeedUrl(feed.url);
  const res = await fetch('/api/calendar/ics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: normalizedUrl }),
  });
  const data = await res.json();
  if (!res.ok || !data.success || !data.ics) {
    if (normalizedUrl !== feed.url.trim() && res.status === 404) {
      throw new Error(
        'That Google Calendar is set to Private. Either turn on "Make available to public" in Google Calendar settings, or paste the "Secret address in iCal format" (/basic.ics).'
      );
    }
    throw new Error(data.error || 'Failed to fetch ICS calendar feed');
  }

  const parsed = parseIcsEvents(data.ics, feed.id);
  // Keep events from 30 days ago through 365 days ahead so storage stays lean
  const minDate = Date.now() - 30 * 86400000;
  const maxDate = Date.now() + 365 * 86400000;
  const windowed = parsed.filter((e) => {
    const t = new Date(e.start).getTime();
    return t >= minDate && t <= maxDate;
  });

  const store = useCalendarStore.getState();
  // Remove old events from this feed before re-inserting fresh snapshot
  const oldIds = store.events.filter((e) => e.sourceId === feed.id).map((e) => e.id);
  if (oldIds.length > 0) {
    store.deleteMultipleEvents(oldIds);
  }
  for (const evt of windowed) {
    store.addEvent(evt);
  }
  store.deduplicateEvents();

  return { imported: windowed.length, total: parsed.length };
}

function formatIcsUtc(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  );
}

export function exportCalendarToIcs(events: CalendarEvent[]): void {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SutraFlow//Sovereign Calendar//EN',
    'CALSCALE:GREGORIAN',
  ];
  for (const evt of events) {
    const start = new Date(evt.start || evt.startDate || Date.now());
    const end = new Date(evt.end || evt.endDate || start.getTime() + 3600000);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${evt.id}@sutraflow.local`);
    lines.push(`DTSTAMP:${formatIcsUtc(new Date())}`);
    lines.push(`DTSTART:${formatIcsUtc(start)}`);
    lines.push(`DTEND:${formatIcsUtc(end)}`);
    lines.push(`SUMMARY:${(evt.title || 'Untitled').replace(/[\r\n]+/g, ' ')}`);
    if (evt.description) lines.push(`DESCRIPTION:${evt.description.replace(/\n/g, '\\n')}`);
    if (evt.location) lines.push(`LOCATION:${evt.location.replace(/[\r\n]+/g, ' ')}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sutraflow-calendar-${new Date().toISOString().slice(0, 10)}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
