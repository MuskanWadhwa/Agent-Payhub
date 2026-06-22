import { TaskStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { taskService } from "./task.service.js";
import { createLogger } from "../lib/logger.js";

const log = createLogger("orchestrator");

/**
 * Entry point that drives a task through the multi-agent workflow.
 *
 * The LangGraph workflow itself is defined in ../agents/graph/workflow.ts
 * (Phase 5). It is imported lazily here so the API process boots even before
 * the graph module exists, and so a heavy LangGraph/Gemini import is only paid
 * when a task actually runs.
 */
export const orchestratorService = {
  /**
   * Kick off processing for a task. Runs the workflow in the background and
   * returns immediately; clients poll GET /tasks/:id (or the activity stream)
   * for progress.
   */
  async start(taskId: string): Promise<void> {
    void this.run(taskId).catch(async (err) => {
      log.error("Workflow crashed", { taskId, err: String(err) });
      await taskService.fail(taskId, `Workflow error: ${String(err)}`);
    });
  },

  async run(taskId: string): Promise<void> {
    const task = await prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new Error(`Task ${taskId} not found`);

    await taskService.setStatus(taskId, TaskStatus.DECOMPOSING);
    log.info("Starting workflow", { taskId });

    // Lazy import — resolved at runtime once Phase 5 is in place.
    const { runTaskWorkflow } = await import("../agents/graph/workflow.js");
    await runTaskWorkflow(taskId);

    log.info("Workflow finished", { taskId });
  },

  /** Aggregate metrics for the dashboard header. */
  async stats() {
    const [tasks, completed, agents, payments, settled] = await Promise.all([
      prisma.task.count(),
      prisma.task.count({ where: { status: TaskStatus.COMPLETED } }),
      prisma.agent.count(),
      prisma.payment.count(),
      prisma.payment.aggregate({
        where: { status: "SETTLED" },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    return {
      totalTasks: tasks,
      completedTasks: completed,
      totalAgents: agents,
      totalPayments: payments,
      settledPayments: settled._count,
      totalSettledAmount: (settled._sum.amount ?? 0n).toString(),
    };
  },
};
