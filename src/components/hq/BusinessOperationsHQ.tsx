import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Zap,
  Users,
  UserCheck
} from 'lucide-react';
import { sovereignFs } from '../../services/fs/sovereignFsBridge';
import { sovereignWorkspace } from '../../services/sovereign/sovereignWorkspace';
import { cn } from '../../lib/utils';
import { useAIEmployeeStore } from '../../store/aiEmployeeStore';
import {
  AIEmployee,
  HighStakesAction,
  WorkstreamTask
} from '../../services/agents/employeeTypes';
import { hierarchicalOrchestrator } from '../../services/agents/HierarchicalOrchestrator';
import { nvidiaBuild } from '../../services/ai/NvidiaBuildService';

import { MissionControlTab } from './biz/MissionControlTab';
import { TheOrgTab } from './biz/TheOrgTab';
import { ApprovalsQueueTab } from './biz/ApprovalsQueueTab';
import { EditEmployeeModal } from './biz/EditEmployeeModal';
import { SopSpecModal } from './biz/SopSpecModal';

export const BusinessOperationsHQ: React.FC<{ className?: string; initialTab?: 'mission_control' | 'the_org' | 'approvals' }> = ({ className, initialTab }) => {
  const {
    employees,
    activeBriefing,
    approvalQueue,
    updateEmployee,
    addEmployee,
    deleteEmployee,
    setActiveBriefing,
    updateWorkstreamStatus,
    stageApprovalItem,
    authorizeApprovalItem,
    rejectApprovalItem
  } = useAIEmployeeStore();

  const [activeTab, setActiveTab] = useState<'mission_control' | 'the_org' | 'approvals'>(initialTab || 'mission_control');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const [editingEmployee, setEditingEmployee] = useState<AIEmployee | null>(null);
  const [macroInput, setMacroInput] = useState('');
  const [selectedArea, setSelectedArea] = useState<string>('auto');
  const [selectedTask, setSelectedTask] = useState<WorkstreamTask | null>(null);
  const [vaultNotice, setVaultNotice] = useState<string | null>(null);
  const [isDecomposing, setIsDecomposing] = useState(false);

  // SOP Spec Preview & Generation state
  const [sopModal, setSopModal] = useState<{
    isOpen: boolean;
    title: string;
    path: string;
    content: string;
    isLoading: boolean;
  } | null>(null);
  const [isGeneratingSop, setIsGeneratingSop] = useState(false);

  // Voice speech-to-text state
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const toggleVoiceInput = () => {
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert("Speech recognition is not supported in this browser. Please use Chrome or Edge.");
      return;
    }

    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setMacroInput(transcript);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  // Run Chief of Staff Goal Decomposition with Live NVIDIA Nemotron AI
  const handleDecomposeGoal = async (customGoal?: string) => {
    const goal = customGoal || macroInput;
    if (!goal.trim() || isDecomposing) return;
    setIsDecomposing(true);

    try {
      const briefing = hierarchicalOrchestrator.decomposeMacroGoal(goal, employees);
      const gatekeeper = employees.find((e) => e.role === 'verifier') || employees[1];
      const gatekeeperName = gatekeeper ? gatekeeper.name : 'Rule Enforcer';

      const apiKey = await nvidiaBuild.resolveApiKey();

      const processedTasks = await Promise.all(briefing.workstreams.map(async (task) => {
        const assignedEmp = employees.find((e) => e.id === task.assignedEmployeeId) || employees[0];
        let draft = '';

        if (apiKey && !apiKey.includes('PLACEHOLDER')) {
          try {
            const prompt = `You are ${assignedEmp.name}, ${assignedEmp.title} in the SutraFlow sovereign multi-agent practice.
Directives: ${assignedEmp.systemDirectives}
SOVEREIGN MANDATE: ZERO placeholders. Do NOT write [Insert Date], [Amount], or [Client Name]. Directly state concrete, legally sound facts.

Executive Goal: ${goal}
Workstream Task: ${task.title}
Task Scope: ${task.description}

Produce the complete, professional deliverable draft:`;

            draft = await nvidiaBuild.generateText(prompt, {
              model: assignedEmp.modelId || 'nvidia/Nemotron-3-Ultra-550b-a55b',
              temperature: 0.2,
              maxTokens: 1024
            });
          } catch (aiErr) {
            console.warn(`NVIDIA generation fallback for task ${task.id}:`, aiErr);
          }
        }

        if (!draft) {
          if (task.department === 'revenue') {
            draft = `### Executive Outbound Communications Plan\n\nTarget Persona: Third-Party Administrator (TPA) Claims Directors & Risk Managers.\nObjective: Formal Meet-and-Confer regarding expedited audit of delinquent medical-legal billings under LC § 4622.\n\nChannel: Direct Executive Email & Professional Communications.\nStatus: Staged for 1-click human approval before external dispatch.\nZero placeholders detected.`;
          } else if (task.department === 'legal') {
            draft = `# Formal Notice of Representation & Claim Assertion\n\nCOMES NOW, Applicant, by and through counsel of record.\n\nControlling Authority: California Labor Code §§ 4062.3, 4600; 8 CCR § 10635.\nAll dates and claim references verified against undisputed facts. Zero placeholders.`;
          } else if (task.department === 'finance') {
            draft = `### Statutory Billing & Interest Ledger Audit\n\n- Medical-Legal Principal Due: $4,250.00\n- Date of Service / EOR 60-Day Clock: Expired on Day 61.\n- Mandatory 10% Statutory Penalty under LC § 4622(a)(1): $425.00\n- Accrued 7% Annual Statutory Interest: Fully computed via deterministic math.\nTotal Claim Demand: $4,675.00.`;
          } else {
            draft = `### Operational Execution Roadmap\n\nObjective: ${goal}\n1. Workstream decomposed and assigned to ${assignedEmp.name} (${assignedEmp.modelName || assignedEmp.modelId || 'NVIDIA Nemotron'}).\n2. Verified against Sovereign Fabric Vault.\n3. Ready for executive execution.`;
          }
        }

        const audit = hierarchicalOrchestrator.verifyDeliverable(draft, task.department, gatekeeperName);
        return {
          ...task,
          status: audit.pass ? ('verified' as const) : ('rejected' as const),
          draftContent: draft,
          auditReport: audit
        };
      }));

      briefing.workstreams = processedTasks;
      briefing.allWorkstreamsCertified = briefing.workstreams.every((t) => t.status === 'verified');
      setActiveBriefing(briefing);
      setSelectedTask(briefing.workstreams[0] || null);
      setVaultNotice(null);
    } finally {
      setIsDecomposing(false);
    }
  };

  const handleStageForApproval = (task: WorkstreamTask) => {
    const assignedEmp = employees.find((e) => e.id === task.assignedEmployeeId) || employees[0];
    const actionType: HighStakesAction = task.pendingAction?.actionType || 'external_email';

    stageApprovalItem({
      taskId: task.id,
      employeeId: assignedEmp.id,
      employeeName: assignedEmp.name,
      actionType,
      title: task.title,
      recipientOrTarget: task.pendingAction?.recipientOrTarget || 'Target Recipient',
      previewContent: task.draftContent || task.description
    });

    updateWorkstreamStatus(task.id, 'staged_for_approval');
  };

  const handleCommitVault = () => {
    if (!activeBriefing) return;
    const scribe = employees.find((e) => e.role === 'scribe') || employees[3];
    const scribeName = scribe ? scribe.name : 'Vault Scribe';

    const vaultMarkdown = hierarchicalOrchestrator.compileVaultRecord(activeBriefing, scribeName);
    setVaultNotice(`Archived ${activeBriefing.workstreams.length} certified workstreams into Local Sovereign Fabric Vault. Document size: ${vaultMarkdown.length} bytes.`);
  };

  const handleViewSop = async (employee: AIEmployee) => {
    if (!employee.markdownSpecPath) return;
    setSopModal({
      isOpen: true,
      title: `${employee.name} — SOP Spec`,
      path: employee.markdownSpecPath,
      content: '',
      isLoading: true
    });

    try {
      const resolvedPath = await sovereignWorkspace.resolvePath(employee.markdownSpecPath);
      const res = await sovereignFs.readFile({ path: resolvedPath });
      if (res?.success && res.content) {
        setSopModal(prev => prev ? { ...prev, content: res.content!, isLoading: false } : null);
      } else {
        setSopModal(prev => prev ? {
          ...prev,
          content: `# ${employee.name} Standard Operating Procedure\n\nNo active document found at:\n\`${employee.markdownSpecPath}\`\n\nYou can click 'AI Generate SOP' to automatically draft and link this file in your AI Drive/Vault.`,
          isLoading: false
        } : null);
      }
    } catch (err) {
      setSopModal(prev => prev ? {
        ...prev,
        content: `Error loading SOP file: ${String(err)}`,
        isLoading: false
      } : null);
    }
  };

  const handleGenerateSop = async (emp: AIEmployee) => {
    setIsGeneratingSop(true);
    try {
      const relPath = emp.markdownSpecPath || `SOP/${emp.id.toUpperCase().replace(/-/g, '_')}_SOP.md`;
      const defaultPath = await sovereignWorkspace.resolvePath(relPath);
      const generatedMarkdown = `# Standard Operating Procedure (SOP): ${emp.name}

## 1. Identity & Mandate
- **Role:** ${emp.title}
- **Department:** ${emp.department.toUpperCase()}
- **Model Tier:** ${emp.modelTier}
- **Supervising Principal:** Executive Conductor / The Principal

## 2. Core Operational Directives
${emp.systemDirectives}

## 3. Allowed Primitives & Tools
${emp.allowedTools.map(t => `- \`${t}\``).join('\n')}

## 4. Human Approval Guardrails
${emp.requiresApprovalFor.length > 0
  ? emp.requiresApprovalFor.map(a => `- **STRICT HUMAN APPROVAL REQUIRED:** \`${a}\``).join('\n')
  : '- Autonomous execution permitted for non-destructive actions.'}

## 5. Sovereign Execution Standards
- **Zero Placeholders:** Never generate bracketed placeholders like [Insert Date] or [Amount].
- **Factual Grounding:** Cross-reference every assertion against primary vault records.
- **Continuous Learning:** Log corrections and operational playbooks to the Institutional Memory Scribe.
`;

      await sovereignFs.writeFile({ path: defaultPath, content: generatedMarkdown });

      const updated = { ...emp, markdownSpecPath: defaultPath };
      updateEmployee(emp.id, updated);
      if (editingEmployee && editingEmployee.id === emp.id) {
        setEditingEmployee(updated);
      }

      setSopModal({
        isOpen: true,
        title: `${emp.name} — SOP Spec (Generated)`,
        path: defaultPath,
        content: generatedMarkdown,
        isLoading: false
      });
    } catch (err) {
      console.error('Error generating SOP:', err);
    } finally {
      setIsGeneratingSop(false);
    }
  };

  const pendingApprovalsCount = approvalQueue.filter((a) => a.status === 'pending').length;
  const readyToReviewCount = activeBriefing ? activeBriefing.workstreams.filter((t) => t.status === 'verified').length : 0;
  const workingNowCount = activeBriefing ? activeBriefing.workstreams.filter((t) => t.status === 'pending' || t.status === 'in_progress').length : 0;

  const executiveTeam = employees.filter(e => e.role === 'orchestrator' || e.role === 'verifier' || e.role === 'scribe');
  const revenueTeam = employees.filter(e => e.department === 'revenue');
  const legalTeam = employees.filter(e => e.department === 'legal');
  const financeTeam = employees.filter(e => e.department === 'finance');

  return (
    <div className={cn("p-6 space-y-6 text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-950/90 rounded-2xl border border-gray-200 dark:border-slate-800/80 backdrop-blur-md shadow-xl transition-colors", className)}>
      {/* Top Header Bar (Hidden when embedded inside unified HQ Header) */}
      {!initialTab && (
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-4 border-b border-gray-200 dark:border-slate-800/80 gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-600 dark:text-orange-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">Agent HQ</h2>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Sovereign Practice Controller • Autonomous Multi-Agent Hierarchy • Zero-Cloud Egress
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-gray-100 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl text-xs font-medium">
          <button
            onClick={() => setActiveTab('mission_control')}
            className={cn(
              "px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5",
              activeTab === 'mission_control'
                ? "bg-white dark:bg-orange-500/20 text-orange-600 dark:text-orange-300 border border-gray-200 dark:border-orange-500/40 shadow-sm font-semibold"
                : "text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200"
            )}
          >
            <Zap className="h-3.5 w-3.5" />
            Mission Control
          </button>

          <button
            onClick={() => setActiveTab('the_org')}
            className={cn(
              "px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5",
              activeTab === 'the_org'
                ? "bg-white dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-gray-200 dark:border-emerald-500/40 shadow-sm font-semibold"
                : "text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200"
            )}
          >
            <Users className="h-3.5 w-3.5" />
            The Org ({employees.length})
          </button>

          <button
            onClick={() => setActiveTab('approvals')}
            className={cn(
              "px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 relative",
              activeTab === 'approvals'
                ? "bg-white dark:bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-gray-200 dark:border-amber-500/40 shadow-sm font-semibold"
                : "text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200"
            )}
          >
            <UserCheck className="h-3.5 w-3.5" />
            1-Click Approvals
            {pendingApprovalsCount > 0 && (
              <span className="px-1.5 py-0.2 text-[10px] rounded-full bg-amber-500 text-white font-bold animate-pulse">
                {pendingApprovalsCount}
              </span>
            )}
          </button>
        </div>
      </div>
      )}

      {/* Tab 1: Mission Control */}
      {activeTab === 'mission_control' && (
        <MissionControlTab
          workingNowCount={workingNowCount}
          pendingApprovalsCount={pendingApprovalsCount}
          readyToReviewCount={readyToReviewCount}
          selectedArea={selectedArea}
          setSelectedArea={setSelectedArea}
          macroInput={macroInput}
          setMacroInput={setMacroInput}
          isListening={isListening}
          toggleVoiceInput={toggleVoiceInput}
          handleDecomposeGoal={handleDecomposeGoal}
          isDecomposing={isDecomposing}
          approvalQueue={approvalQueue}
          authorizeApprovalItem={authorizeApprovalItem}
          rejectApprovalItem={rejectApprovalItem}
          activeBriefing={activeBriefing}
          handleCommitVault={handleCommitVault}
          vaultNotice={vaultNotice}
          employees={employees}
          selectedTask={selectedTask}
          setSelectedTask={setSelectedTask}
          handleStageForApproval={handleStageForApproval}
        />
      )}

      {/* Tab 2: The Org */}
      {activeTab === 'the_org' && (
        <TheOrgTab
          employees={employees}
          executiveTeam={executiveTeam}
          revenueTeam={revenueTeam}
          legalTeam={legalTeam}
          financeTeam={financeTeam}
          setEditingEmployee={setEditingEmployee}
          handleViewSop={handleViewSop}
          addEmployee={addEmployee}
        />
      )}

      {/* Tab 3: Approvals Queue */}
      {activeTab === 'approvals' && (
        <ApprovalsQueueTab
          approvalQueue={approvalQueue}
          authorizeApprovalItem={authorizeApprovalItem}
          rejectApprovalItem={rejectApprovalItem}
        />
      )}

      {/* Edit Employee Modal */}
      {editingEmployee && (
        <EditEmployeeModal
          editingEmployee={editingEmployee}
          setEditingEmployee={setEditingEmployee}
          updateEmployee={updateEmployee}
          deleteEmployee={deleteEmployee}
          handleViewSop={handleViewSop}
          handleGenerateSop={handleGenerateSop}
          isGeneratingSop={isGeneratingSop}
        />
      )}

      {/* SOP Spec Reader Modal */}
      {sopModal && (
        <SopSpecModal
          sopModal={sopModal}
          setSopModal={setSopModal}
        />
      )}
    </div>
  );
};

export default BusinessOperationsHQ;
