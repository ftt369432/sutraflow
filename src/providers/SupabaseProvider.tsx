import React, { createContext, useContext, useEffect, useState } from 'react';
import { SupabaseClient, User, Session } from '@supabase/supabase-js';
import { registerSupabaseUserSetter } from '../services/auth/authService';
import { useUserStore } from '../stores/userStore';
import { useAttachedDriveStore } from '../store/attachedDriveStore';
import { useCalendarStore } from '../store/calendarStore';
import { useTaskStore } from '../store/taskStore';
import { useKnowledgeBaseStore } from '../store/knowledgeBaseStore';
import { useHQStore } from '../store/hqStore';
import { useChatStore } from '../store/chatStore';
import { errorRecoverySystem } from '../services/ErrorRecoverySystem';
import { supabase } from '../lib/supabase';
import { isElectronApp } from '../lib/runtimeMode';

const ACTIVE_ACCOUNT_EMAIL_KEY = 'sutraflow_active_account_email';
const ISOLATED_ACCOUNT_V2_KEY = 'sutraflow_isolated_account_v4';
const USER_SCOPED_STORAGE_KEYS = [
  'sutraflow-attached-drives',
  'sutraflow_active_memory_vault_v1',
  'sutraflow_active_brain_roots_v1',
  'genieflow_linked_drives',
  'sutraflow_linked_drives',
  'genieflow_custom_workflows',
  'sutraflow_custom_workflows',
  'sutraflow_workbench_sessions_v1',
  'genieflow_workbench_sessions_v1',
  'calendar-storage',
  'task-storage',
  'genieflow_tasks',
  'genieflow_executive_activity_log',
  'knowledge-base-store',
  'sutraflow-hq-storage',
  'chat-store',
  'legal-storage',
  'genieflow_projects',
  'notebook-storage',
  'sutraflow-nexus-store',
  'genieflow_demo_workspace_initialized',
  'sutra_demo_mode_active',
  'genieflow_demo_mode_active',
  'sutraflow_demo_mode'
];

function ensureAccountIsolation(email?: string | null): void {
  if (!email || typeof localStorage === 'undefined') return;
  const normalized = email.trim().toLowerCase();
  try {
    const previousEmail = localStorage.getItem(ACTIVE_ACCOUNT_EMAIL_KEY)?.trim().toLowerCase();
    const previousIsolatedV2 = localStorage.getItem(ISOLATED_ACCOUNT_V2_KEY)?.trim().toLowerCase();
    const isNonOperator = normalized !== 'operator@sutraflow.local';

    const isSwitchingRealAccounts =
      Boolean(previousEmail) &&
      previousEmail !== 'operator@sutraflow.local' &&
      previousEmail !== normalized;
    const shouldPurgeBleed =
      isSwitchingRealAccounts ||
      (!isElectronApp && isNonOperator && previousIsolatedV2 !== normalized);

    // Always stamp the active account key FIRST so user-scoped stores read/write the new user's namespace
    localStorage.setItem(ACTIVE_ACCOUNT_EMAIL_KEY, normalized);
    localStorage.setItem(ISOLATED_ACCOUNT_V2_KEY, normalized);

    if (shouldPurgeBleed) {
      // Remove any legacy un-scoped keys so old single-tenant data never leaks across users
      for (const k of USER_SCOPED_STORAGE_KEYS) {
        localStorage.removeItem(k);
      }

      // Reset in-memory RAM across all user-data stores, then rehydrate from this user's isolated namespace
      useAttachedDriveStore.getState().resetForAccountSwitch?.();
      if (isElectronApp) {
        void useAttachedDriveStore.getState().autoMountSovereignDrives?.();
      }
      try {
        useCalendarStore.setState({ events: [] });
        useCalendarStore.persist?.rehydrate?.();
      } catch {}
      try {
        useTaskStore.setState({ tasks: [] });
        useTaskStore.persist?.rehydrate?.();
      } catch {}
      try {
        useHQStore.setState({ missions: [], activeMissionId: null });
        useHQStore.persist?.rehydrate?.();
      } catch {}
      try {
        useChatStore.setState({ threads: [], pinnedThreads: [] });
        useChatStore.persist?.rehydrate?.();
      } catch {}
      try {
        useKnowledgeBaseStore.setState({ documents: [], folders: [] });
      } catch {}
      window.dispatchEvent(new CustomEvent('sutraflow:memory-vault-updated', { detail: null }));
      window.dispatchEvent(new CustomEvent('sutraflow:account-changed', { detail: { email: normalized } }));
    }
  } catch {
    // ignore storage errors
  }
}

// Supabase context type definition
interface SupabaseContextType {
  supabase: SupabaseClient;
  user: User | null;
  session: Session | null;
  loading: boolean;
  setMockUser: (userData: { id: string; email: string; fullName?: string }) => void; // Reverted to synchronous
  clearSession: () => void;
}

// Create the context
const SupabaseContext = createContext<SupabaseContextType | undefined>(undefined);

// Provider component
export const SupabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  // Function to set mock user for development - ENHANCED
  const setMockUser = (userData: { id: string; email: string; fullName?: string }): void => {
    console.log('SupabaseProvider: setMockUser called with:', userData);
    const mockUserObject: User = {
      id: userData.id,
      aud: 'authenticated',
      role: 'authenticated',
      email: userData.email,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      app_metadata: {
        provider: 'mock',
        providers: ['mock'],
      },
      user_metadata: {
        full_name: userData.fullName || 'Test User',
      },
      email_confirmed_at: new Date().toISOString(),
      last_sign_in_at: new Date().toISOString(),
    };

    const mockSessionObject: Session = {
      access_token: `mock-access-token-${Date.now()}`, // Add timestamp to make unique
      refresh_token: `mock-refresh-token-${Date.now()}`,
      user: mockUserObject,
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      token_type: 'bearer',
    };

    // Store the mock session data in localStorage to persist across page reloads
    ensureAccountIsolation(userData.email);
    try {
      localStorage.removeItem('sutraflow_explicit_signout');
      localStorage.setItem('supabase.auth.token', JSON.stringify({
        currentSession: mockSessionObject,
        expiresAt: mockSessionObject.expires_at
      }));
    } catch (e) {
      console.error('Failed to store mock session in localStorage:', e);
    }

    // Update the state
    setUser(mockUserObject);
    setSession(mockSessionObject);
    setLoading(false);

    // Force a React state update cycle for any components that might be waiting
    setTimeout(() => {
      console.log('SupabaseProvider: User and session state updated with mock data');
    }, 0);
  };

  // Function to clear session data
  const clearSession = () => {
    console.log('Clearing Supabase session');
    setUser(null);
    setSession(null);

    // Clear local storage
    try {
      localStorage.removeItem('supabase.auth.token');
      // Clear any Supabase project-specific tokens dynamically
      Object.keys(localStorage).forEach(key => {
        if (key.includes('-auth-token')) {
          localStorage.removeItem(key);
        }
      });
      sessionStorage.removeItem('supabase.auth.token');
    } catch (e) {
      console.error('Error clearing local storage:', e);
    }
  };

  useEffect(() => {
    // Register the mock user setter
    registerSupabaseUserSetter(setMockUser);

    // Force check for existing session on mount 
    const initializeSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        console.log('🚀 Live SupabaseProvider: Initial session check:', session, 'Error:', error);

        if (session && session.user) {
          ensureAccountIsolation(session.user.email);
          setSession(session);
          setUser(session.user);
          try {
            useUserStore.getState().setUser(session.user);
          } catch (_e) {}

          // Initialize Google API client for live services
          console.log('🚀 Live session initialized:', {
            userEmail: session.user?.email,
            hasAccessToken: !!session.access_token
          });
        } else if (isElectronApp) {
          // Direct localStorage fallback for sovereign offline sessions (Electron desktop ONLY)
          let restored = false;
          try {
            const raw = localStorage.getItem('supabase.auth.token');
            if (raw) {
              const parsed = JSON.parse(raw);
              const fallbackSession = parsed.currentSession || parsed;
              if (fallbackSession?.user) {
                ensureAccountIsolation(fallbackSession.user.email);
                setSession(fallbackSession);
                setUser(fallbackSession.user);
                useUserStore.getState().setUser(fallbackSession.user);
                console.log('🛡️ Sovereign session restored from persistent storage:', fallbackSession.user.email);
                restored = true;
              }
            }
          } catch (_fallbackErr) {}

          const isExplicitSignOut = localStorage.getItem('sutraflow_explicit_signout') === 'true';
          if (!restored && !isExplicitSignOut) {
            console.log('🛡️ Auto-provisioning Sovereign Operator session for Electron desktop');
            setMockUser({
              id: 'sovereign-operator-001',
              email: 'operator@sutraflow.local',
              fullName: 'Sovereign Operator',
            });
          }
        } else {
          // Public Web App: NEVER auto-login or restore mock/operator sessions without real Supabase auth.
          try {
            const raw = localStorage.getItem('supabase.auth.token');
            if (raw) {
              const parsed = JSON.parse(raw);
              const s = parsed?.currentSession || parsed;
              const email = (s?.user?.email || '').trim().toLowerCase();
              const isMockOrOperator =
                email === 'operator@sutraflow.local' ||
                String(s?.access_token || '').startsWith('mock-access-token-') ||
                s?.user?.app_metadata?.provider === 'mock';
              if (isMockOrOperator) {
                localStorage.removeItem('supabase.auth.token');
              }
            }
            const activeEmail = (localStorage.getItem(ACTIVE_ACCOUNT_EMAIL_KEY) || '').trim().toLowerCase();
            if (activeEmail === 'operator@sutraflow.local') {
              localStorage.removeItem(ACTIVE_ACCOUNT_EMAIL_KEY);
              localStorage.removeItem(ISOLATED_ACCOUNT_V2_KEY);
            }
            localStorage.removeItem('genieflow_user');
          } catch {}
          setSession(null);
          setUser(null);
        }
        setLoading(false);
      } catch (error) {
        console.error('SupabaseProvider: Error getting initial session:', error);
        const isExplicitSignOut = typeof localStorage !== 'undefined' && localStorage.getItem('sutraflow_explicit_signout') === 'true';
        if (isElectronApp && !isExplicitSignOut) {
          setMockUser({
            id: 'sovereign-operator-001',
            email: 'operator@sutraflow.local',
            fullName: 'Sovereign Operator',
          });
        } else {
          setSession(null);
          setUser(null);
        }
        setLoading(false);
      }
    };

    // Initialize session immediately
    initializeSession();

    // Get initial session
    let lastAuthEventTime = 0;
    let lastSessionSignature = '';
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      const now = Date.now();
      const sessionSig = session ? `${session.user?.id}:${session.access_token}` : 'signed_out';

      // Skip redundant SIGNED_IN focus events when the user and access_token have not changed
      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && sessionSig === lastSessionSignature) {
        return;
      }
      if (now - lastAuthEventTime < 1000 && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
        return;
      }
      lastAuthEventTime = now;
      lastSessionSignature = sessionSig;

      console.log('SupabaseProvider: Auth state change (from SupabaseProvider):', event, 'Session provider_token available:', !!session?.provider_token);

      if (event === 'SIGNED_OUT') {
        clearSession();
      } else if (event === 'USER_UPDATED' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') {
        ensureAccountIsolation(session?.user?.email);
        if (event === 'SIGNED_IN' && session?.user) {
          try {
            localStorage.removeItem('sutraflow_explicit_signout');
          } catch {}
        }
        // Check if the session and user are different before setting state to avoid infinite loops
        setSession(prevSession => {
          if (JSON.stringify(prevSession) !== JSON.stringify(session)) {
            return session;
          }
          return prevSession;
        });
        setUser(prevUser => {
          if (JSON.stringify(prevUser) !== JSON.stringify(session?.user ?? null)) {
            return session?.user ?? null;
          }
          return prevUser;
        });

        // Initialize Google API client for live services
        console.log('🚀 Live Auth: Session updated', {
          event,
          userEmail: session?.user?.email,
          hasAccessToken: !!session?.access_token
        });
      } else {
        console.log('SupabaseProvider: Unhandled auth event in onAuthStateChange:', event);
      }

      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return (
    <SupabaseContext.Provider value={{ supabase, user, session, loading, setMockUser, clearSession }}>
      {children}
    </SupabaseContext.Provider>
  );
};

// Hook to use Supabase context
export const useSupabase = (): SupabaseContextType => {
  const context = useContext(SupabaseContext);
  if (!context) {
    throw new Error('useSupabase must be used within a SupabaseProvider');
  }
  return context;
};