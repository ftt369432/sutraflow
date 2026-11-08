import React, { useState } from 'react';
import { X, Play, Clock, Sparkles, FileText, Check, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Switch } from '../ui/Switch';
import { AutonomousRoutine, useRoutineStore } from '../../store/routineStore';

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
  const [description, setDescription] = useState(routine?.description || '');
  const [instructionsMarkdown, setInstructionsMarkdown] = useState(routine?.instructionsMarkdown || `# ROUTINE SPECIFICATION\nTrigger: On-Demand\nDirectives:\n1. Execute task with zero placeholders.\n2. Verify against local files.\n3. Output verified receipt.`);
  const [isActive, setIsActive] = useState(routine?.isActive ?? true);
  const [isSaved, setIsSaved] = useState(false);

  React.useEffect(() => {
    if (routine) {
      setTitle(routine.title);
      setSchedule(routine.schedule);
      setCategory(routine.category);
      setDescription(routine.description);
      setInstructionsMarkdown(routine.instructionsMarkdown);
      setIsActive(routine.isActive);
    } else {
      setTitle('New Autonomous Routine');
      setSchedule('Hourly');
      setCategory('custom');
      setDescription('');
      setInstructionsMarkdown(`# ROUTINE SPECIFICATION\nTrigger: On-Demand\nDirectives:\n1. Execute task with zero placeholders.\n2. Verify against local files.\n3. Output verified receipt.`);
      setIsActive(true);
    }
    setIsSaved(false);
  }, [routine, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    if (isNew) {
      addRoutine({
        title,
        fileName: `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.md`,
        schedule,
        category,
        description,
        instructionsMarkdown,
        isActive,
      });
    } else if (routine?.id) {
      updateRoutine(routine.id, {
        title,
        schedule,
        category,
        description,
        instructionsMarkdown,
        isActive,
      });
    }
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 800);
  };

  const handleDelete = () => {
    if (routine?.id) {
      deleteRoutine(routine.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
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

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
            <div>
              <span className="font-bold text-slate-800 dark:text-slate-200 block">Autonomous Heartbeat Active</span>
              <span className="text-[11px] text-slate-400">Run this task automatically during background pulses</span>
            </div>
            <Switch checked={isActive} onCheckedChange={setIsActive} />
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
            {!isNew && onRunNow && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onRunNow(routine!);
                  onClose();
                }}
                className="gap-1.5"
              >
                <Play className="h-3.5 w-3.5" /> Run Now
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
    </div>
  );
};

