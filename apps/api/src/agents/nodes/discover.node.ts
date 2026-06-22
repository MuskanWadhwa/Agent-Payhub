import { TaskStatus, ActivityType } from "@prisma/client";
import { taskService } from "../../services/task.service.js";
import { agentService } from "../../services/agent.service.js";
import { createLogger } from "../../lib/logger.js";
import type { WorkflowStateType, WorkSubtask } from "../graph/state.js";

const log = createLogger("node:discover");

/**
 * DISCOVER node — workflow steps 4 & 5.
 * For each subtask the lead agent discovers specialist candidates from the
 * registry and selects the best one by composite skill + ERC-8004 reputation
 * score. Discovery snapshots and assignments are persisted.
 */
export async function discoverNode(
  state: WorkflowStateType
): Promise<Partial<WorkflowStateType>> {
  await taskService.setStatus(state.taskId, TaskStatus.DISCOVERING);

  const updated: WorkSubtask[] = [];

  for (const sub of state.subtasks) {
    const matches = await agentService.discoverForSkills(sub.requiredSkills, {
      limit: 5,
    });

    if (matches.length === 0) {
      log.warn("No specialists discovered", { subtask: sub.id });
      updated.push(sub);
      continue;
    }

    const selected = matches[0]!; // ranked desc by matchScore

    await taskService.recordDiscovery(
      state.taskId,
      matches.map((m) => ({
        agentId: m.agent.id,
        selected: m.agent.id === selected.agent.id,
        matchScore: m.matchScore,
        reason: m.reason,
      }))
    );

    await taskService.logActivity(
      state.taskId,
      ActivityType.AGENT_DISCOVERED,
      `Discovered ${matches.length} candidate(s) for "${sub.title}"`,
      {
        subtask: sub.title,
        candidates: matches.map((m) => ({
          agent: m.agent.name,
          matchScore: m.matchScore,
        })),
      }
    );

    await taskService.assignSubtask(
      sub.id,
      selected.agent.id,
      selected.agent.pricePerTask
    );

    await taskService.logActivity(
      state.taskId,
      ActivityType.AGENT_SELECTED,
      `Selected ${selected.agent.name} for "${sub.title}" (match ${selected.matchScore})`,
      {
        subtask: sub.title,
        agent: selected.agent.name,
        matchScore: selected.matchScore,
        reputation: await agentService.effectiveReputation(selected.agent),
      }
    );

    updated.push({
      ...sub,
      agentId: selected.agent.id,
      agentOnchainId: selected.agent.onchainId,
      price: selected.agent.pricePerTask,
    });
  }

  return { subtasks: updated };
}
