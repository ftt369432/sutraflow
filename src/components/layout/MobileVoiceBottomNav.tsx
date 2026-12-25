import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Command, Mic, MicOff, Mail, CalendarDays, Send, X } from 'lucide-react';
import { cn } from '@/lib/utils';

declare global {
  interface Window {
    SpeechRecognition?: any;
    webkitSpeechRecognition?: any;
  }
}

const VOICE_ROUTE_COMMANDS: Array<{ pattern: RegExp; route: string; label: string }> = [
  { pattern: /^(open|go to|show)\s+(home|dashboard)\b/i, route: '/dashboard', label: 'Dashboard' },
  { pattern: /^(open|go to|show)\s+(agent\s*)?hq\b/i, route: '/hq', label: 'Agent HQ' },
  { pattern: /^(open|go to|show)\s+(my\s+)?(email|inbox|mail)\b/i, route: '/email', label: 'Email' },
  { pattern: /^(open|go to|show)\s+(my\s+)?calendar\b/i, route: '/calendar', label: 'Calendar' },
  { pattern: /^(open|go to|show)\s+(my\s+)?tasks?\b/i, route: '/tasks', label: 'Tasks' },
  { pattern: /^(open|go to|show)\s+(my\s+)?(drive|vault|files)\b/i, route: '/drive', label: 'Vault & Drive' },
  { pattern: /^(open|go to|show)\s+settings\b/i, route: '/settings', label: 'Settings' },
];

export const MobileVoiceBottomNav: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusText, setStatusText] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef<any>(null);
  const finalTranscriptRef = useRef<string>('');

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {}
    };
  }, []);

  const dispatchVoiceCommand = (rawText: string) => {
    const clean = rawText.trim();
    if (!clean) return;

    // 1. Instant voice navigation if user spoke a short navigation command
    for (const cmd of VOICE_ROUTE_COMMANDS) {
      if (cmd.pattern.test(clean)) {
        setStatusText(`Opening ${cmd.label}...`);
        navigate(cmd.route);
        setTimeout(() => {
          setTranscript('');
          setStatusText('');
        }, 900);
        return;
      }
    }

    // 2. Otherwise send directly to Agent HQ and auto-submit
    try {
      sessionStorage.setItem('sutraflow_pending_hq_prompt', clean);
      sessionStorage.setItem('sutraflow_pending_hq_autosend', '1');
      window.dispatchEvent(new CustomEvent('sutraflow:set-prompt', { detail: { prompt: clean, autoSend: true } }));
    } catch {}
    if (!location.pathname.startsWith('/hq')) {
      navigate('/hq');
    }
    setTranscript('');
    setStatusText('');
  };

  const stopListening = (shouldSubmit = false) => {
    try {
      recognitionRef.current?.stop();
    } catch {}
    setIsListening(false);
    const textToSend = (finalTranscriptRef.current || transcript).trim();
    if (shouldSubmit && textToSend) {
      dispatchVoiceCommand(textToSend);
    }
  };

  const startListening = () => {
    setVoiceError('');
    setTranscript('');
    finalTranscriptRef.current = '';

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError('Voice recognition is not supported in this browser. Tap HQ to type.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
        setStatusText('Listening… speak your command');
      };

      rec.onresult = (event: any) => {
        let interim = '';
        let finalStr = '';
        for (let i = 0; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) finalStr += piece;
          else interim += piece;
        }
        const combined = (finalStr || interim).trim();
        finalTranscriptRef.current = finalStr.trim() || combined;
        setTranscript(combined);
      };

      rec.onerror = (event: any) => {
        setIsListening(false);
        if (event?.error !== 'aborted' && event?.error !== 'no-speech') {
          setVoiceError(`Mic error: ${event?.error || 'permission denied'}`);
        } else {
          setStatusText('');
        }
      };

      rec.onend = () => {
        setIsListening(false);
        const text = finalTranscriptRef.current.trim();
        if (text) {
          dispatchVoiceCommand(text);
        } else {
          setStatusText('');
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (err: any) {
      setIsListening(false);
      setVoiceError(err?.message || 'Could not access microphone.');
    }
  };

  const toggleMic = () => {
    if (isListening) {
      stopListening(true);
    } else {
      startListening();
    }
  };

  const navItems = [
    { label: 'Home', href: '/dashboard', icon: Home },
    { label: 'HQ', href: '/hq', icon: Command },
    { label: 'Email', href: '/email', icon: Mail },
    { label: 'Calendar', href: '/calendar', icon: CalendarDays },
  ];

  const isActive = (href: string) =>
    location.pathname === href || location.pathname.startsWith(`${href}/`);

  return (
    <>
      {/* Live Voice Command Floating Sheet (Mobile Only) */}
      {(isListening || transcript || statusText || voiceError) && (
        <div className="md:hidden fixed bottom-20 left-3 right-3 z-50 rounded-2xl bg-slate-900/95 text-white border border-blue-500/40 shadow-2xl backdrop-blur-xl p-3.5 animate-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-300">
              <span className={cn('w-2 h-2 rounded-full', isListening ? 'bg-rose-500 animate-ping' : 'bg-emerald-400')} />
              <span>{voiceError ? 'Voice Unavailable' : (statusText || 'Voice Command')}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                stopListening(false);
                setTranscript('');
                setStatusText('');
                setVoiceError('');
              }}
              className="p-1 rounded-lg text-slate-400 hover:text-white"
              aria-label="Close voice overlay"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {voiceError ? (
            <p className="text-xs text-rose-300">{voiceError}</p>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-white leading-snug flex-1">
                {transcript || 'Say "Check my emails", "Open calendar", or ask Agent HQ anything…'}
              </p>
              {transcript && (
                <button
                  type="button"
                  onClick={() => stopListening(true)}
                  className="shrink-0 p-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white"
                  aria-label="Send voice command"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Compact Voice-First Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border-t border-slate-200/80 dark:border-slate-800/80 px-2 pb-[env(safe-area-inset-bottom)] flex items-center justify-around shadow-[0_-4px_20px_rgba(15,23,42,0.08)]"
      >
        {navItems.slice(0, 2).map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <button
              key={item.href}
              type="button"
              onClick={() => navigate(item.href)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 min-w-[56px] py-1.5 rounded-xl transition-colors',
                active
                  ? 'text-blue-600 dark:text-blue-400 font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none">{item.label}</span>
            </button>
          );
        })}

        {/* Center Voice-Driven Command Button */}
        <button
          type="button"
          onClick={toggleMic}
          aria-label={isListening ? 'Stop voice command' : 'Start voice command'}
          className={cn(
            '-mt-5 h-14 w-14 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95 ring-4 ring-white dark:ring-slate-950',
            isListening
              ? 'bg-gradient-to-br from-rose-500 to-red-600 text-white animate-pulse shadow-rose-500/40'
              : 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-blue-600/35'
          )}
        >
          {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
        </button>

        {navItems.slice(2).map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <button
              key={item.href}
              type="button"
              onClick={() => navigate(item.href)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 min-w-[56px] py-1.5 rounded-xl transition-colors',
                active
                  ? 'text-blue-600 dark:text-blue-400 font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
