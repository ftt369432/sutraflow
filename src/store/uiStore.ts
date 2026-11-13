import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type SidePanelTabType = 'overview' | 'dashboard' | 'browser' | 'files' | 'tasks' | 'tools' | 'missions';

interface UIState {
  developerMode: boolean;
  setDeveloperMode: (enabled: boolean) => void;
  toggleDeveloperMode: () => void;
  settingsModalOpen: boolean;
  setSettingsModalOpen: (open: boolean) => void;
  toggleSettingsModal: () => void;
  
  // 🖥️ Antigravity-Style Auxiliary Side Panel (HQ & Workbench Split View)
  sidePanelOpen: boolean;
  sidePanelTab: SidePanelTabType;
  toggleSidePanel: () => void;
  setSidePanelOpen: (open: boolean) => void;
  setSidePanelTab: (tab: SidePanelTabType) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      developerMode: false,
      setDeveloperMode: (enabled) => set({ developerMode: enabled }),
      toggleDeveloperMode: () => set((state) => ({ developerMode: !state.developerMode })),
      settingsModalOpen: false,
      setSettingsModalOpen: (open) => set({ settingsModalOpen: open }),
      toggleSettingsModal: () => set((state) => ({ settingsModalOpen: !state.settingsModalOpen })),

      sidePanelOpen: false,
      sidePanelTab: 'dashboard',
      toggleSidePanel: () => set((state) => ({ sidePanelOpen: !state.sidePanelOpen })),
      setSidePanelOpen: (open) => set({ sidePanelOpen: open }),
      setSidePanelTab: (tab) => set({ sidePanelTab: tab, sidePanelOpen: true }),
    }),
    {
      name: 'ui-storage',
      partialize: (state) => ({
        developerMode: state.developerMode,
        sidePanelOpen: state.sidePanelOpen,
        sidePanelTab: state.sidePanelTab
      }),
    }
  )
);
