import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Play, Sparkles, FileText, Check, Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/Button';
import { Switch } from '../ui/Switch';
import { AutonomousRoutine, useRoutineStore } from '../../store/routineStore';
import { AIServiceFactory } from '../../services/ai/aiServiceFactory';
import { nvidiaBuild } from '../../services/ai/NvidiaBuildService';

interface RoutineEditorModalProps {
  routine: AutonomousRoutine | null;
  isOpen: boolean;
  onClose: () => void;
  onRunNow?: (routine: AutonomousRoutine) => void;
}

export const RoutineEditorModal: React.FC<RoutineEditorModalProps> = ({
  routine,
  isOpen,
  onClose,
  onRunNow,
}) => {
  const { updateRoutine, addRoutine, deleteRoutine } = useRoutineStore();
  const isNew = !routine?.id;

  const [title, setTitle] = useState(routine?.title || 'New Autonomous Routine');
  const [schedule, setSchedule] = useState(routine?.schedule || 'Hourly');
  const [category, setCategory] = useState<'legal' | 'business' | 'custom'>(routine?.category || 'custom');
  const [modelTier, setModelTier] = useState<'auto' | 'eco' | 'fast' | 'deep' | 'contest'>(routine?.modelTier || 'auto');
  const [description, setDescription] = useState(routine?.description || '');
  const [instructionsMarkdown, setInstructionsMarkdown] = useState(routine?.instructionsMarkdown || `# ROUTINE SPECIFICATION\nTrigger: On-Demand\nDirectives:\n1. Execute task with zero placeholders.\n2. Verify against local files.\n3. Output verified receipt.`);
  const [isActive, setIsActive] = useState(routine?.isActive ?? true);
  const [localOnly, setLocalOnly] = useState(routine?.localOnly ?? false);
  const [isSaved, setIsSaved] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiGenerating, setIsAiGenerating] = useState(false);

  React.useEffect(() => {
    if (routine) {
      setTitle(routine.title);
      setSchedule(routine.schedule);
      setCategory(routine.category);
      setModelTier(routine.modelTier || 'auto');
      setDescription(routine.description);
      setInstructionsMarkdown(routine.instructionsMarkdown);
      setIsActive(routine.isActive);
      setLocalOnly(Boolean(routine.localOnly));
    } else {
      setTitle('New Autonomous Routine');
      setSchedule('Hourly');
      setCategory('custom');
      setModelTier('auto');
      setDescription('');
      setInstructionsMarkdown(`# ROUTINE SPECIFICATION\nTrigger: On-Demand\nDirectives:\n1. Execute task with zero placeholders.\n2. Verify against local files.\n3. Output verified receipt.`);
      setIsActive(true);
      setLocalOnly(false);
    }
    setAiPrompt('');
    setIsSaved(false);
  }, [routine, isOpen]);

  if (!isOpen) return null;

  const buildLocalFallbackSop = (directive: string) => {
    const clean = directive.trim();
    const words = clean.split(/\s+/).slice(0, 6).join(' ');
    const fallbackTitle = words
      ? words.charAt(0).toUpperCase() + words.slice(1)
      : 'Custom Autonomous Routine';
    const slug = fallbackTitle.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'CUSTOM_ROUTINE';
    const steps = clean
      .split(/,|;|\band then\b|\bthen\b/i)
      .map((s) => s.trim())
      .filter(Boolean);
    const directivesList = (steps.length > 0 ? steps : [clean])
      .map((step, idx) => `${idx + 1}. ${step.charAt(0).toUpperCase() + step.slice(1)}.`)
      .join('\n');

    return {
      title: fallbackTitle,
      schedule: /\b(hourly|every hour)\b/i.test(clean)
        ? 'Hourly'
        : /\b(daily|every morning|every day)\b/i.test(clean)
          ? 'Daily'
          : 'On-Demand',
      description: clean.slice(0, 160),
      instructionsMarkdown: `# ROUTINE: ${slug}.md\nTrigger: On-Demand\nDirectives:\n${directivesList}\n${steps.length + 1}. Post verified receipt and deliverable to Dashboard Deliverables & HQ Review Queue.`,
    };
  };

  const handleAiGenerateOrOptimize = async (customInstruction?: string) => {
    const directive = (customInstruction ?? aiPrompt).trim() || 'Optimize this routine SOP for maximum autonomous performance, explicit verification steps, and clean output receipt.';
    setIsAiGenerating(true);
    try {
      const systemPrompt = `You are the Routine Architect. Output ONLY valid JSON with keys: "title" (string), "schedule" (string), "description" (1-sentence summary), and "instructionsMarkdown" (complete .md SOP starting with # ROUTINE: <FILENAME>.md, Trigger:, and numbered Directives: including verification and receipt format). No markdown code fences around the JSON.`;
      const userMessage = `User Request: ${directive}\n\nCurrent Title: ${title}\nCurrent Schedule: ${schedule}\nCurrent Markdown SOP:\n${instructionsMarkdown}`;
      let raw = '';
      try {
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('AI Write timed out after 12s')), 12000)
        );
        raw = await Promise.race([
          nvidiaBuild.generateText(userMessage, {
            system: systemPrompt,
            model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
            temperature: 0.3,
            maxTokens: 4096,
          }),
          timeoutPromise,
        ]);
      } catch {
        raw = '';
      }

      const cleaned = (raw || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json|```/gi, '').trim();
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.title) setTitle(parsed.title);
        if (parsed.schedule) setSchedule(parsed.schedule);
        if (parsed.description) setDescription(parsed.description);
        if (parsed.instructionsMarkdown) setInstructionsMarkdown(parsed.instructionsMarkdown);
        toast.success('Routine SOP drafted — click Save Routine or Save & Run Now.');
      } else if (cleaned && cleaned.length > 20) {
        setInstructionsMarkdown(cleaned);
        toast.success('Routine instructions updated.');
      } else {
        const fallback = buildLocalFallbackSop(directive);
        setTitle(fallback.title);
        setSchedule(fallback.schedule);
        setDescription(fallback.description);
        setInstructionsMarkdown(fallback.instructionsMarkdown);
        toast.success('Routine SOP structured from your prompt — click Save Routine or Save & Run Now.');
      }
      setAiPrompt('');
    } catch (err: any) {
      console.error('[RoutineEditorModal] AI optimization failed:', err);
      const fallback = buildLocalFallbackSop(directive);
      setTitle(fallback.title);
      setSchedule(fallback.schedule);
      setDescription(fallback.description);
      setInstructionsMarkdown(fallback.instructionsMarkdown);
      toast.success('Routine SOP structured locally — click Save Routine or Save & Run Now.');
    } finally {
      setIsAiGenerating(false);
    }
  };

  const persistRoutine = (): AutonomousRoutine => {
    const fileName = routine?.fileName || `${title.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'custom_routine'}.md`;
    if (isNew) {
      addRoutine({
        title,
        fileName,
        schedule,
        category,
        modelTier,
        description,
        instructionsMarkdown,
        isActive,
        localOnly,
      });
      const latest = useRoutineStore.getState().routines[0];
      return latest || {
        id: `routine_${Date.now()}`,
        title,
        fileName,
        schedule,
        category,
        modelTier,
        description,
        instructionsMarkdown,
        isActive,
        localOnly,
      };
    }
    updateRoutine(routine!.id, {
      title,
      schedule,
      category,
      modelTier,
      description,
      instructionsMarkdown,
      isActive,
      localOnly,
    });
    return {
      ...routine!,
      title,
      schedule,
      category,
      modelTier,
      description,
      instructionsMarkdown,
      isActive,
      localOnly,
    };
  };

  const handleSave = () => {
    persistRoutine();
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 500);
  };

  const handleSaveAndRun = () => {
    const saved = persistRoutine();
    onClose();
    onRunNow?.(saved);
  };

  const handleDelete = () => {
    if (routine?.id) {
      deleteRoutine(routine.id);
      onClose();
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0f0f15] border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isNew ? 'Create New Markdown Routine' : 'Edit Routine Instructions'}
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                {routine?.fileName || 'custom_routine.md'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* AI Routine Architect Feed */}
          <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-500/20 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                AI Routine Architect (Auto-Generate or Optimize .md SOP)
              </span>
              <button
                type="button"
                disabled={isAiGenerating}
                onClick={() => handleAiGenerateOrOptimize('Optimize this routine SOP for maximum autonomous performance, explicit tool/manifest verification, and 1-click receipt output.')}
                className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-600/10 hover:bg-blue-600/20 text-blue-700 dark:text-blue-300 border border-blue-500/20 transition cursor-pointer disabled:opacity-50"
              >
                ⚡ Max Performance Polish
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isAiGenerating) {
                    e.preventDefault();
                    handleAiGenerateOrOptimize();
                  }
                }}
                placeholder="Describe what you want automated (e.g., 'Check EAMS & inbox every morning at 8am for QME panels')..."
                className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-200 dark:border-white/10 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/30"
              />
              <Button
                size="sm"
                disabled={isAiGenerating}
                onClick={() => handleAiGenerateOrOptimize()}
                className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 shrink-0 h-8 px-3"
              >
                {isAiGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {isAiGenerating ? 'Writing...' : 'AI Write'}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-500 font-semibold mb-1">Routine Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-medium outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-semibold mb-1">Schedule / Trigger</label>
              <input
                type="text"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder="Every 30m, Daily at 8 AM, On New Email"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-medium outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
              <div>
                <span className="font-bold text-slate-800 dark:text-slate-200 block">Autonomous Heartbeat Active</span>
                <span className="text-[11px] text-slate-400">Run automatically when Autonomy is enabled</span>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
              <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">
                Model Tier (Credit Control)
              </label>
              <select
                value={modelTier}
                onChange={(e) => setModelTier(e.target.value as any)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs font-medium outline-none"
              >
                <option value="auto">Auto by Complexity (Saves Credits)</option>
                <option value="eco">Eco — Local RTX 4090 ($0)</option>
                <option value="fast">Fast — Gemini Flash (Low Credit)</option>
                <option value="deep">Deep — NVIDIA Nemotron 550B</option>
                <option value="contest">Contest / Custom Slot</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-500/20">
            <div>
              <span className="font-bold text-emerald-800 dark:text-emerald-300 block">
                Zero-PHI-Egress (Local RTX 4090 / Offline Only)
              </span>
              <span className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
                Blocks all cloud LLM calls — runs strictly on local Ollama or deterministic filing
              </span>
            </div>
            <Switch checked={localOnly} onCheckedChange={setLocalOnly} />
          </div>

          <div>
            <label className="block text-slate-500 font-semibold mb-1">
              Instructions Markdown (.md SOP)
            </label>
            <textarea
              rows={9}
              value={instructionsMarkdown}
              onChange={(e) => setInstructionsMarkdown(e.target.value)}
              className="w-full p-3 font-mono text-xs rounded-xl bg-slate-900 text-slate-200 border border-slate-800 outline-none focus:ring-2 focus:ring-blue-500/30 leading-relaxed"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02]">
          <div>
            {!isNew && (
              <button
                onClick={handleDelete}
                className="text-red-500 hover:text-red-700 text-xs font-semibold flex items-center gap-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {onRunNow && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleSaveAndRun}
                className="gap-1.5"
              >
                <Play className="h-3.5 w-3.5" /> {isNew ? 'Save & Run Now' : 'Run Now'}
              </Button>
            )}
            <Button
              size="sm"
              onClick={handleSave}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
            >
              {isSaved ? <Check className="h-4 w-4" /> : null}
              {isSaved ? 'Saved!' : 'Save Routine'}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

