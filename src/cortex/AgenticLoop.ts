/**
 * 🔄 The Universal Sovereign Agentic Loop
 * Think → Check → Act → Reflect & Verify → Self-Correct
 *
 * Runs up to configurable `maxIterations` (default 15). Each iteration:
 * 1. Soul decides what to do (Intention) with runtime environment & GPU layer telemetry
 * 2. Guardrails check the intention
 * 3. SkillExecutor executes it
 * 4. CognitiveReflector + Domain VerificationHooks evaluate the result
 * 5. If unsatisfied or verification fails, loop again with corrective feedback
 */

import { soul } from './Soul';
import { Guardrails, SafetyLevel } from './Guardrails';
import { skillExecutor } from './SkillExecutor';
import { cognitiveReflector } from './CognitiveReflector';
import { hardwareLayerDetector } from '../services/ai/HardwareLayerDetector';

const DEFAULT_MAX_ITERATIONS = 15;

export type VerificationHook = (ctx: {
  intention: any;
  result: any;
  userMessage: string;
  domainPack?: string;
}) => Promise<{ passed: boolean; feedback?: string }>;

const verificationHooks = new Map<string, VerificationHook>();

export function registerVerificationHook(id: string, hook: VerificationHook): void {
  verificationHooks.set(id, hook);
}

export function unregisterVerificationHook(id: string): void {
  verificationHooks.delete(id);
}

export interface AgenticLoopOptions {
  maxIterations?: number;
  domainPack?: string;
}

export interface AgenticStep {
  iteration: number;
  phase: 'think' | 'act' | 'reflect' | 'blocked' | 'error';
  intention?: any;
  result?: any;
  reflection?: any;
  reason?: string;
  error?: string;
}

export interface AgenticResult {
  steps: AgenticStep[];
  finalResult: any;
  iterationsUsed: number;
}

export async function processUserRequestAgentic(
  userMessage: string,
  missionId?: string,
  onStepUpdate?: (step: AgenticStep) => void,
  options?: AgenticLoopOptions
): Promise<AgenticResult> {
  const maxIterations = Math.max(1, options?.maxIterations ?? DEFAULT_MAX_ITERATIONS);
  const isElectron =
    typeof window !== 'undefined' && Boolean((window as any).electronBridge?.isElectron);
  const environment: 'electron' | 'browser' = isElectron ? 'electron' : 'browser';

  const activeDomainPack =
    options?.domainPack ||
    (typeof localStorage !== 'undefined'
      ? localStorage.getItem('sutraflow_domain_pack') || undefined
      : undefined);

  const hwStatus = await hardwareLayerDetector.detect();

  const steps: AgenticStep[] = [];
  let context: any = {
    lastUserMessage: userMessage,
    missionId,
    timestamp: Date.now(),
    environment,
    domainPack: activeDomainPack,
    hardwareLayer: {
      activeLayer: hwStatus.activeLayer,
      layerMode: hwStatus.layerMode,
      hasLocalGpu: hwStatus.hasLocalGpu,
      isLocalDaemonOnline: hwStatus.isLocalDaemonOnline,
      gpuName: hwStatus.gpuName,
      vendor: hwStatus.vendor,
      activeDaemon: hwStatus.activeDaemon,
      activeEndpoint: hwStatus.activeEndpoint,
      recommendedModel: hwStatus.recommendedReasoningModel
    }
  };
  let finalResult: any = null;

  for (let i = 0; i < maxIterations; i++) {
    // 1. THINK — Soul decides
    const intention = await soul.decide(context);
    if (!intention || intention.action === 'IDLE') break;

    steps.push({ iteration: i + 1, phase: 'think', intention });
    onStepUpdate?.({ iteration: i + 1, phase: 'think', intention });

    // 2. CHECK — Guardrails validate payload & action permissions
    if (intention.action !== 'THINK') {
      const inputPolicy = Guardrails.scanInput(JSON.stringify(intention.payload ?? {}));
      const actionPolicy = Guardrails.check(intention.action, intention.payload ?? {});
      const blockedPolicy =
        inputPolicy.level === SafetyLevel.FORBIDDEN
          ? inputPolicy
          : actionPolicy.level === SafetyLevel.FORBIDDEN
            ? actionPolicy
            : null;

      if (blockedPolicy) {
        steps.push({ iteration: i + 1, phase: 'blocked', reason: blockedPolicy.reason });
        onStepUpdate?.({ iteration: i + 1, phase: 'blocked', reason: blockedPolicy.reason });
        break;
      }
    }

    // 3. ACT — Execute the intention
    let result: any;
    try {
      if (intention.action === 'THINK') {
        result = { thought: intention.reasoning };
      } else {
        result = await skillExecutor.execute(intention);
      }
      steps.push({ iteration: i + 1, phase: 'act', result });
      onStepUpdate?.({ iteration: i + 1, phase: 'act', result });
    } catch (error: any) {
      steps.push({ iteration: i + 1, phase: 'error', error: error.message });
      onStepUpdate?.({ iteration: i + 1, phase: 'error', error: error.message });

      // Feed error back into context for self-correction
      context.lastUserMessage = `Previous action "${intention.action}" failed with error: ${error.message}. Try a different approach.`;
      continue; // Self-correct on next iteration
    }

    // 4. REFLECT — CognitiveReflector + Domain VerificationHooks evaluate
    const reflection: any = await cognitiveReflector.reflect(intention, [
      `Result: ${JSON.stringify(result)}`,
      `Original goal: ${userMessage}`
    ]);

    const failedHooks: Array<{ id: string; feedback: string }> = [];
    for (const [hookId, hook] of verificationHooks.entries()) {
      try {
        const hookOutcome = await hook({
          intention,
          result,
          userMessage,
          domainPack: activeDomainPack
        });
        if (hookOutcome.passed === false) {
          failedHooks.push({
            id: hookId,
            feedback: hookOutcome.feedback || `Verification hook "${hookId}" did not pass.`
          });
        }
      } catch (hookErr: any) {
        failedHooks.push({
          id: hookId,
          feedback: `Verification hook "${hookId}" raised an error: ${hookErr?.message || String(hookErr)}`
        });
      }
    }

    if (failedHooks.length > 0) {
      reflection.verificationPassed = false;
      reflection.verificationFeedback = failedHooks.map(h => `[${h.id}] ${h.feedback}`).join(' | ');
    } else {
      reflection.verificationPassed = true;
    }

    steps.push({ iteration: i + 1, phase: 'reflect', reflection });
    onStepUpdate?.({ iteration: i + 1, phase: 'reflect', reflection });

    if (failedHooks.length > 0) {
      const combinedFeedback = failedHooks.map(h => `[${h.id}] ${h.feedback}`).join(' ');
      context.lastUserMessage = `Continue working on: "${userMessage}". Previous step result: ${JSON.stringify(result)}. Verification failed — self-correct the following issues: ${combinedFeedback}`;
      continue;
    }

    if (reflection.goalCompleted) {
      finalResult = result;
      break; // Goal achieved and verified!
    }

    // Feed reflection back for next iteration
    context.lastUserMessage = `Continue working on: "${userMessage}". Previous step result: ${JSON.stringify(result)}. Reflector says: ${reflection.critique || reflection.reflection || 'Continue toward goal completion.'}`;
  }

  return { steps, finalResult, iterationsUsed: steps.length };
}
