import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  BellOff,
  Clock,
  Sparkles,
  Zap,
  X,
  CheckCheck,
  Trash2,
  Play,
} from 'lucide-react';
import {
  proactiveAlertEngine,
  ProactiveAlert,
  PROACTIVE_ALERTS_EVENT,
} from '../../services/proactive/ProactiveAlertEngine';
import { cn } from '../../lib/utils';
import { toast } from 'sonner';

export const ProactiveNotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [snapshot, setSnapshot] = useState(() => proactiveAlertEngine.getSnapshot());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => setSnapshot(proactiveAlertEngine.getSnapshot());
    window.addEventListener(PROACTIVE_ALERTS_EVENT, sync);
    const interval = window.setInterval(sync, 15000);
    return () => {
      window.removeEventListener(PROACTIVE_ALERTS_EVENT, sync);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const launchPrep = (alert: ProactiveAlert, target: 'workbench' | 'hq') => {
    proactiveAlertEngine.markRead(alert.id);
    const prompt =
      alert.prepPrompt ||
      `Prepare an action brief for "${alert.title}": ${alert.message}`;
    try {
      sessionStorage.setItem(
        target === 'workbench' ? 'sutraflow_pending_workbench_prompt' : 'sutraflow_pending_hq_prompt',
        prompt
      );
    } catch {}
    window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt } }));
    setOpen(false);
    navigate(target === 'workbench' ? '/workbench' : '/hq');
  };

  const { alerts, unreadCount, settings, globallySnoozed } = snapshot;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={cn(
          'relative p-2 rounded-lg transition-all duration-200',
          open
            ? 'bg-indigo-600/15 text-indigo-600 dark:text-indigo-400'
            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
        )}
        title={
          !settings.popupsEnabled
            ? 'Proactive Alerts (Popups OFF)'
            : globallySnoozed
              ? 'Proactive Alerts (Snoozed)'
              : 'Proactive Alerts & Reminders'
        }
      >
        {!settings.popupsEnabled || globallySnoozed ? (
          <BellOff size={18} className="text-amber-500" />
        ) : (
          <Bell size={18} className="text-slate-600 dark:text-slate-300" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-96 max-w-[92vw] rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0b1120] shadow-2xl z-50 overflow-hidden">
          {/* Header & Quick Controls */}
          <div className="p-3.5 border-b border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.02] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-indigo-500" />
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Proactive Alerts &amp; Reminders
                </span>
              </div>
              <div className="flex items-center gap-1">
                {alerts.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => proactiveAlertEngine.markAllRead()}
                      className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-500"
                      title="Mark all read"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => proactiveAlertEngine.clearAllAlerts()}
                      className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-500"
                      title="Clear all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Popups Toggle + Snooze Bar */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = !settings.popupsEnabled;
                  proactiveAlertEngine.updateSettings({ popupsEnabled: next });
                  toast.info(next ? 'Proactive popups turned ON' : 'Proactive popups turned OFF');
                }}
                className={cn(
                  'px-2 py-1 rounded-lg text-[10px] font-bold border transition-all',
                  settings.popupsEnabled
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-200/60 dark:bg-white/5 border-slate-300 dark:border-white/10 text-slate-500'
                )}
              >
                Popups: {settings.popupsEnabled ? 'ON' : 'OFF'}
              </button>

              {globallySnoozed ? (
                <button
                  type="button"
                  onClick={() => {
                    proactiveAlertEngine.snoozeGlobal(0);
                    toast.success('Popups resumed');
                  }}
                  className="px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center gap-1"
                >
                  <Play className="w-2.5 h-2.5" />
                  Resume Popups
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      proactiveAlertEngine.snoozeGlobal(15);
                      toast.info('Popups snoozed for 15 minutes');
                    }}
                    className="px-2 py-1 rounded-lg text-[10px] font-semibold border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-1"
                  >
                    <Clock className="w-2.5 h-2.5" />
                    Snooze 15m
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      proactiveAlertEngine.snoozeGlobal(60);
                      toast.info('Popups snoozed for 1 hour');
                    }}
                    className="px-2 py-1 rounded-lg text-[10px] font-semibold border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10"
                  >
                    1h
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  proactiveAlertEngine.pushAlert({
                    title: 'Proactive Engine Ready',
                    message: 'Calendar auto-prep (30m lead) and Vault reminders are active.',
                    severity: 'info',
                  });
                }}
                className="ml-auto px-2 py-1 rounded-lg text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10"
              >
                Test Alert
              </button>
            </div>
          </div>

          {/* Alerts List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
            {alerts.length === 0 ? (
              <div className="py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
                No active reminders. SutraFlow watches your Calendar ({settings.leadMinutes}m lead) and alerts you automatically.
              </div>
            ) : (
              alerts.map(alert => (
                <div
                  key={alert.id}
                  className={cn(
                    'p-3 space-y-2 transition-colors',
                    !alert.read ? 'bg-indigo-500/[0.04]' : ''
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {!alert.read && <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />}
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {alert.title}
                        </p>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                        {alert.message}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => proactiveAlertEngine.dismissAlert(alert.id)}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0"
                      title="Dismiss"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => launchPrep(alert, 'workbench')}
                      className="px-2 py-1 rounded-lg text-[10px] font-bold bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-600 dark:text-indigo-300 flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" />
                      Prep in Workbench
                    </button>
                    <button
                      type="button"
                      onClick={() => launchPrep(alert, 'hq')}
                      className="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 flex items-center gap-1"
                    >
                      <Zap className="w-3 h-3" />
                      Agent HQ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        proactiveAlertEngine.snoozeAlert(alert.id, 15);
                        toast.info('Reminder snoozed 15m');
                      }}
                      className="ml-auto px-2 py-1 rounded-lg text-[10px] text-slate-500 hover:text-slate-800 dark:hover:text-white"
                    >
                      Snooze 15m
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
