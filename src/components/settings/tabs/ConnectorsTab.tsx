import React, { useState, useEffect } from 'react';
import { Mail, Calendar, Cloud, MessageSquare, Code, CheckCircle, AlertCircle, RefreshCw, Scale, ExternalLink } from 'lucide-react';
import { connectorService, ConnectorInfo } from '../../../services/connectorService';
import { toast } from 'sonner';

const ICON_MAP = {
  Mail,
  Calendar,
  Cloud,
  MessageSquare,
  Code
};

export const ConnectorsTab: React.FC = () => {
  const [connectors, setConnectors] = useState<ConnectorInfo[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = connectorService.subscribe((list) => {
      setConnectors(list);
    });
    return () => unsubscribe();
  }, []);

  const handleAction = async (id: string, currentStatus: 'connected' | 'disconnected') => {
    setLoadingId(id);
    try {
      if (currentStatus === 'connected') {
        const success = await connectorService.disconnect(id);
        if (success) {
          toast.success(`Disconnected from ${id.toUpperCase()}`);
        } else {
          toast.error(`Failed to disconnect from ${id.toUpperCase()}`);
        }
      } else {
        const success = await connectorService.connect(id);
        if (success) {
          toast.success(`Connection process started for ${id.toUpperCase()}`);
        } else {
          toast.error(`Failed to connect to ${id.toUpperCase()}`);
        }
      }
    } catch (e) {
      console.error(e);
      toast.error('An error occurred during connector toggle');
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Integrations & Connectors</h3>
        <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">
          Expose external databases, mail clients, and file system hubs to the Sovereign AI Cortex.
        </p>
      </div>

      <div className="grid gap-3">
        {/* Elite Law (elite.sutraflow.us / local genieflow-law port 3002 MCP bridge) */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-gradient-to-r from-emerald-50/70 via-white to-teal-50/50 dark:from-emerald-950/20 dark:via-[#0f1422] dark:to-teal-950/20 border border-emerald-200/80 dark:border-emerald-500/30 rounded-xl shadow-xs">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400">
              <Scale className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">Elite Law — Practice Intelligence</h4>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  Netlify Live
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-400 text-xs mt-0.5 truncate">
                https://elite.sutraflow.us · Local repo: C:\00 apps\genieflow-law · MCP Bridge: localhost:3002
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                window.open('https://elite.sutraflow.us/', '_blank', 'noopener,noreferrer');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-bold border border-emerald-500/40 bg-white dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/25 transition flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Live Site
            </button>
          </div>
        </div>

        {connectors.map((c) => {
          const Icon = ICON_MAP[c.iconName] || Code;
          const isConnected = c.status === 'connected';
          const isLoading = loadingId === c.id;

          return (
            <div
              key={c.id}
              className="flex items-center justify-between p-4 bg-white dark:bg-[#0f1422] border border-slate-200 dark:border-white/10 rounded-xl shadow-xs hover:border-slate-300 dark:hover:border-white/20 transition-all"
            >
              <div className="flex items-center gap-4">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isConnected
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                      : 'bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">{c.name}</h4>
                  <p className="text-slate-600 dark:text-slate-400 text-xs mt-0.5">{c.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                    isConnected
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {isConnected ? <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <AlertCircle className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />}
                  {isConnected ? 'Connected' : 'Disconnected'}
                </span>
                <button
                  onClick={() => handleAction(c.id, c.status)}
                  disabled={isLoading}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 min-w-[92px] justify-center cursor-pointer ${
                    isConnected
                      ? 'border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/50'
                      : 'border-emerald-600 dark:border-emerald-500/40 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600/20 dark:hover:bg-emerald-600/30 text-white dark:text-emerald-300 shadow-2xs'
                  }`}
                >
                  {isLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : isConnected ? (
                    'Disconnect'
                  ) : (
                    'Connect'
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
