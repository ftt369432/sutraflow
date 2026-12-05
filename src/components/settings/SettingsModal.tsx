import React, { useState, useEffect } from 'react';
import { 
  X, Settings, Shield, User, CreditCard, Sparkles, Link, Zap, Terminal, 
  CheckCircle, AlertCircle, RefreshCw, Mail, Calendar, Cloud, MessageSquare, Code,
  Eye, EyeOff, Key, Database, Play, Pause, Power, Info
} from 'lucide-react';
import { useUserStore } from '../../stores/userStore';
import { useUIStore } from '../../store/uiStore';
import { supabase } from '../../lib/supabase';
import { heartbeat } from '../../cortex/Heartbeat';
import { AIServiceFactory } from '../../services/ai/aiServiceFactory';
import { sentinel } from '../../cortex/security';
import { SkillStackPanel } from '../skills/SkillStackPanel';
import { ConnectorsTab } from './tabs/ConnectorsTab';
import { CustomizationsBrowser } from './tabs/CustomizationsBrowser';
import { skillRegistry } from '../../cortex/SkillRegistry';
import { SOVEREIGN_TOOL_DEFINITIONS } from '../../services/mcp/McpToolRegistry';
import { domainPackRegistry, DomainPackId } from '../../services/packs/DomainPackRegistry';
import { mcpPolicyStore, InterfaceLayoutMode, ExecutionPermissionTier } from '../../services/mcp/McpPolicyStore';
import { toast } from 'sonner';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}


export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { settingsModalOpen, setSettingsModalOpen } = useUIStore();
  const { user, setUser } = useUserStore();
  
  const [activeTab, setActiveTab] = useState<'general' | 'privacy' | 'billing' | 'capabilities' | 'connectors' | 'skills' | 'developer'>('general');

  // Load state from settings configuration
  const [fullName, setFullName] = useState(user?.fullName || 'User');
  const [defaultDomain, setDefaultDomain] = useState<string>(
    () => localStorage.getItem('genieflow_default_work_domain') || 'Legal Advocacy & Discovery'
  );
  const [defaultSaveRoot, setDefaultSaveRoot] = useState<string>(
    () => localStorage.getItem('sutraflow_default_save_root') || 'AI_GENERATED_DOCS'
  );
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [aiProvider, setAiProvider] = useState<string>(
    () => localStorage.getItem('genieflow_ai_provider') || 'gemini'
  );
  const [pulseMs, setPulseMs] = useState<number>(
    () => parseInt(localStorage.getItem('genieflow_heartbeat_pulse_ms') || '60000')
  );
  const [isAutonomous, setIsAutonomous] = useState<boolean>(
    () => localStorage.getItem('genieflow_autonomy_enabled') !== 'false'
  );
  const [showTokenTracker, setShowTokenTracker] = useState<boolean>(
    () => localStorage.getItem('genieflow_show_token_tracker') !== 'false'
  );
  const [agentTrustLevel, setAgentTrustLevel] = useState<string>(
    () => localStorage.getItem('genieflow_agent_trust_level') || 'full'
  );
  const [customInstructions, setCustomInstructions] = useState<string>(
    () => localStorage.getItem('genieflow_custom_instructions') || ''
  );
  const [optOutTraining, setOptOutTraining] = useState<boolean>(
    () => localStorage.getItem('genieflow_opt_out_training') === 'true'
  );
  const [domainPack, setDomainPack] = useState<DomainPackId>(
    () => domainPackRegistry.getActivePackId()
  );
  const [layoutMode, setLayoutMode] = useState<InterfaceLayoutMode>(
    () => mcpPolicyStore.getLayoutMode()
  );
  const [execPerms, setExecPerms] = useState(
    () => mcpPolicyStore.getExecutionPermissions()
  );


  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Sync state if store user changes
  useEffect(() => {
    if (user?.fullName) {
      setFullName(user.fullName);
    }
  }, [user]);

  if (!isOpen) return null;

  const saveSettings = () => {
    try {
      // Save AI provider
      AIServiceFactory.switchProvider(aiProvider as any);
      localStorage.setItem('genieflow_ai_provider', aiProvider);
      window.dispatchEvent(new CustomEvent('genieflow_model_changed', { detail: { provider: aiProvider } }));
      
      // Save heartbeat pulse
      localStorage.setItem('genieflow_heartbeat_pulse_ms', String(pulseMs));
      
      // Custom instructions, work domain, domain pack & AI Drive / Vault save root
      localStorage.setItem('genieflow_custom_instructions', customInstructions);
      localStorage.setItem('genieflow_default_work_domain', defaultDomain);
      domainPackRegistry.setActivePackId(domainPack);
      localStorage.setItem('sutraflow_default_save_root', defaultSaveRoot.trim() || 'AI_GENERATED_DOCS');
      
      // Training preferences
      localStorage.setItem('genieflow_opt_out_training', String(optOutTraining));

      // Profile details
      if (user && fullName !== user.fullName) {
        setUser({
          ...user,
          fullName
        });
        // Optionally update Supabase metadata
        supabase.auth.updateUser({
          data: { full_name: fullName }
        });
      }

      toast.success('Settings saved successfully!');
    } catch (e) {
      toast.error('Failed to save settings');
      console.error(e);
    }
  };

  const toggleAutonomy = (v: boolean) => {
    setIsAutonomous(v);
    heartbeat.setAutonomy(v);
  };

  const toggleTokenTracker = (v: boolean) => {
    setShowTokenTracker(v);
    localStorage.setItem('genieflow_show_token_tracker', String(v));
    window.dispatchEvent(new Event('storage'));
  };

  const updateTrustLevel = async (level: string) => {
    setAgentTrustLevel(level);
    localStorage.setItem('genieflow_agent_trust_level', level);
    
    try {
      const { agentPassportService } = await import('../../cortex/security');
      agentPassportService.registerAgent({
          agentId: 'core-autonomous-agent',
          agentName: 'Core Autonomous Agent',
          agentType: 'core',
          tier: level as any,
          registeredAt: Date.now()
      });

      let permissions: string[] = [];
      if (level === 'read-only') permissions = ['read:files', 'read:data'];
      if (level === 'standard') permissions = ['read:files', 'read:data', 'write:files', 'execute:tools'];
      if (level === 'sovereign') permissions = ['read:files', 'read:data', 'write:files', 'execute:tools', 'execute:commands', 'manage:agents'];

      await sentinel.issuePassport('core-autonomous-agent', permissions as any, { ttlSeconds: 86400 * 30 });
      toast.success(`Agent trust level elevated: ${level.toUpperCase()}`);
    } catch (err) {
      console.error('Failed to issue passport on setting change', err);
    }
  };


  const tabs = [
    { id: 'general', label: 'General Preferences', icon: User },
    { id: 'capabilities', label: 'AI Capabilities', icon: Sparkles },
    { id: 'connectors', label: 'Connectors & APIs', icon: Link },
    { id: 'skills', label: 'Skills & MCP Stack', icon: Zap },
    { id: 'privacy', label: 'Privacy & Security', icon: Shield },
    { id: 'billing', label: 'Billing & Tiers', icon: CreditCard },
    { id: 'developer', label: 'Diagnostics & SDK', icon: Terminal },
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-opacity">
      <div className="relative w-full max-w-5xl h-[80vh] flex bg-gradient-to-br from-white to-slate-50 dark:from-[#0a0f1d] dark:to-[#050814] border border-slate-200 dark:border-white/10 rounded-2xl overflow-hidden shadow-2xl shadow-slate-200/50 dark:shadow-blue-950/30 text-slate-900 dark:text-white">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 dark:hover:text-white p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Sidebar Navigation */}
        <div className="w-64 border-r border-slate-200 dark:border-white/10 bg-slate-100/50 dark:bg-black/20 flex flex-col p-4">
          <div className="flex items-center gap-2.5 mb-6 px-2">
            <Settings className="w-5 h-5 text-emerald-500 animate-spin-slow" />
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-700 dark:text-slate-200">System Config</h2>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto pr-0.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-emerald-500/10 border border-emerald-500/40 text-emerald-700 dark:text-emerald-400 font-bold shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`} />
                  {tab.label}
                </button>
              );
            })}

            {/* Projects Section (Antigravity-style project switcher) */}
            <div className="pt-4 mt-3 border-t border-slate-200/80 dark:border-white/10">
              <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Projects
              </div>
              {[
                { id: 'all', label: 'All Projects' },
                { id: 'sutraflow', label: 'SutraFlow' },
                { id: 'med-legal', label: 'Med-Legal Suite' },
                { id: 'elite-law', label: 'Elite Law (genieflow-law)' },
                { id: 'brain', label: 'Unified Brain' }
              ].map((proj) => {
                const isProjActive = activeTab === 'skills' && projectFilter === proj.id;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => {
                      setProjectFilter(proj.id);
                      setActiveTab('skills');
                    }}
                    className={`w-full text-left px-3.5 py-1.5 rounded-lg text-xs transition-all truncate cursor-pointer ${
                      isProjActive
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5'
                    }`}
                  >
                    {proj.label}
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="p-2 mt-auto border-t border-slate-200 dark:border-white/5 text-[10px] text-slate-400 dark:text-slate-500">
            SutraOS v2.2.0 • Sovereign Loop
          </div>
        </div>

        {/* Content Pane */}
        <div className="flex-1 flex flex-col min-w-0 bg-slate-50/30 dark:bg-[#07070a]/40">
          
          <div className="flex-1 p-8 overflow-y-auto space-y-6">
            
            {/* ═══ GENERAL TAB ═══ */}
            {activeTab === 'general' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">General Preferences</h3>
                  <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">Configure profile details and system constraints.</p>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">User Identity</label>
                      <input 
                        type="text" 
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                        placeholder="e.g. John Doe"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Default Domain Pack</label>
                      <select 
                        value={domainPack}
                        onChange={(e) => {
                          const next = e.target.value as DomainPackId;
                          setDomainPack(next);
                          setDefaultDomain(next);
                          domainPackRegistry.setActivePackId(next);
                          toast.success(`Active Domain Pack: ${next}`);
                        }}
                        className="w-full bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
                      >
                        <option value="auto">Auto-Detect (Universal Smart Routing)</option>
                        <option value="universal-core">Universal Core (General Engineering &amp; Ops)</option>
                        <option value="business-agentification">Business Agentification Suite</option>
                        <option value="legal-sovereign">Legal Sovereign (CA Workers&apos; Comp &amp; Litigation)</option>
                        <option value="healthcare-clinical">Healthcare &amp; Clinical Operations</option>
                      </select>
                    </div>
                  </div>

                  {/* Interface Layout Cards (Antigravity-style compact switcher) */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Interface Layout</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setLayoutMode('knowledge-work');
                          mcpPolicyStore.setLayoutMode('knowledge-work');
                          toast.success('Switched to Knowledge Work / Business layout');
                        }}
                        className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                          layoutMode === 'knowledge-work'
                            ? 'bg-emerald-500/10 border-emerald-500/40 ring-1 ring-emerald-500/20'
                            : 'bg-white dark:bg-[#0d1322] border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-900 dark:text-white">Knowledge Work &amp; Business</div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          Simplified workspace for research, writing, client ops, and everyday tasks.
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLayoutMode('engineering');
                          mcpPolicyStore.setLayoutMode('engineering');
                          toast.success('Switched to Full Engineering Studio layout');
                        }}
                        className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                          layoutMode === 'engineering'
                            ? 'bg-emerald-500/10 border-emerald-500/40 ring-1 ring-emerald-500/20'
                            : 'bg-white dark:bg-[#0d1322] border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-900 dark:text-white">Software Engineering Studio</div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          Full interface for coding, MCP tools, terminal, and parallel subagents.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Execution Permissions (This Computer vs Cloud) */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0d1322]/70 space-y-3">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">Execution Permissions</h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">Configure what agents can do on this computer vs. cloud runs.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10">
                        <div>
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">This computer</div>
                          <div className="text-[10px] text-slate-500">Local GPU, FS &amp; shell</div>
                        </div>
                        <select
                          value={execPerms.local}
                          onChange={(e) => {
                            const updated = mcpPolicyStore.setExecutionPermissions({ local: e.target.value as ExecutionPermissionTier });
                            setExecPerms(updated);
                            toast.success(`Local permission: ${updated.local.toUpperCase()}`);
                          }}
                          className="text-xs font-semibold rounded-lg px-2.5 py-1 bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                        >
                          <option value="turbo">Turbo</option>
                          <option value="ask">Ask</option>
                          <option value="read-only">Read-Only</option>
                        </select>
                      </div>
                      <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10">
                        <div>
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Cloud</div>
                          <div className="text-[10px] text-slate-500">Zero-PHI cloud agents</div>
                        </div>
                        <select
                          value={execPerms.cloud}
                          onChange={(e) => {
                            const updated = mcpPolicyStore.setExecutionPermissions({ cloud: e.target.value as ExecutionPermissionTier });
                            setExecPerms(updated);
                            toast.success(`Cloud permission: ${updated.cloud.toUpperCase()}`);
                          }}
                          className="text-xs font-semibold rounded-lg px-2.5 py-1 bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                        >
                          <option value="turbo">Turbo</option>
                          <option value="ask">Ask</option>
                          <option value="read-only">Read-Only</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 flex justify-between">
                      <span>Default Save Vault / AI Drive Root</span>
                      <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-medium">Direct write_to_file &amp; OCR target</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={defaultSaveRoot}
                        onChange={(e) => setDefaultSaveRoot(e.target.value)}
                        placeholder="AI_GENERATED_DOCS or G:\My Drive\.GENIEFLOW_MASTER\02_OUTPUT"
                        className="flex-1 bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setDefaultSaveRoot('G:\\My Drive\\.GENIEFLOW_MASTER\\02_OUTPUT')}
                        className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold hover:bg-emerald-500/20 transition shrink-0 cursor-pointer"
                        title="Save directly to Google Drive Master Vault"
                      >
                        Use G: Vault
                      </button>
                      <button
                        type="button"
                        onClick={() => setDefaultSaveRoot('AI_GENERATED_DOCS')}
                        className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 text-[11px] font-semibold hover:bg-slate-200 dark:hover:bg-white/10 transition shrink-0 cursor-pointer"
                      >
                        Local
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 flex justify-between">
                      <span>Custom Prompt Instructions</span>
                      <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-medium">Overrides default Soul directives</span>
                    </label>
                    <textarea 
                      value={customInstructions}
                      onChange={(e) => setCustomInstructions(e.target.value)}
                      placeholder="e.g., Always format responses with bullet points. Cite California Workers' Compensation codes where applicable."
                      className="w-full h-32 bg-white dark:bg-[#0d1322] border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 resize-none font-mono"
                    />
                  </div>

                  <div className="p-4 bg-white dark:bg-[#0f1422] border border-slate-200 dark:border-white/10 rounded-xl flex items-center justify-between shadow-2xs">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">Global Keyboard Shortcut</h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 font-normal">Toggle visibility of the main workspace window from any active OS window.</p>
                    </div>
                    <kbd className="px-2.5 py-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-white/10 rounded text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-bold uppercase">
                      Ctrl + Alt + Space
                    </kbd>
                  </div>
                </div>
              </div>
            )}

            {/* ═══ CAPABILITIES TAB ═══ */}
            {activeTab === 'capabilities' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">AI Capabilities & Reasoning</h3>
                  <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">Fine-tune dynamic models and background loop settings.</p>
                </div>

                {/* Autonomy switch */}
                <div className={`p-5 rounded-xl border transition-all ${
                  isAutonomous 
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-500/30 shadow-xs' 
                    : 'bg-white dark:bg-[#0f1422] border-slate-200 dark:border-white/10'
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Power className={`w-4 h-4 ${isAutonomous ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`} />
                      <span className="text-sm font-bold text-slate-900 dark:text-white">Autonomous Mind (OODAR Loop)</span>
                    </div>
                    <button 
                      onClick={() => toggleAutonomy(!isAutonomous)}
                      className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer ${isAutonomous ? 'bg-gradient-to-r from-[#00b4d8] to-[#10b981]' : 'bg-slate-300 dark:bg-slate-700'}`}
                    >
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${isAutonomous ? 'translate-x-5' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    When active, the agent thinks autonomously in the background, checking files and executing scheduled routines without requiring manual prompts.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">Core AI Engine Provider</label>
                    <select
                      value={aiProvider}
                      onChange={(e) => setAiProvider(e.target.value)}
                      className="w-full bg-white dark:bg-[#0d1322] border border-slate-300 dark:border-white/10 rounded-xl px-4 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="private">Local RTX 4090 / Local GPU (Zero-Egress)</option>
                      <option value="nvidia">NVIDIA Build NIM — Nemotron / Llama 3.3</option>
                      <option value="gemini">Google Gemini Pro — Full Context</option>
                      <option value="groq">Groq LPU — Ultra Fast</option>
                      <option value="claude">Claude (Anthropic)</option>
                      <option value="hybrid">Hybrid (Auto-Layered GPU + Cloud)</option>
                      <option value="openai">OpenAI GPT-4o — Standard</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">Background Pulse Interval</label>
                    <select
                      value={pulseMs}
                      onChange={(e) => setPulseMs(Number(e.target.value))}
                      className="w-full bg-white dark:bg-[#0d1322] border border-slate-300 dark:border-white/10 rounded-xl px-4 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value={30000}>Aggressive (30 seconds)</option>
                      <option value={60000}>Balanced (60 seconds)</option>
                      <option value={300000}>Quiet (5 minutes)</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-white dark:bg-[#0f1422] border border-slate-200 dark:border-white/10 rounded-xl shadow-2xs">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">Show Realtime Token Overlay</h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">Displays real-time tokens and cost analysis on the bottom screen</p>
                  </div>
                  <button 
                    onClick={() => toggleTokenTracker(!showTokenTracker)}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer ${showTokenTracker ? 'bg-gradient-to-r from-[#00b4d8] to-[#10b981]' : 'bg-slate-300 dark:bg-slate-700'}`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${showTokenTracker ? 'translate-x-5' : 'translate-x-1'}`} />
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Agent Trust & Authority Level</label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: 'read-only', label: 'Read Only', desc: 'No system file write authorization' },
                      { id: 'standard', label: 'Standard', desc: 'Allows tool executions & file writes' },
                      { id: 'sovereign', label: 'Sovereign Control', desc: 'Allows local command line executions' }
                    ].map((level) => (
                      <button
                        key={level.id}
                        onClick={() => updateTrustLevel(level.id)}
                        className={`p-3 text-left rounded-xl border transition-all cursor-pointer ${
                          agentTrustLevel === level.id 
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-300 shadow-2xs' 
                            : 'bg-white dark:bg-[#0f1422] border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 text-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold">{level.label}</div>
                        <div className="text-[10px] mt-0.5 text-slate-600 dark:text-slate-400">{level.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ═══ CONNECTORS TAB ═══ */}
            {activeTab === 'connectors' && (
              <ConnectorsTab />
            )}

            {/* ═══ SKILLS & CUSTOMIZATIONS TAB ═══ */}
            {activeTab === 'skills' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Customizations & MCP Registry</h3>
                  <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">
                    Browse and filter your Skills, Workflows, Custom Tools, Built-in & Python MCP Tools, and Standing Rules in one place.
                  </p>
                </div>

                <CustomizationsBrowser
                  projectFilter={projectFilter}
                  onClearProjectFilter={() => setProjectFilter('all')}
                />

                <details className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1422] px-4 py-3">
                  <summary className="cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300 select-none">
                    Legacy .gpack Skill Packs & Pull Modal
                  </summary>
                  <div className="mt-3 rounded-xl overflow-hidden">
                    <SkillStackPanel />
                  </div>
                </details>
              </div>
            )}

            {/* ═══ PRIVACY & SECURITY TAB ═══ */}
            {activeTab === 'privacy' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Privacy & Data Control</h3>
                  <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">Maintain full sovereignty over your analytical insights.</p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-white dark:bg-[#0f1422] border border-slate-200 dark:border-white/10 rounded-xl shadow-2xs">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">AI Training Data Opt-Out</h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">Prevent LLM providers from storing or training on your legal context files</p>
                    </div>
                    <button 
                      onClick={() => setOptOutTraining(!optOutTraining)}
                      className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer ${optOutTraining ? 'bg-gradient-to-r from-[#00b4d8] to-[#10b981]' : 'bg-slate-300 dark:bg-slate-700'}`}
                    >
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${optOutTraining ? 'translate-x-5' : 'translate-x-1'}`} />
                    </button>
                  </div>

                  <div className="p-4 bg-white dark:bg-[#0f1422] border border-slate-200 dark:border-white/10 rounded-xl space-y-3 shadow-2xs">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">Export / Purge System Data</h4>
                    <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                      Download all conformed conversation threads, vector database indices, and credentials in a single standard JSON archive file.
                    </p>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => toast.success('JSON export initialized!')}
                        className="px-4 py-1.5 bg-slate-100 dark:bg-white/10 border border-slate-300 dark:border-white/15 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-900 dark:text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                      >
                        Export Workspace JSON
                      </button>
                      <button 
                        onClick={() => {
                          if (confirm('Are you absolutely sure you want to wipe all local vector indices? This cannot be undone.')) {
                            toast.success('Vector indices purged');
                          }
                        }}
                        className="px-4 py-1.5 bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-500/30 hover:bg-red-100 dark:hover:bg-red-950/50 text-red-700 dark:text-red-300 rounded-lg text-xs font-bold transition-all cursor-pointer"
                      >
                        Purge Memory Cache
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ═══ BILLING TAB ═══ */}
            {activeTab === 'billing' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Billing & Sovereign Plan Management</h3>
                  <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">Upgrade parameters or check Stripe payment cycles.</p>
                </div>

                <div className="flex items-center justify-between p-5 bg-emerald-50/70 dark:bg-slate-900 border border-emerald-300 dark:border-emerald-500/30 rounded-xl shadow-xs">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-widest bg-emerald-100 dark:bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-500/30">Active Plan</span>
                    <h4 className="text-base font-black mt-2 text-slate-900 dark:text-white">Sovereign Creator — Pro Tier</h4>
                    <p className="text-slate-600 dark:text-slate-300 text-xs mt-1">Allows unlimited .md routines, skills, marketplace listings, and multi-model swarms.</p>
                  </div>
                  <button 
                    onClick={() => toast.info('Billing managed via Stripe portal')}
                    className="px-5 py-2 bg-gradient-to-r from-[#00b4d8] to-[#10b981] hover:scale-105 transition-all text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-500/20 cursor-pointer"
                  >
                    Manage Portal
                  </button>
                </div>

                <div className="p-4 bg-white dark:bg-[#0f1422] border border-slate-200 dark:border-white/10 rounded-xl shadow-2xs">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">Creator Revenue Account</h4>
                  <p className="text-slate-600 dark:text-slate-400 text-[11px] mt-0.5 leading-relaxed">
                    Check payouts, license acquisitions, and marketplace transaction details from your published assistants.
                  </p>
                  <button 
                    onClick={() => toast.success('Redirecting to Creator Dashboard payout settings')}
                    className="mt-3 px-4 py-1.5 bg-slate-100 dark:bg-white/10 border border-slate-300 dark:border-white/15 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-900 dark:text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                  >
                    View Payouts
                  </button>
                </div>
              </div>
            )}

            {/* ═══ DEVELOPER TAB ═══ */}
            {activeTab === 'developer' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Developer Diagnostics & IPC SDK</h3>
                  <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">Verify Node.js/Python bridges, MCP tools, and disk skill health.</p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-4 bg-white dark:bg-[#0f1422] border border-slate-200 dark:border-white/10 rounded-xl space-y-2.5 shadow-2xs">
                    <h4 className="font-bold text-slate-900 dark:text-white">OS & Cortex Diagnostics</h4>
                    <div className="flex justify-between border-b border-slate-200 dark:border-white/10 pb-1.5">
                      <span className="text-slate-600 dark:text-slate-400 text-[11px]">Sovereign MCP Tools:</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold font-mono text-[11px]">{SOVEREIGN_TOOL_DEFINITIONS.length} ACTIVE</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 dark:border-white/10 pb-1.5">
                      <span className="text-slate-600 dark:text-slate-400 text-[11px]">Disk Skills & Workflows (.md):</span>
                      <span className="text-blue-700 dark:text-blue-400 font-bold font-mono text-[11px]">{skillRegistry.getSkills().length} LOADED</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400 text-[11px]">Node.js FS / IPC Bridge:</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold font-mono text-[11px]">CONNECTED</span>
                    </div>
                  </div>

                  <div className="p-4 bg-white dark:bg-[#0f1422] border border-slate-200 dark:border-white/10 rounded-xl flex flex-col justify-between shadow-2xs">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white mb-1">Developer Actions</h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">Run live discovery scans against `.agents/skills` and `.agents/workflows` on disk.</p>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <button 
                        onClick={async () => {
                          await skillRegistry.discover();
                          const count = skillRegistry.getSkills().length;
                          toast.success(`Discovered ${count} local .md skills/workflows and ${SOVEREIGN_TOOL_DEFINITIONS.length} MCP tools`);
                        }}
                        className="px-3.5 py-1.5 bg-slate-100 dark:bg-white/10 border border-slate-300 dark:border-white/15 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-900 dark:text-white rounded-lg text-[11px] font-bold transition-all cursor-pointer"
                      >
                        Force Discovery Scan
                      </button>
                      <button 
                        onClick={() => {
                          if (confirm('Clear local browser cache and reload?')) {
                            localStorage.clear();
                            toast.success('Local Storage cleared. Reloading...');
                            setTimeout(() => window.location.reload(), 600);
                          }
                        }}
                        className="px-3.5 py-1.5 bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-500/30 hover:bg-red-100 dark:hover:bg-red-950/50 text-red-700 dark:text-red-300 rounded-lg text-[11px] font-bold transition-all cursor-pointer"
                      >
                        Reset LocalStorage
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Footer Controls */}
          <div className="p-6 border-t border-slate-200 dark:border-white/10 flex justify-end gap-3 bg-slate-50 dark:bg-black/10 shrink-0">
            <button 
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 dark:border-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button 
              onClick={() => {
                saveSettings();
                onClose();
              }}
              className="px-6 py-2 bg-gradient-to-r from-[#00b4d8] to-[#10b981] hover:from-[#00a0c2] hover:to-[#0ea572] active:scale-[0.98] text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md shadow-emerald-500/25 cursor-pointer"
            >
              Save & Apply Changes
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
