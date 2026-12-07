import React, { useRef, useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft, ChevronRight, Plus, Sparkles, Trash2,
  Brain, Zap, Stethoscope, ShieldCheck, Scale, FileText,
  ClipboardList, DollarSign, Search, Microscope, Scroll,
  Landmark, BarChart3, TrendingUp, Receipt, Building2,
  Dna, FlaskConical, Target, Rocket, Calculator, BookOpen, Workflow
} from 'lucide-react';
import { WorkflowItem, getContextualWorkflows, extractLiveFollowUpActions, deleteCustomWorkflow } from './workflowData';

export function renderWorkflowIcon(iconName: string, className = "w-3 h-3") {
  const name = (iconName || '').toLowerCase().trim();
  if (name.includes('brain') || name.includes('🧠')) return <Brain className={className} />;
  if (name.includes('zap') || name.includes('⚡')) return <Zap className={className} />;
  if (name.includes('stetho') || name.includes('🩺')) return <Stethoscope className={className} />;
  if (name.includes('shield') || name.includes('🛡')) return <ShieldCheck className={className} />;
  if (name.includes('scale') || name.includes('⚖')) return <Scale className={className} />;
  if (name.includes('calc') || name.includes('rating')) return <Calculator className={className} />;
  if (name.includes('clipboard') || name.includes('📋')) return <ClipboardList className={className} />;
  if (name.includes('dollar') || name.includes('fee') || name.includes('💰')) return <DollarSign className={className} />;
  if (name.includes('search') || name.includes('🔍')) return <Search className={className} />;
  if (name.includes('microscope') || name.includes('🔬')) return <Microscope className={className} />;
  if (name.includes('scroll') || name.includes('📜')) return <Scroll className={className} />;
  if (name.includes('file') || name.includes('📝')) return <FileText className={className} />;
  if (name.includes('landmark') || name.includes('pleading') || name.includes('🏛')) return <Landmark className={className} />;
  if (name.includes('bar-chart') || name.includes('📊')) return <BarChart3 className={className} />;
  if (name.includes('trending') || name.includes('📈')) return <TrendingUp className={className} />;
  if (name.includes('receipt') || name.includes('🧾')) return <Receipt className={className} />;
  if (name.includes('building') || name.includes('hospital') || name.includes('🏥') || name.includes('🏠')) return <Building2 className={className} />;
  if (name.includes('dna') || name.includes('🧬')) return <Dna className={className} />;
  if (name.includes('flask') || name.includes('🧪')) return <FlaskConical className={className} />;
  if (name.includes('target') || name.includes('🎯')) return <Target className={className} />;
  if (name.includes('rocket') || name.includes('🚀')) return <Rocket className={className} />;
  if (name.includes('book')) return <BookOpen className={className} />;
  return <Sparkles className={className} />;
}

interface DynamicWorkflowCarouselProps {
  onSelectWorkflow: (workflow: WorkflowItem) => void;
  onOpenNewModal: () => void;
  onAskAiBuildWorkflow?: () => void;
  selectedWorkflowId?: string;
  activeDomainType?: string;
  activeWorkspaceLabel?: string;
  workspaceContextText?: string;
  chatContextText?: string;
  lastAssistantText?: string;
  lastUserText?: string;
}

export const DynamicWorkflowCarousel: React.FC<DynamicWorkflowCarouselProps> = ({
  onSelectWorkflow,
  onOpenNewModal,
  onAskAiBuildWorkflow,
  selectedWorkflowId,
  activeDomainType = 'legal',
  activeWorkspaceLabel,
  workspaceContextText = '',
  chatContextText = '',
  lastAssistantText = '',
  lastUserText = ''
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [activeCategory, setActiveCategory] = useState<string>('suggested');

  useEffect(() => {
    const refresh = () => setRefreshTick(t => t + 1);
    window.addEventListener('sutraflow:workflows-updated', refresh);
    return () => window.removeEventListener('sutraflow:workflows-updated', refresh);
  }, []);

  const liveFollowUps: WorkflowItem[] = useMemo(() => {
    return extractLiveFollowUpActions(lastAssistantText, lastUserText, activeWorkspaceLabel).map((a) => ({
      id: a.id,
      name: a.id,
      title: a.title,
      description: a.description,
      category: 'suggested',
      domain: 'all',
      icon: a.icon,
      prompt: a.prompt
    }));
  }, [lastAssistantText, lastUserText, activeWorkspaceLabel]);

  const { items: domainWorkflows, effectiveDomain, contextMatchedIds } = useMemo(
    () => getContextualWorkflows({
      domain: activeDomainType,
      workspaceContextText,
      chatContextText
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeDomainType, workspaceContextText, chatContextText, refreshTick]
  );

  const hasLiveSuggestions = liveFollowUps.length > 0;
  const workflows = useMemo(
    () => (hasLiveSuggestions ? [...liveFollowUps, ...domainWorkflows] : domainWorkflows),
    [hasLiveSuggestions, liveFollowUps, domainWorkflows]
  );

  useEffect(() => {
    setActiveCategory(hasLiveSuggestions || contextMatchedIds.size > 0 ? 'suggested' : 'all');
  }, [activeDomainType, workspaceContextText, hasLiveSuggestions, contextMatchedIds.size]);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    domainWorkflows.forEach(w => {
      if (w.category) cats.add(w.category);
    });
    const base = hasLiveSuggestions || contextMatchedIds.size > 0 ? ['suggested', 'all'] : ['all'];
    return [...base, ...Array.from(cats)];
  }, [domainWorkflows, hasLiveSuggestions, contextMatchedIds.size]);

  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const offset = direction === 'left' ? -220 : 220;
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteCustomWorkflow(id);
    setRefreshTick(t => t + 1);
  };

  const filteredWorkflows = useMemo(() => {
    if (activeCategory === 'suggested') {
      if (liveFollowUps.length > 0) return liveFollowUps;
      if (contextMatchedIds.size > 0) return workflows.filter(w => contextMatchedIds.has(w.id) || w.isCustom);
    }
    if (activeCategory === 'all' || activeCategory === 'suggested') return workflows;
    return workflows.filter(w => w.category === activeCategory || (activeCategory === 'custom' && w.isCustom));
  }, [activeCategory, workflows, liveFollowUps, contextMatchedIds]);

  return (
    <div className="shrink-0 border-t border-slate-200/60 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40 px-3 py-1.5 transition">
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
            {contextMatchedIds.size > 0
              ? 'Suggested for Chat'
              : activeWorkspaceLabel
                ? `Actions · ${activeWorkspaceLabel}`
                : `Actions · ${effectiveDomain.replace('_', ' ')}`}
          </span>
          <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono shrink-0">
            {filteredWorkflows.length}
          </span>
        </div>

        {/* Category Filter Pills & Scroll Arrows */}
        <div className="flex items-center gap-1">
          <div className="hidden sm:flex items-center gap-0.5 text-[9px]">
            {categories.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-1.5 py-0.5 rounded transition cursor-pointer font-medium capitalize ${
                  activeCategory === cat
                    ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 ml-1">
            <button
              type="button"
              onClick={() => handleScroll('left')}
              className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer"
              title="Scroll Left"
            >
              <ChevronLeft className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => handleScroll('right')}
              className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer"
              title="Scroll Right"
            >
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Pills Carousel */}
      <div
        ref={scrollRef}
        className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-0.5"
      >
        {/* "+ New Workflow" Action Pill */}
        <button
          type="button"
          onClick={onOpenNewModal}
          className="shrink-0 h-6 px-2.5 rounded-full text-[11px] font-semibold flex items-center gap-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/30 transition cursor-pointer group"
          title="Create & Pin Custom Workflow"
        >
          <Plus className="w-3 h-3 group-hover:rotate-90 transition-transform duration-200" />
          <span>New Workflow</span>
        </button>

        {/* Interactive AI Workflow Builder in Chat */}
        {onAskAiBuildWorkflow && (
          <button
            type="button"
            onClick={onAskAiBuildWorkflow}
            className="shrink-0 h-6 px-2.5 rounded-full text-[11px] font-semibold flex items-center gap-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 transition cursor-pointer"
            title="Interactively design a custom workflow for this workspace right in chat"
          >
            <Sparkles className="w-3 h-3" />
            <span>Build in Chat</span>
          </button>
        )}

        {/* Rendered Workflow Pills */}
        {filteredWorkflows.map((wf) => {
          const isSelected = selectedWorkflowId === wf.id;
          const isSuggested = wf.category === 'suggested' || contextMatchedIds.has(wf.id);
          return (
            <div
              key={wf.id}
              onClick={() => onSelectWorkflow(wf)}
              className={`shrink-0 group relative h-6 px-2.5 rounded-full text-[11px] font-medium flex items-center gap-1.5 transition cursor-pointer select-none border ${
                isSelected
                  ? 'bg-blue-600 text-white border-blue-500 shadow-xs'
                  : isSuggested
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-300/80 dark:border-emerald-700/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-850'
              }`}
              title={wf.description}
            >
              <span className="shrink-0">
                {renderWorkflowIcon(wf.icon, isSelected ? "w-3 h-3 text-white" : "w-3 h-3 text-slate-500 dark:text-slate-400")}
              </span>
              <span className="truncate max-w-[160px]">{wf.title}</span>

              {wf.isCustom && (
                <button
                  type="button"
                  onClick={(e) => handleDelete(e, wf.id)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 ml-0.5 rounded text-slate-400 hover:text-rose-500 transition cursor-pointer"
                  title="Delete Custom Workflow"
                >
                  <Trash2 className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
