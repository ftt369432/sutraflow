import { createJSONStorage, StateStorage } from 'zustand/middleware';

const ACTIVE_ACCOUNT_EMAIL_KEY = 'sutraflow_active_account_email';

/**
 * Resolves the currently active user namespace (strictly isolated per email account).
 * Ensures switching between accounts (e.g., pinnacleconsulting432@gmail.com vs apexcg25@gmail.com)
 * never shares chats, tasks, calendar events, or missions.
 */
export function getActiveUserScope(): string {
  if (typeof window === 'undefined') return 'anonymous';
  try {
    const email = (localStorage.getItem(ACTIVE_ACCOUNT_EMAIL_KEY) || '').trim().toLowerCase();
    if (email && email !== 'operator@sutraflow.local') {
      return email;
    }
  } catch {}
  return 'anonymous';
}

function scopedKey(name: string): string {
  return `${name}::${getActiveUserScope()}`;
}

const rawUserScopedStorage: StateStorage = {
  getItem: (name: string): string | null => {
    if (typeof window === 'undefined') return null;
    try {
      return localStorage.getItem(scopedKey(name));
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(scopedKey(name), value);
    } catch {}
  },
  removeItem: (name: string): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(scopedKey(name));
    } catch {}
  },
};

export const userScopedJsonStorage = createJSONStorage(() => rawUserScopedStorage);
