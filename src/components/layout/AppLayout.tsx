import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { RightToolbar } from './RightToolbar';
import { SutraSidePanel } from './SutraSidePanel';
import { useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { SettingsModal } from '../settings/SettingsModal';
import { ProactivePopupHost } from '../notifications/ProactivePopupHost';
import { useUIStore } from '../../store/uiStore';
import { MobileVoiceBottomNav } from './MobileVoiceBottomNav';
import { MobileCompanionApp } from '../mobile/MobileCompanionApp';

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' && window.innerWidth < 768);
  const [forceDesktopMobile, setForceDesktopMobile] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { settingsModalOpen, setSettingsModalOpen } = useUIStore();

  // Persist active route across refreshes and Electron restarts
  useEffect(() => {
    try {
      const current = `${location.pathname}${location.search || ''}`;
      const pendingRestore = sessionStorage.getItem('sutraflow_restore_route');
      if (pendingRestore) {
        sessionStorage.removeItem('sutraflow_restore_route');
        if (pendingRestore !== current && pendingRestore.startsWith('/')) {
          navigate(pendingRestore, { replace: true });
          return;
        }
      }

      // On first Electron boot landing at default /workbench, restore last active page
      if (!sessionStorage.getItem('sutraflow_session_booted')) {
        sessionStorage.setItem('sutraflow_session_booted', '1');
        const savedRoute = localStorage.getItem('sutraflow_last_route');
        if (savedRoute && savedRoute !== current && current === '/workbench' && savedRoute.startsWith('/')) {
          navigate(savedRoute, { replace: true });
          return;
        }
      }

      if (location.pathname && location.pathname !== '/' && !location.pathname.startsWith('/auth')) {
        localStorage.setItem('sutraflow_last_route', current);
      }
    } catch {}
  }, [location.pathname, location.search, navigate]);

  useEffect(() => {
    const saveBeforeReload = () => {
      try {
        const current = `${window.location.pathname}${window.location.search || ''}`;
        if (current && current !== '/' && !current.startsWith('/auth')) {
          sessionStorage.setItem('sutraflow_restore_route', current);
          localStorage.setItem('sutraflow_last_route', current);
        }
      } catch {}
    };
    window.addEventListener('beforeunload', saveBeforeReload);
    return () => window.removeEventListener('beforeunload', saveBeforeReload);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);

      // Auto-collapse sidebar on mobile
      if (window.innerWidth < 768) {
        setIsSidebarCollapsed(true);
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize(); // Initialize on mount

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Handle autonomous navigation events from AI capabilities
  useEffect(() => {
    const handleAutonomousNavigation = (event: CustomEvent) => {
      const { detail } = event;
      console.log('🚀 [AppLayout] Autonomous navigation triggered:', detail);

      if (detail.route) {
        try {
          navigate(detail.route);
          console.log(`✅ [AppLayout] Navigated to: ${detail.route}`);

          // Optional: Show a toast notification about the navigation
          if (typeof window !== 'undefined' && detail.reason) {
            // We could dispatch a notification event here if needed
            console.log(`📡 [AppLayout] Navigation reason: ${detail.reason}`);
          }
        } catch (error) {
          console.error('❌ [AppLayout] Navigation failed:', error);
        }
      }
    };

    // Add event listener for autonomous navigation
    if (typeof window !== 'undefined') {
      window.addEventListener('autonomousNavigation', handleAutonomousNavigation as EventListener);
      // console.log('🎯 [AppLayout] Autonomous navigation listener registered'); // Reduced logging
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('autonomousNavigation', handleAutonomousNavigation as EventListener);
        // console.log('🎯 [AppLayout] Autonomous navigation listener removed'); // Reduced logging
      }
    };
  }, [navigate]);

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  if (isMobile && !forceDesktopMobile) {
    return (
      <>
        <MobileCompanionApp onSwitchToDesktop={() => setForceDesktopMobile(true)} />
        <ProactivePopupHost />
      </>
    );
  }

  return (
    <div className="fixed inset-0 flex overflow-hidden app-skin-canvas">
      {/* Mobile Sidebar Backdrop Drawer Overlay */}
      {isMobile && !isSidebarCollapsed && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs md:hidden"
          onClick={() => setIsSidebarCollapsed(true)}
        />
      )}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggle={handleToggleSidebar}
      />
      <div className="flex flex-col flex-1 w-full max-w-full min-h-0 overflow-hidden transition-all duration-300 ease-in-out pb-16 md:pb-0">
        <Header
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={handleToggleSidebar}
        />
        <div className="flex-1 w-full flex overflow-hidden min-h-0">
          <main className={cn(
            "flex-1 w-full min-h-0 app-main-viewport overflow-hidden",
            (location.pathname.startsWith('/hq') || location.pathname.startsWith('/ai-assistant') || location.pathname.startsWith('/workbench') || location.pathname.startsWith('/knowledge') || location.pathname.startsWith('/drive') || location.pathname.startsWith('/email')) ? "p-0 flex flex-col min-h-0" : "p-3 sm:p-4 md:p-6 overflow-auto"
          )}>
            {children}
          </main>
          <SutraSidePanel />
        </div>
      </div>

      {/* Global Right Toolbar - Desktop only, and auto-tucked inside Agent HQ so HQ isn't squeezed between 3 rails */}
      {!location.pathname.startsWith('/hq') && (
        <RightToolbar className="hidden md:flex border-l border-slate-200/70 dark:border-white/[0.06]" />
      )}

      {/* Voice-First Compact Mobile Bottom Nav */}
      <MobileVoiceBottomNav />

      {/* Unified Settings Modal */}
      <SettingsModal 
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
      />

      {/* Proactive Alert & Reminder Popups (Snooze / Mute / Prep) */}
      <ProactivePopupHost />
    </div>
  );
} 