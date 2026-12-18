/**
 * Strict runtime environment detection.
 *
 * Sovereign/local operator bypasses (auto-login, local drive auto-mount, local
 * operator mailbox access) are ONLY permitted inside the native Electron desktop
 * application — NEVER on the public web application (e.g., sutraflow.us).
 */
export const isElectronApp: boolean =
  typeof window !== 'undefined' &&
  (window.location.protocol === 'file:' ||
    Boolean((window as any).electronBridge?.isElectron) ||
    navigator.userAgent.toLowerCase().includes('electron'));

export function isSovereignOperatorSession(email?: string | null): boolean {
  if (!isElectronApp) return false;
  const normalized = (email || '').trim().toLowerCase();
  return !normalized || normalized === 'operator@sutraflow.local';
}
