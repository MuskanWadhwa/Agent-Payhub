import { z } from "zod";
import { TaskStatus, ActivityType } from "@prisma/client";
import { taskService } from "../../services/task.service.js";
import { agentService } from "../../services/agent.service.js";
import { generateStructured } from "../../gemini/structured.js";
import {
  LEAD_SYSTEM_PROMPT,
  buildDecompositionPrompt,
} from "../prompts/lead.prompt.js";
import { createLogger } from "../../lib/logger.js";
import type { WorkflowStateType, WorkSubtask } from "../graph/state.js";
import type { PlannedSubtask } from "../../types/index.js";

const log = createLogger("node:lead");

const PlanSchema = z.object({
  subtasks: z
    .array(
      z.object({
        index: z.number().int().nonnegative(),
        title: z.string().min(1),
        description: z.string().min(1),
        requiredSkills: z.array(z.string()).default([]),
        dependsOn: z.array(z.number().int()).default([]),
      })
    )
    .min(1)
    .max(6),
});

/**
 * LEAD node — workflow steps 2 & 3.
 * The lead agent receives the task and decomposes it into subtasks via Gemini,
 * then persists the plan + subtasks.
 */
export async function leadNode(
  state: WorkflowStateType
): Promise<Partial<WorkflowStateType>> {
  const lead = await agentService.getLead();
  await taskService.setStatus(state.taskId, TaskStatus.DECOMPOSING);

  const plan = await generateStructured({
    system: LEAD_SYSTEM_PROMPT,
    prompt: buildDecompositionPrompt({ title: state.title, prompt: state.prompt }),
    schema: PlanSchema,
  });

  const planned: PlannedSubtask[] = plan.subtasks.map((s) => ({
    index: s.index,
    title: s.title,
    description: s.description,
    requiredSkills: s.requiredSkills,
    dependsOn: s.dependsOn,
  }));

  const created = await taskService.createSubtasks(state.taskId, planned);

  await taskService.logActivity(
    state.taskId,
    ActivityType.TASK_DECOMPOSED,
    `Lead agent decomposed task into ${created.length} subtask(s)`,
    { leadAgent: lead?.name, subtasks: created.map((c) => c.title) }
  );

  const subtasks: WorkSubtask[] = created.map((c) => ({
    id: c.id,
    index: c.index,
    title: c.title,
    description: c.description,
    requiredSkills: c.requiredSkills,
    dependsOn: c.dependsOn,
    agentId: null,
    agentOnchainId: null,
    price: 0n,
    output: null,
    validation: null,
    paymentId: null,
    paid: false,
  }));

  log.info("Decomposed task", { taskId: state.taskId, count: subtasks.length });

  return { leadAgentId: lead?.id ?? null, plan: planned, subtasks };
}
