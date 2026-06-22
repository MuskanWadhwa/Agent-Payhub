import { SubtaskStatus, TaskStatus, ActivityType } from "@prisma/client";
import { taskService } from "../../services/task.service.js";
import { agentService } from "../../services/agent.service.js";
import { runSpecialist } from "../specialists/base.specialist.js";
import { createLogger } from "../../lib/logger.js";
import type { WorkflowStateType, WorkSubtask } from "../graph/state.js";

const log = createLogger("node:execute");

/**
 * EXECUTE node — workflow step 6.
 * Specialist agents perform their assigned subtasks (via Gemini). Dependencies
 * are resolved in topological order so a subtask can build on upstream outputs.
 */
export async function executeNode(
  state: WorkflowStateType
): Promise<Partial<WorkflowStateType>> {
  await taskService.setStatus(state.taskId, TaskStatus.EXECUTING);

  // Map for dependency output lookup, mutated as we go.
  const byId = new Map<string, WorkSubtask>(
    state.subtasks.map((s) => [s.id, { ...s }])
  );

  // Execute in dependency order (simple Kahn-style ordering by index + deps).
  const ordered = orderByDependencies(state.subtasks);

  for (const subId of ordered) {
    const sub = byId.get(subId)!;
    if (!sub.agentId) {
      log.warn("Skipping unassigned subtask", { subtask: sub.id });
      continue;
    }

    const agent = await agentService.getById(sub.agentId);
    if (!agent) continue;

    await taskService.setSubtaskStatus(sub.id, SubtaskStatus.RUNNING);
    await agentService.setStatus(agent.id, "BUSY");

    const dependencies = sub.dependsOn
      .map((depId) => byId.get(depId))
      .filter((d): d is WorkSubtask => Boolean(d?.output))
      .map((d) => ({ title: d.title, output: d.output! }));

    try {
      const result = await runSpecialist({
        agent,
        subtaskTitle: sub.title,
        subtaskDescription: sub.description,
        dependencies,
        originalTask: state.prompt,
      });

      sub.output = result.output;
      await taskService.setSubtaskOutput(sub.id, result.output);
      await taskService.logActivity(
        state.taskId,
        ActivityType.SUBTASK_EXECUTED,
        `${agent.name} completed "${sub.title}"`,
        { subtask: sub.title, agent: agent.name, tokens: result.tokensUsed }
      );
      log.info("Subtask executed", { subtask: sub.id, agent: agent.name });
    } catch (err) {
      log.error("Specialist execution failed", { subtask: sub.id, err: String(err) });
      await taskService.setSubtaskStatus(sub.id, SubtaskStatus.FAILED);
      await taskService.logActivity(
        state.taskId,
        ActivityType.ERROR,
        `Execution failed for "${sub.title}": ${String(err)}`,
        { subtask: sub.title }
      );
    } finally {
      await agentService.setStatus(agent.id, "ACTIVE");
    }

    byId.set(sub.id, sub);
  }

  return { subtasks: Array.from(byId.values()) };
}

/** Returns subtask ids ordered so dependencies precede dependents. */
function orderByDependencies(subtasks: WorkSubtask[]): string[] {
  const result: string[] = [];
  const done = new Set<string>();
  const ids = new Set(subtasks.map((s) => s.id));
  let guard = 0;

  const remaining = [...subtasks].sort((a, b) => a.index - b.index);
  while (remaining.length > 0 && guard < 1000) {
    guard += 1;
    for (let i = 0; i < remaining.length; i += 1) {
      const s = remaining[i]!;
      const depsReady = s.dependsOn
        .filter((d) => ids.has(d))
        .every((d) => done.has(d));
      if (depsReady) {
        result.push(s.id);
        done.add(s.id);
        remaining.splice(i, 1);
        break;
      }
    }
    // Break cycles by forcing the first remaining item.
    if (guard > subtasks.length * 2 && remaining.length > 0) {
      const s = remaining.shift()!;
      result.push(s.id);
      done.add(s.id);
    }
  }
  return result;
}
