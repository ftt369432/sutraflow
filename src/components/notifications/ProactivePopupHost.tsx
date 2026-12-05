import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Clock, BellOff, Sparkles, Zap, X } from 'lucide-react';
import {
  proactiveAlertEngine,
  ProactiveAlert,
  PROACTIVE_POPUP_EVENT,
} from '../../services/proactive/ProactiveAlertEngine';
import { toast } from 'sonner';

export const ProactivePopupHost: React.FC = () => {
  const navigate = useNavigate();
  const [activePopups, setActivePopups] = useState<ProactiveAlert[]>([]);

  useEffect(() => {
    proactiveAlertEngine.start();

    const onPopup = (e: Event) => {
      const alert = (e as CustomEvent<ProactiveAlert>).detail;
      if (!alert) return;
      setActivePopups(prev => [alert, ...prev.filter(p => p.id !== alert.id)].slice(0, 3));
    };

    window.addEventListener(PROACTIVE_POPUP_EVENT, onPopup);
    return () => {
      window.removeEventListener(PROACTIVE_POPUP_EVENT, onPopup);
    };
  }, []);

  if (activePopups.length === 0) return null;

  const closePopup = (id: string) => {
    setActivePopups(prev => prev.filter(p => p.id !== id));
  };

  const handleLaunch = (alert: ProactiveAlert, target: 'workbench' | 'hq') => {
    proactiveAlertEngine.markRead(alert.id);
    closePopup(alert.id);
    const prompt = alert.prepPrompt || `Prepare an action brief for "${alert.title}": ${alert.message}`;
    try {
      sessionStorage.setItem(
        target === 'workbench' ? 'sutraflow_pending_workbench_prompt' : 'sutraflow_pending_hq_prompt',
        prompt
      );
    } catch {}
    window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
    navigate(target === 'workbench' ? '/workbench' : '/hq');
  };

  return (
    <div className="fixed bottom-5 right-16 z-[9990] flex flex-col gap-2.5 w-96 max-w-[90vw] pointer-events-none">
      {activePopups.map(alert => (
        <div
          key={alert.id}
          className="pointer-events-auto rounded-2xl border border-indigo-500/30 bg-white/95 dark:bg-[#0b1120]/95 backdrop-blur-xl shadow-2xl p-4 space-y-2.5 animate-in slide-in-from-bottom-4 duration-200"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center shrink-0">
                <Bell className="w-3.5 h-3.5 text-indigo-500" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{alert.title}</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
                  {alert.message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                proactiveAlertEngine.dismissAlert(alert.id);
                closePopup(alert.id);
              }}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => handleLaunch(alert, 'workbench')}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              Prep Now
            </button>
            <button
              type="button"
              onClick={() => handleLaunch(alert, 'hq')}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-800 dark:text-slate-100 flex items-center gap-1"
            >
              <Zap className="w-3 h-3" />
              Agent HQ
            </button>
            <button
              type="button"
              onClick={() => {
                proactiveAlertEngine.snoozeAlert(alert.id, 15);
                closePopup(alert.id);
                toast.info('Snoozed for 15 minutes');
              }}
              className="px-2 py-1.5 rounded-lg text-[10px] font-semibold border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-1"
            >
              <Clock className="w-3 h-3" />
              15m
            </button>
            <button
              type="button"
              onClick={() => {
                proactiveAlertEngine.updateSettings({ popupsEnabled: false });
                setActivePopups([]);
                toast.info('Proactive popups turned OFF (re-enable anytime from the Bell icon)');
              }}
              className="ml-auto px-2 py-1.5 rounded-lg text-[10px] text-slate-400 hover:text-amber-500 flex items-center gap-1"
              title="Turn off popup alerts"
            >
              <BellOff className="w-3 h-3" />
              Mute
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
