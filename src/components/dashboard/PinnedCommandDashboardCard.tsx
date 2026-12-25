import React, { useState, useEffect } from 'react';
import { LayoutDashboard, ExternalLink, Pin, PinOff, Sparkles, X } from 'lucide-react';
import {
  getPinnedCommandDashboard,
  savePinnedCommandDashboard,
  type PinnedCommandDashboardRecord,
} from '../../services/dashboard/commandDashboardBuilder';

export const PinnedCommandDashboardCard: React.FC = () => {
  const [pinned, setPinned] = useState<PinnedCommandDashboardRecord | null>(() =>
    getPinnedCommandDashboard()
  );
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const onChange = () => setPinned(getPinnedCommandDashboard());
    window.addEventListener('sutraflow:pinned-dashboard-changed', onChange);
    return () => window.removeEventListener('sutraflow:pinned-dashboard-changed', onChange);
  }, []);

  // Auto-open once per browser session when "Auto-Open on Launch" constant is enabled
  useEffect(() => {
    if (!pinned?.autoOpenOnLaunch || !pinned?.html) return;
    try {
      const sessionKey = `sutraflow_auto_opened_dash_${pinned.id}`;
      if (!sessionStorage.getItem(sessionKey)) {
        sessionStorage.setItem(sessionKey, '1');
        setModalOpen(true);
      }
    } catch {}
  }, [pinned?.id, pinned?.autoOpenOnLaunch]);

  if (!pinned) return null;

  const handleToggleAutoOpen = () => {
    savePinnedCommandDashboard({ ...pinned, autoOpenOnLaunch: !pinned.autoOpenOnLaunch });
  };

  const handlePopOutBrowser = () => {
    const blob = new Blob([pinned.html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <div className="mb-4 rounded-2xl bg-gradient-to-r from-[#0c3b82] to-[#1d4ed8] text-white p-3.5 px-4 shadow-md flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <LayoutDashboard className="w-4 h-4 text-cyan-200" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold truncate">{pinned.title}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/15 border border-white/20 flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                Pinned Constant
              </span>
            </div>
            <p className="text-[11px] text-blue-100/85 truncate">{pinned.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-white text-blue-900 text-xs font-bold hover:bg-blue-50 transition cursor-pointer"
          >
            Open Live Dashboard
          </button>
          <button
            type="button"
            onClick={handlePopOutBrowser}
            className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            title="Pop out in full browser tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Pop Out</span>
          </button>
          <button
            type="button"
            onClick={handleToggleAutoOpen}
            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            title="Toggle auto-open on launch"
          >
            {pinned.autoOpenOnLaunch ? <Pin className="w-3 h-3 text-amber-300" /> : <PinOff className="w-3 h-3" />}
            <span>{pinned.autoOpenOnLaunch ? 'Auto-Open: ON' : 'Auto-Open: OFF'}</span>
          </button>
          <button
            type="button"
            onClick={() => savePinnedCommandDashboard(null)}
            className="p-1.5 rounded-lg hover:bg-white/15 text-blue-200 hover:text-white cursor-pointer"
            title="Unpin startup dashboard"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-6xl h-[88vh] rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
            <div className="px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold truncate">
                <LayoutDashboard className="w-4 h-4 text-cyan-400" />
                <span>{pinned.title}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePopOutBrowser}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Pop Out Tab</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1 rounded-lg hover:bg-white/15"
                  aria-label="Close dashboard"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              title={pinned.title}
              srcDoc={pinned.html}
              className="flex-1 w-full border-0 bg-white"
              sandbox="allow-scripts allow-same-origin allow-popups"
            />
          </div>
        </div>
      )}
    </>
  );
};
