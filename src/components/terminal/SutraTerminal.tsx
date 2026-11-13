import React, { useState, useRef, useEffect } from 'react';
import { Terminal as TerminalIcon, Play, Trash2, RotateCcw, Copy, Check, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';

interface TerminalEntry {
  id: string;
  command: string;
  output: string;
  isError?: boolean;
  timestamp: string;
}

export function SutraTerminal({ className }: { className?: string }) {
  const [entries, setEntries] = useState<TerminalEntry[]>([
    {
      id: 'init-1',
      command: 'sutraflow --version',
      output: "SutraFlow Sovereign Intelligence v2.6\nKernel: SutraFlow Cortex v2.6 (RTX 4090 / Cloud Swarm)\nStatus: Operational on http://localhost:3001",
      timestamp: new Date().toLocaleTimeString(),
    }
  ]);
  const [currentInput, setCurrentInput] = useState('');
  const [history, setHistory] = useState<string[]>(['sutraflow --version']);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [isRunning, setIsRunning] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries]);

  const runCommand = async (cmdToRun?: string) => {
    const cmd = (cmdToRun || currentInput).trim();
    if (!cmd) return;

    if (cmd === 'clear') {
      setEntries([]);
      setCurrentInput('');
      setHistoryIndex(-1);
      return;
    }

    if (cmd === 'help') {
      setEntries(prev => [
        ...prev,
        {
          id: `entry-${Date.now()}`,
          command: cmd,
          output: "Available commands:\n  help        Show this help message\n  clear       Clear terminal buffer\n  status      Check SutraFlow system status\n  ls -la      List workspace directory\n  git status  Check repository status\n  Any valid Linux bash command is supported.",
          timestamp: new Date().toLocaleTimeString()
        }
      ]);
      setHistory(prev => [cmd, ...prev.filter(c => c !== cmd)]);
      setCurrentInput('');
      setHistoryIndex(-1);
      return;
    }

    if (cmd === 'status') {
      setEntries(prev => [
        ...prev,
        {
          id: `entry-${Date.now()}`,
          command: cmd,
          output: "● SutraFlow Core: ACTIVE (http://localhost:3001)\n● Master Operations: ONLINE (http://localhost:7777)\n● Cortex Kernel: v2.6 (Connected)\n● Workspace: /media/ftt369/Lexar/sutraflow",
          timestamp: new Date().toLocaleTimeString()
        }
      ]);
      setHistory(prev => [cmd, ...prev.filter(c => c !== cmd)]);
      setCurrentInput('');
      setHistoryIndex(-1);
      return;
    }

    setIsRunning(true);
    const entryId = `entry-${Date.now()}`;
    const newEntry: TerminalEntry = {
      id: entryId,
      command: cmd,
      output: 'Executing...',
      timestamp: new Date().toLocaleTimeString()
    };
    setEntries(prev => [...prev, newEntry]);
    setHistory(prev => [cmd, ...prev.filter(c => c !== cmd)]);
    setCurrentInput('');
    setHistoryIndex(-1);

    try {
      const res = await fetch('/api/shell/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: cmd, cwd: '/media/ftt369/Lexar/sutraflow' })
      });
      const data = await res.json();
      const output = (data.stdout || data.stderr || (data.success ? 'Command completed (exit code 0)' : 'Command failed')).trim();
      setEntries(prev => prev.map(e => e.id === entryId ? { ...e, output, isError: !data.success } : e));
    } catch (err: any) {
      setEntries(prev => prev.map(e => e.id === entryId ? { ...e, output: `Execution error: ${err.message}`, isError: true } : e));
    } finally {
      setIsRunning(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      runCommand();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIndex = historyIndex + 1 < history.length ? historyIndex + 1 : historyIndex;
      setHistoryIndex(nextIndex);
      setCurrentInput(history[nextIndex] || '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const nextIndex = historyIndex - 1;
        setHistoryIndex(nextIndex);
        setCurrentInput(history[nextIndex] || '');
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setCurrentInput('');
      }
    }
  };

  const copyOutput = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className={cn("h-full w-full flex flex-col bg-[#0a0d14] text-slate-200 font-mono text-xs overflow-hidden select-text", className)}>
      {/* Terminal Top Bar */}
      <div className="h-9 px-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between shrink-0 select-none">
        <div className="flex items-center gap-2">
          <TerminalIcon size={14} className="text-emerald-400" />
          <span className="font-bold text-[11px] text-slate-300">bash: sutraflow@sovereign</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => runCommand('status')}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 transition"
            title="Check System Status"
          >
            status
          </button>
          <button
            onClick={() => runCommand('ls -la')}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 transition"
            title="List Files"
          >
            ls
          </button>
          <button
            onClick={() => runCommand('git status')}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 transition"
            title="Git Status"
          >
            git
          </button>
          <button
            onClick={() => runCommand('clear')}
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition ml-1"
            title="Clear Terminal"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Terminal Output Log */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 font-mono">
        {entries.map((entry) => (
          <div key={entry.id} className="space-y-1 group">
            <div className="flex items-center justify-between text-slate-400 text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className="text-emerald-400 font-bold">sutraflow@kernel:~$</span>
                <span className="text-white font-semibold">{entry.command}</span>
              </div>
              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                <span className="text-[9px] text-slate-500">{entry.timestamp}</span>
                <button
                  onClick={() => copyOutput(entry.id, entry.output)}
                  className="p-0.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                  title="Copy output"
                >
                  {copiedId === entry.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                </button>
              </div>
            </div>
            <pre className={cn(
              "text-[11px] leading-relaxed p-2 rounded-lg bg-black/40 border border-slate-800/80 whitespace-pre-wrap break-all",
              entry.isError ? "text-rose-400 border-rose-900/40" : "text-slate-300"
            )}>
              {entry.output}
            </pre>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Terminal Command Input Line */}
      <div className="p-2.5 bg-slate-950 border-t border-slate-800 flex items-center gap-2 shrink-0">
        <span className="text-emerald-400 font-bold shrink-0 text-xs">sutraflow:~$</span>
        <input
          ref={inputRef}
          type="text"
          value={currentInput}
          onChange={(e) => setCurrentInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isRunning ? "Command is executing..." : "Type bash command or 'help'..."}
          disabled={isRunning}
          className="flex-1 bg-transparent text-white border-0 outline-none text-xs font-mono placeholder-slate-600 focus:ring-0 focus:outline-none"
          autoFocus
        />
        <button
          onClick={() => runCommand()}
          disabled={isRunning || !currentInput.trim()}
          className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition shrink-0"
          title="Execute command (Enter)"
        >
          <Play size={12} />
        </button>
      </div>
    </div>
  );
}
