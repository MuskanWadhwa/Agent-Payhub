import { ActivityType } from "@prisma/client";
import { taskService } from "../../services/task.service.js";
import { agentService } from "../../services/agent.service.js";
import { reputationService } from "../../services/reputation.service.js";
import { createLogger } from "../../lib/logger.js";
import type { WorkflowStateType } from "../graph/state.js";

const log = createLogger("node:reputation");

/**
 * REPUTATION node — workflow step 9.
 * Applies each validated outcome to the responsible specialist's reputation,
 * updating the DB snapshot and mirroring ERC-8004 feedback on-chain.
 */
export async function reputationNode(
  state: WorkflowStateType
): Promise<Partial<WorkflowStateType>> {
  for (const sub of state.subtasks) {
    if (!sub.agentId || !sub.validation) continue;

    const agent = await agentService.getById(sub.agentId);
    if (!agent) continue;

    const { scoreAfter, txHash } = await reputationService.applyValidationOutcome({
      agent,
      subtaskId: sub.id,
      verdict: sub.validation.verdict,
      score: sub.validation.score,
      reason: `Validation ${sub.validation.verdict} on "${sub.title}"`,
    });

    await taskService.logActivity(
      state.taskId,
      ActivityType.REPUTATION_UPDATED,
      `${agent.name} reputation → ${scoreAfter} (${sub.validation.verdict})`,
      {
        agent: agent.name,
        verdict: sub.validation.verdict,
        scoreAfter,
        txHash,
      }
    );

    log.info("Reputation applied", { agent: agent.name, scoreAfter, txHash });
  }

  return {};
}
