/**
 * useTokenRefresh Hook
 * 
 * Handles automatic token refresh on page load/reload for all authentication systems:
 * - Supabase session tokens
 * - Google OAuth tokens (Gmail/Calendar)
 * - Provider tokens from third-party services
 */

import { useEffect, useCallback, useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { googleTokenManager } from '../services/GoogleTokenManager';
import { supabase } from '../lib/supabase';
import { errorRecoverySystem } from '../services/ErrorRecoverySystem';

interface TokenRefreshState {
  isRefreshing: boolean;
  lastRefresh: Date | null;
  refreshCount: number;
  errors: string[];
  supabaseTokenStatus: 'valid' | 'refreshed' | 'error' | 'unknown';
  googleTokenStatus: 'valid' | 'refreshed' | 'error' | 'unknown';
}

export function useTokenRefresh() {
  const { user, session } = useAuth();
  const lastValidationRef = useRef<number>(0);
  const isGoogleOAuthUser = Boolean(
    user?.app_metadata?.provider === 'google' ||
    (Array.isArray(user?.app_metadata?.providers) && user.app_metadata.providers.includes('google'))
  );
  const [state, setState] = useState<TokenRefreshState>({
    isRefreshing: false,
    lastRefresh: null,
    refreshCount: 0,
    errors: [],
    supabaseTokenStatus: 'unknown',
    googleTokenStatus: 'unknown'
  });

  // Refresh Supabase session token
  const refreshSupabaseToken = useCallback(async (): Promise<boolean> => {
    try {
      console.log('🔄 [TokenRefresh] Refreshing Supabase session token');
      
      const { data, error } = await supabase.auth.refreshSession();
      
      if (error) {
        console.error('❌ [TokenRefresh] Supabase token refresh failed:', error);
        setState(prev => ({ 
          ...prev, 
          supabaseTokenStatus: 'error',
          errors: [...prev.errors, `Supabase: ${error.message}`]
        }));
        return false;
      }
      
      if (data.session) {
        console.log('✅ [TokenRefresh] Supabase token refreshed successfully');
        setState(prev => ({ ...prev, supabaseTokenStatus: 'refreshed' }));
        return true;
      } else {
        console.warn('⚠️ [TokenRefresh] Supabase refresh returned no session');
        setState(prev => ({ ...prev, supabaseTokenStatus: 'error' }));
        return false;
      }
    } catch (error) {
      console.error('❌ [TokenRefresh] Supabase refresh error:', error);
      setState(prev => ({ 
        ...prev, 
        supabaseTokenStatus: 'error',
        errors: [...prev.errors, `Supabase: ${error instanceof Error ? error.message : 'Unknown error'}`]
      }));
      return false;
    }
  }, []);

  // Refresh Google OAuth token
  const refreshGoogleToken = useCallback(async (): Promise<boolean> => {
    try {
      console.log('🔄 [TokenRefresh] Refreshing Google OAuth token');
      
      const token = await googleTokenManager.refreshToken();
      
      if (token) {
        console.log('✅ [TokenRefresh] Google token refreshed successfully');
        setState(prev => ({ ...prev, googleTokenStatus: 'refreshed' }));
        return true;
      } else {
        console.warn('⚠️ [TokenRefresh] Google token refresh returned null');
        setState(prev => ({ 
          ...prev, 
          googleTokenStatus: 'error',
          errors: [...prev.errors, 'Google: Token refresh returned null']
        }));
        return false;
      }
    } catch (error) {
      console.error('❌ [TokenRefresh] Google token refresh error:', error);
      setState(prev => ({ 
        ...prev, 
        googleTokenStatus: 'error',
        errors: [...prev.errors, `Google: ${error instanceof Error ? error.message : 'Unknown error'}`]
      }));
      return false;
    }
  }, []);

  // Validate existing tokens without refreshing
  const validateTokens = useCallback(async (): Promise<{
    supabaseValid: boolean;
    googleValid: boolean;
    hasGoogleToken: boolean;
  }> => {
    lastValidationRef.current = Date.now();
    let supabaseValid = false;
    let googleValid = false;
    let hasGoogleToken = false;
    
    // Check Supabase session
    try {
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      if (currentSession && currentSession.expires_at && currentSession.expires_at > Date.now() / 1000) {
        supabaseValid = true;
        setState(prev => ({ ...prev, supabaseTokenStatus: 'valid' }));
      } else {
        setState(prev => ({ ...prev, supabaseTokenStatus: 'error' }));
        console.warn('⚠️ [TokenRefresh] Supabase token expired or missing');
      }
    } catch (error) {
      setState(prev => ({ ...prev, supabaseTokenStatus: 'error' }));
      console.error('❌ [TokenRefresh] Error checking Supabase token:', error);
    }

    // Check Google token only if a Google OAuth token is present
    try {
      const tokenInfo = googleTokenManager.getTokenInfo();
      hasGoogleToken = Boolean(tokenInfo.hasToken);
      if (!tokenInfo.hasToken) {
        setState(prev => ({ ...prev, googleTokenStatus: 'unknown' }));
      } else if (tokenInfo.isValid) {
        googleValid = true;
        setState(prev => ({ ...prev, googleTokenStatus: 'valid' }));
      } else {
        setState(prev => ({ ...prev, googleTokenStatus: 'error' }));
        console.warn('⚠️ [TokenRefresh] Google OAuth token expired — re-auth required for Google API');
      }
    } catch (error) {
      setState(prev => ({ ...prev, googleTokenStatus: 'error' }));
      console.error('❌ [TokenRefresh] Error checking Google token:', error);
    }

    return { supabaseValid, googleValid, hasGoogleToken };
  }, []);

  // Main refresh function that handles all tokens
  const refreshAllTokens = useCallback(async (): Promise<void> => {
    if (state.isRefreshing) {
      console.log('🔄 [TokenRefresh] Already refreshing, skipping...');
      return;
    }

    setState(prev => ({ 
      ...prev, 
      isRefreshing: true, 
      errors: [],
      supabaseTokenStatus: 'unknown',
      googleTokenStatus: 'unknown'
    }));

    console.log('🚀 [TokenRefresh] Starting comprehensive token refresh');

    try {
      // First validate existing tokens (use fresh return values, not stale React state)
      const { supabaseValid, googleValid, hasGoogleToken } = await validateTokens();

      let supabaseOk = true;
      let attempted = 0;
      let succeeded = 0;

      if (!supabaseValid) {
        attempted += 1;
        supabaseOk = await refreshSupabaseToken();
        if (supabaseOk) succeeded += 1;
      }

      // Only attempt Google OAuth refresh when we actually hold a Google provider token
      if (isGoogleOAuthUser && hasGoogleToken && !googleValid) {
        attempted += 1;
        const googleOk = await refreshGoogleToken();
        if (googleOk) succeeded += 1;
      }

      setState(prev => ({ 
        ...prev, 
        refreshCount: prev.refreshCount + 1,
        lastRefresh: new Date()
      }));

      console.log(`✅ [TokenRefresh] Completed: ${succeeded}/${attempted} tokens refreshed successfully`);

      // Only report to ErrorRecoverySystem when Supabase auth itself failed to refresh.
      // Missing Google provider_token is expected in email-only / IMAP mode or after Supabase refresh.
      if (!supabaseOk) {
        errorRecoverySystem.captureAuthError(
          'Session refresh failed',
          {
            successCount: succeeded,
            totalCount: attempted
          }
        );
      }

    } catch (error) {
      console.error('❌ [TokenRefresh] Critical error during token refresh:', error);
      setState(prev => ({ 
        ...prev, 
        errors: [...prev.errors, `Critical: ${error instanceof Error ? error.message : 'Unknown error'}`]
      }));
      
      errorRecoverySystem.captureAuthError(
        'Token refresh system failed',
        { error: error instanceof Error ? error.message : String(error) }
      );
    } finally {
      setState(prev => ({ ...prev, isRefreshing: false }));
    }
  }, [state.isRefreshing, isGoogleOAuthUser, validateTokens, refreshSupabaseToken, refreshGoogleToken]);

  // Manual refresh trigger
  const manualRefresh = useCallback(async (): Promise<void> => {
    console.log('🔧 [TokenRefresh] Manual refresh triggered');
    await refreshAllTokens();
  }, [refreshAllTokens]);

  // Auto-refresh on page load/reload
  useEffect(() => {
    const isSovereign = user?.id?.startsWith('sovereign-') || user?.app_metadata?.provider === 'mock';
    if (isSovereign) {
      console.log('🛡️ [TokenRefresh] Sovereign local operator session active — skipping cloud token refresh');
      return;
    }

    // Only refresh if we have a real cloud user (logged in)
    if (user && session) {
      console.log('📱 [TokenRefresh] Page loaded with authenticated user, initiating token refresh');
      
      const timer = setTimeout(() => {
        refreshAllTokens();
      }, 1000);

      return () => clearTimeout(timer);
    } else {
      console.log('📱 [TokenRefresh] No authenticated user, skipping token refresh');
    }
  }, []); // Only run once on mount

  // Periodic refresh (every 30 minutes)
  useEffect(() => {
    const isSovereign = user?.id?.startsWith('sovereign-') || user?.app_metadata?.provider === 'mock';
    if (!user || isSovereign) return;
    
    const interval = setInterval(() => {
      console.log('⏰ [TokenRefresh] Periodic refresh triggered');
      refreshAllTokens();
    }, 30 * 60 * 1000); // 30 minutes

    return () => clearInterval(interval);
  }, [user, refreshAllTokens]);

  // Refresh when returning to app (visibility change) - 5-minute cooldown via persistent ref
  useEffect(() => {
    const isSovereign = user?.id?.startsWith('sovereign-') || user?.app_metadata?.provider === 'mock';
    if (!user || isSovereign) return;

    let timeoutId: NodeJS.Timeout;
    const VISIBILITY_COOLDOWN_MS = 5 * 60 * 1000;

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        const now = Date.now();
        if (now - lastValidationRef.current < VISIBILITY_COOLDOWN_MS) {
          return;
        }
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          lastValidationRef.current = Date.now();
          void validateTokens();
        }, 300);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user?.id, validateTokens]);

  return {
    ...state,
    refreshAllTokens: manualRefresh,
    validateTokens
  };
}
