import { z } from "zod";
import { TaskStatus, ActivityType } from "@prisma/client";
import { taskService } from "../../services/task.service.js";
import { agentService } from "../../services/agent.service.js";
import { generateStructured } from "../../gemini/structured.js";
import { recordOnchainValidation } from "../../blockchain/validation.js";
import {
  VALIDATOR_SYSTEM_PROMPT,
  buildValidationPrompt,
} from "../prompts/validator.prompt.js";
import { createLogger } from "../../lib/logger.js";
import type { WorkflowStateType, WorkSubtask } from "../graph/state.js";
import type { ValidationResult } from "../../types/index.js";

const log = createLogger("node:validate");

const ValidationSchema = z.object({
  verdict: z.enum(["PASS", "PARTIAL", "FAIL"]),
  score: z.number().int().min(0).max(100),
  feedback: z.string().min(1),
});

/**
 * VALIDATE node — workflow step 7.
 * The validation agent scores each specialist output. Results gate payment and
 * reputation in the downstream nodes.
 */
export async function validateNode(
  state: WorkflowStateType
): Promise<Partial<WorkflowStateType>> {
  await taskService.setStatus(state.taskId, TaskStatus.VALIDATING);
  const validator = await agentService.getValidator();

  const updated: WorkSubtask[] = [];

  for (const sub of state.subtasks) {
    if (!sub.output) {
      updated.push(sub);
      continue;
    }

    let result: ValidationResult;
    try {
      const parsed = await generateStructured({
        system: VALIDATOR_SYSTEM_PROMPT,
        prompt: buildValidationPrompt({
          subtaskTitle: sub.title,
          subtaskDescription: sub.description,
          output: sub.output,
        }),
        schema: ValidationSchema,
      });
      result = {
        verdict: parsed.verdict,
        score: parsed.score,
        feedback: parsed.feedback,
      };
    } catch (err) {
      log.error("Validation failed", { subtask: sub.id, err: String(err) });
      result = {
        verdict: "FAIL",
        score: 0,
        feedback: `Validation error: ${String(err)}`,
      };
    }

    await taskService.recordValidation(sub.id, validator?.id ?? null, result);

    // ERC-8004: record an independent validation attestation on-chain.
    let validationTx: string | null = null;
    if (sub.agentOnchainId != null && sub.output) {
      validationTx = await recordOnchainValidation({
        subjectAgentOnchainId: sub.agentOnchainId,
        validatorAgentOnchainId: validator?.onchainId ?? 0n,
        score: result.score,
        verdict: result.verdict,
        ref: sub.id,
        output: sub.output,
      });
    }

    await taskService.logActivity(
      state.taskId,
      ActivityType.VALIDATION_RUN,
      `Validation ${result.verdict} (${result.score}/100) for "${sub.title}"`,
      {
        subtask: sub.title,
        verdict: result.verdict,
        score: result.score,
        validator: validator?.name,
        validationTx,
      }
    );

    log.info("Validated subtask", {
      subtask: sub.id,
      verdict: result.verdict,
      score: result.score,
    });

    updated.push({ ...sub, validation: result });
  }

  return { subtasks: updated };
}
