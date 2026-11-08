import React, { useEffect, useState } from 'react';
import { nvidiaBuild, NVIDIA_CURATED_MODELS, type NvidiaModelInfo } from '../../services/ai/NvidiaBuildService';

interface NvidiaModelPickerProps {
  isActive: boolean;
  model: string;
  onSelectEngine: (engine: string) => void;
  onSelectModel: (modelId: string) => void;
}

/** NVIDIA Build engine card with a live model dropdown (curated chat models first, then the full catalog). */
export const NvidiaModelPicker: React.FC<NvidiaModelPickerProps> = ({ isActive, model, onSelectEngine, onSelectModel }) => {
  const [models, setModels] = useState<NvidiaModelInfo[]>(NVIDIA_CURATED_MODELS);

  useEffect(() => {
    let cancelled = false;
    nvidiaBuild.listModels().then((list) => {
      if (!cancelled) setModels(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const options = models.some((m) => m.id === model) ? models : [{ id: model, label: model.split('/').pop() || model, note: 'Selected' }, ...models];
  const current = options.find((m) => m.id === model);

  return (
    <div
      className={`w-full p-2 rounded-lg text-left text-xs transition mb-1 ${
        isActive
          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 font-bold border border-emerald-300 dark:border-emerald-700'
          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
      }`}
    >
      <button type="button" onClick={() => onSelectEngine('nvidia')} className="w-full text-left cursor-pointer">
        <div className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
          <span>NVIDIA Build</span>
          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-200 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 uppercase">
            {options.length} models
          </span>
        </div>
        <div className="text-[10px] text-slate-400">{current?.note || 'Choose any NVIDIA-hosted model'}</div>
      </button>
      <select
        value={model}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          nvidiaBuild.setSelectedModel(e.target.value);
          onSelectModel(e.target.value);
          onSelectEngine('nvidia');
        }}
        className="mt-2 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
      >
        {options.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label}
          </option>
        ))}
      </select>
    </div>
  );
};

