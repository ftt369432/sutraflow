import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Building2, Check, CheckCircle2, Clock, Copy, Cpu, Download, Mail, Sparkles, TrendingUp, X, Zap
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/Button';
import { supabase } from '../../services/supabase/supabaseClient';

const TEAM_SIZES = ['1–5', '6–25', '26–100', '100+'] as const;
const INDUSTRIES = [
  'Agency / Consulting', 'Legal / Law Firm', 'Healthcare / Med-Legal',
  'Real Estate / Finance', 'E-Commerce / Logistics', 'Construction / Field Ops', 'Other'
] as const;
const BOTTLENECKS = [
  'Inbox & Client Intake', 'Document / Contract Drafting', 'SOP & Back-Office Ops',
  'CRM & Lead Follow-Up', 'Compliance & Audit', 'Custom Local GPU Deployment'
] as const;
const INFRA_OPTIONS = [
  'Auto-Layered Hybrid (Recommended)',
  '100% On-Prem Local GPU (RTX 4090 / Air-Gapped)',
  'Managed Sovereign Cloud'
] as const;
const WEEKLY_HOURS_OPTIONS = [
  { label: '10h', hours: 10 }, { label: '25h', hours: 25 },
  { label: '50h', hours: 50 }, { label: '100h+', hours: 110 }
] as const;

const INDUSTRY_HOURLY_RATE: Record<string, number> = {
  'Agency / Consulting': 95, 'Legal / Law Firm': 145, 'Healthcare / Med-Legal': 125,
  'Real Estate / Finance': 115, 'E-Commerce / Logistics': 75, 'Construction / Field Ops': 85, Other: 85
};

const STORAGE_KEY = 'sutraflow_agentification_leads';

export interface AgentificationLeadRecord {
  id: string;
  createdAt: string;
  fullName: string;
  workEmail: string;
  companyName: string;
  teamSize: string;
  industry: string;
  bottlenecks: string[];
  infrastructure: string;
  weeklyHoursLabel: string;
  projectedAnnualHoursSaved: number;
  projectedAnnualDollarRoi: number;
  briefMarkdown: string;
}

interface BusinessAgentificationIntakeProps {
  isModal?: boolean;
  onClose?: () => void;
}

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-900/90 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export const BusinessAgentificationIntake: React.FC<BusinessAgentificationIntakeProps> = ({
  isModal = false,
  onClose
}) => {
  const [fullName, setFullName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [teamSize, setTeamSize] = useState<string>('6–25');
  const [industry, setIndustry] = useState<string>('Agency / Consulting');
  const [bottlenecks, setBottlenecks] = useState<string[]>(['Inbox & Client Intake', 'SOP & Back-Office Ops']);
  const [infrastructure, setInfrastructure] = useState<string>('Auto-Layered Hybrid (Recommended)');
  const [weeklyHoursLabel, setWeeklyHoursLabel] = useState<string>('25h');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<AgentificationLeadRecord | null>(null);
  const [copied, setCopied] = useState(false);

  const toggleBottleneck = (item: string) => {
    setBottlenecks((prev) =>
      prev.includes(item) ? (prev.length > 1 ? prev.filter((b) => b !== item) : prev) : [...prev, item]
    );
  };

  const roiMetrics = useMemo(() => {
    const selectedHours = WEEKLY_HOURS_OPTIONS.find((o) => o.label === weeklyHoursLabel)?.hours ?? 25;
    const teamFactor = teamSize === '1–5' ? 1 : teamSize === '6–25' ? 1.25 : teamSize === '26–100' ? 1.55 : 1.9;
    const captureRate = Math.min(0.86, 0.72 + bottlenecks.length * 0.025);
    const annualHoursSaved = Math.round(selectedHours * 52 * captureRate * teamFactor);
    const hourlyValue = INDUSTRY_HOURLY_RATE[industry] ?? 85;
    const annualDollarRoi = Math.round((annualHoursSaved * hourlyValue) / 100) * 100;
    return { annualHoursSaved, annualDollarRoi, hourlyValue, captureRate };
  }, [weeklyHoursLabel, teamSize, bottlenecks.length, industry]);

  const buildBriefMarkdown = () => {
    const recommendedTopology = infrastructure.includes('On-Prem')
      ? 'Tier 1 Dedicated On-Prem RTX 4090 Node (vLLM / Ollama, Zero Cloud Egress) + Local MCP Vault'
      : infrastructure.includes('Hybrid')
        ? '3-Tier Auto-Detecting GPU Layering (Local RTX/Ollama Zero-PHI Kernel + Nebius/Frontier Cloud Burst)'
        : 'Managed Sovereign Cloud Enclave + Encrypted MCP Tool Connectors';

    return [
      `# SUTRAFLOW AI AGENTIFICATION & ROI BRIEF`,
      `Prepared For: ${fullName} (${companyName})`,
      `Contact: ${workEmail} | Team Size: ${teamSize} | Sector: ${industry}`,
      `Generated: ${new Date().toLocaleDateString()}`,
      ``,
      `## 1. Projected Operational ROI`,
      `- Current Weekly Bottleneck Load: ${weeklyHoursLabel}/week`,
      `- Projected Time Reclaimed: ~${roiMetrics.annualHoursSaved.toLocaleString()} hours/year (${Math.round(roiMetrics.captureRate * 100)}% autonomous execution)`,
      `- Estimated Annual Value Unlocked: $${roiMetrics.annualDollarRoi.toLocaleString()}/year (@ $${roiMetrics.hourlyValue}/hr blended operational cost)`,
      ``,
      `## 2. Targeted Autonomous Agent Modules`,
      ...bottlenecks.map((b, i) => `${i + 1}. ${b} -> Dedicated ReAct AI Employee + Deterministic Verification Gate`),
      ``,
      `## 3. Recommended Compute & Security Architecture`,
      `- Preference: ${infrastructure}`,
      `- Blueprint: ${recommendedTopology}`,
      `- Next Step: Launch SutraFlow Universal Workbench (/workbench) or dispatch directly to SutraFlow Engineering (contact@sutraflow.us).`
    ].join('\n');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !workEmail.trim() || !companyName.trim()) {
      toast.error('Please enter your name, work email, and company name.');
      return;
    }

    setIsSubmitting(true);
    const briefMarkdown = buildBriefMarkdown();
    const record: AgentificationLeadRecord = {
      id: `lead_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      fullName: fullName.trim(),
      workEmail: workEmail.trim(),
      companyName: companyName.trim(),
      teamSize,
      industry,
      bottlenecks,
      infrastructure,
      weeklyHoursLabel,
      projectedAnnualHoursSaved: roiMetrics.annualHoursSaved,
      projectedAnnualDollarRoi: roiMetrics.annualDollarRoi,
      briefMarkdown
    };

    try {
      const existingRaw = localStorage.getItem(STORAGE_KEY);
      const existing: AgentificationLeadRecord[] = existingRaw ? JSON.parse(existingRaw) : [];
      localStorage.setItem(STORAGE_KEY, JSON.stringify([record, ...existing]));
    } catch {
      // Storage quota fallback
    }

    try {
      await supabase.from('agentification_leads').insert([{
        full_name: record.fullName,
        work_email: record.workEmail,
        company_name: record.companyName,
        team_size: record.teamSize,
        industry: record.industry,
        bottlenecks: record.bottlenecks,
        infrastructure_preference: record.infrastructure,
        weekly_manual_hours: record.weeklyHoursLabel,
        projected_annual_hours_saved: record.projectedAnnualHoursSaved,
        projected_annual_roi_usd: record.projectedAnnualDollarRoi,
        brief_markdown: record.briefMarkdown,
        created_at: record.createdAt
      }]);
    } catch {
      // Offline / air-gapped resilience: already persisted to localStorage
    }

    setIsSubmitting(false);
    setSubmittedRecord(record);
    toast.success('Instant AI Architecture & ROI Brief generated!');
  };

  const handleCopyBrief = async () => {
    if (!submittedRecord) return;
    try {
      await navigator.clipboard.writeText(submittedRecord.briefMarkdown);
      setCopied(true);
      toast.success('Architecture brief copied to clipboard');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('Unable to copy automatically — please select and copy the text.');
    }
  };

  const handleDownloadBrief = () => {
    if (!submittedRecord) return;
    const blob = new Blob([submittedRecord.briefMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeCompany = submittedRecord.companyName.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    a.href = url;
    a.download = `sutraflow-ai-brief-${safeCompany || 'audit'}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Downloaded AI Agentification Brief (.md)');
  };

  const mailtoHref = useMemo(() => {
    if (!submittedRecord) return 'mailto:contact@sutraflow.us';
    const subject = encodeURIComponent(
      `[Agentify Audit] ${submittedRecord.companyName} — $${submittedRecord.projectedAnnualDollarRoi.toLocaleString()}/yr Projected ROI`
    );
    return `mailto:contact@sutraflow.us?subject=${subject}&body=${encodeURIComponent(submittedRecord.briefMarkdown)}`;
  }, [submittedRecord]);

  const cardContent = (
    <div
      id={isModal ? undefined : 'agentify-intake'}
      className="w-full max-w-5xl mx-auto rounded-3xl bg-white dark:bg-[#090d1f] border border-gray-200 dark:border-blue-500/25 shadow-2xl shadow-blue-500/10 overflow-hidden scroll-mt-28"
    >
      <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-cyan-400 to-emerald-500" />
      <div className="p-6 sm:p-8 md:p-10">
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-cyan-300 text-[11px] font-black uppercase tracking-widest mb-3">
              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
              Zero-Bottleneck Onboarding · Instant Architecture Blueprint
            </div>
            <h3 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-gray-900 dark:text-white">
              Agentify Your Business —{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-cyan-500 to-emerald-500">
                Free AI Architecture & ROI Audit
              </span>
            </h3>
            <p className="text-sm sm:text-base text-gray-600 dark:text-slate-300 mt-2 max-w-3xl">
              Configure your workflows in 30 seconds to calculate live annual savings, generate a custom autonomous swarm blueprint, and launch immediately.
            </p>
          </div>
          {isModal && onClose && (
            <button type="button" onClick={onClose} aria-label="Close modal" className="p-2 rounded-xl bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Live ROI Telemetry Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-50/90 via-cyan-50/60 to-emerald-50/70 dark:from-blue-950/50 dark:via-slate-900/80 dark:to-emerald-950/40 border border-blue-200/80 dark:border-cyan-500/20 mb-8">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600/15 text-blue-600 dark:text-cyan-400"><Clock className="w-5 h-5" /></div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">Projected Hours Saved / Yr</div>
              <div className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white">{roiMetrics.annualHoursSaved.toLocaleString()} hrs</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-600/15 text-emerald-600 dark:text-emerald-400"><TrendingUp className="w-5 h-5" /></div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">Estimated Annual ROI</div>
              <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">${roiMetrics.annualDollarRoi.toLocaleString()}/yr</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-600/15 text-cyan-600 dark:text-cyan-300"><Cpu className="w-5 h-5" /></div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">Autonomous Coverage</div>
              <div className="text-sm font-black text-gray-900 dark:text-white">{Math.round(roiMetrics.captureRate * 100)}% Workflow Offload</div>
            </div>
          </div>
        </div>

        {submittedRecord ? (
          <div className="space-y-6">
            <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-base font-black text-gray-900 dark:text-white">Your Instant AI Agentification Brief is Ready</h4>
                  <p className="text-xs text-gray-600 dark:text-slate-300 mt-0.5">
                    Saved locally & queued for {submittedRecord.companyName}. Dispatch to engineering (`contact@sutraflow.us`) or launch the live Universal Workbench.
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setSubmittedRecord(null)} className="text-xs font-bold text-blue-600 dark:text-cyan-400 hover:underline shrink-0">
                Edit Parameters
              </button>
            </div>

            <pre className="p-5 rounded-2xl bg-gray-900 text-slate-100 text-xs leading-relaxed overflow-x-auto border border-white/10 font-mono whitespace-pre-wrap">
              {submittedRecord.briefMarkdown}
            </pre>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <a href={mailtoHref} className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black shadow-lg shadow-blue-500/25 transition-all">
                <Mail className="w-4 h-4 shrink-0" /> Send Direct to Engineering
              </a>
              <Link to="/workbench" onClick={onClose} className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-lg shadow-emerald-500/25 transition-all">
                <Zap className="w-4 h-4 shrink-0" /> Launch Live Workbench
              </Link>
              <button type="button" onClick={handleCopyBrief} className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-white/10 dark:hover:bg-white/15 text-gray-900 dark:text-white text-xs font-bold border border-gray-200 dark:border-white/10 transition-all">
                {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied Brief!' : 'Copy Brief Text'}
              </button>
              <button type="button" onClick={handleDownloadBrief} className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-white/10 dark:hover:bg-white/15 text-gray-900 dark:text-white text-xs font-bold border border-gray-200 dark:border-white/10 transition-all">
                <Download className="w-4 h-4" /> Download Brief (.md)
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">Full Name *</label>
                <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Alex Rivera" className={INPUT_CLASS} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">Work Email *</label>
                <input type="email" required value={workEmail} onChange={(e) => setWorkEmail(e.target.value)} placeholder="alex@company.com" className={INPUT_CLASS} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">Company / Firm Name *</label>
                <input type="text" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Apex Operations LLC" className={INPUT_CLASS} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">Industry Vertical</label>
                <select value={industry} onChange={(e) => setIndustry(e.target.value)} className={INPUT_CLASS}>
                  {INDUSTRIES.map((ind) => <option key={ind} value={ind}>{ind}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">Team Size</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {TEAM_SIZES.map((size) => (
                    <button key={size} type="button" onClick={() => setTeamSize(size)} className={`py-2 rounded-xl text-xs font-bold border transition-all ${teamSize === size ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20' : 'bg-gray-50 dark:bg-slate-900/70 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-white/10 hover:border-blue-400'}`}>
                      {size}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">Est. Weekly Manual Hours</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {WEEKLY_HOURS_OPTIONS.map((opt) => (
                    <button key={opt.label} type="button" onClick={() => setWeeklyHoursLabel(opt.label)} className={`py-2 rounded-xl text-xs font-bold border transition-all ${weeklyHoursLabel === opt.label ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20' : 'bg-gray-50 dark:bg-slate-900/70 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-white/10 hover:border-emerald-400'}`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-2">Primary Workflow Bottlenecks (Select all that apply)</label>
              <div className="flex flex-wrap gap-2">
                {BOTTLENECKS.map((item) => {
                  const active = bottlenecks.includes(item);
                  return (
                    <button key={item} type="button" onClick={() => toggleBottleneck(item)} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${active ? 'bg-blue-600/10 dark:bg-blue-500/20 text-blue-700 dark:text-cyan-300 border-blue-500/50 shadow-sm' : 'bg-gray-50 dark:bg-slate-900/60 text-gray-600 dark:text-slate-400 border-gray-200 dark:border-white/10 hover:border-blue-400/40'}`}>
                      {active && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />} {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-2">Infrastructure & Compute Layering Preference</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {INFRA_OPTIONS.map((opt) => {
                  const active = infrastructure === opt;
                  return (
                    <button key={opt} type="button" onClick={() => setInfrastructure(opt)} className={`p-3 rounded-xl text-left text-xs font-bold border transition-all flex items-center gap-2.5 ${active ? 'bg-blue-600/10 dark:bg-cyan-500/15 text-blue-800 dark:text-white border-blue-500 dark:border-cyan-400 shadow-sm' : 'bg-gray-50 dark:bg-slate-900/60 text-gray-700 dark:text-slate-300 border-gray-200 dark:border-white/10 hover:border-blue-400/40'}`}>
                      <Building2 className={`w-4 h-4 shrink-0 ${active ? 'text-blue-600 dark:text-cyan-400' : 'text-gray-400'}`} /> <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-black rounded-2xl px-8 py-6 text-sm shadow-xl shadow-blue-500/25 flex items-center justify-center gap-2">
                {isSubmitting ? 'Generating Blueprint...' : 'Generate Instant AI Architecture & ROI Audit'} <ArrowRight className="w-4 h-4" />
              </Button>
              <Link to="/workbench" onClick={onClose} className="text-xs font-bold text-gray-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-cyan-400 transition-colors flex items-center gap-1.5">
                Or skip straight to Live Universal Workbench <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  if (!isModal) return cardContent;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md overflow-y-auto">
      <div className="my-8 w-full max-w-5xl">{cardContent}</div>
    </div>
  );
};

export default BusinessAgentificationIntake;
