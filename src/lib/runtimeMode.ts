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

export function isSovereignOperatorSession(_email?: string | null): boolean {
  // Local drive auto-mount and local .agents/skills discovery are enabled in the
  // native Electron desktop app, and strictly disabled on the public SaaS web app.
  return isElectronApp;
}
