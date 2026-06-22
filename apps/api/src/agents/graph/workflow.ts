import { StateGraph, START, END } from "@langchain/langgraph";
import { WorkflowState, type WorkflowStateType } from "./state.js";
import { leadNode } from "../nodes/lead.node.js";
import { discoverNode } from "../nodes/discover.node.js";
import { executeNode } from "../nodes/execute.node.js";
import { validateNode } from "../nodes/validate.node.js";
import { payNode } from "../nodes/pay.node.js";
import { reputationNode } from "../nodes/reputation.node.js";
import { aggregateNode } from "../nodes/aggregate.node.js";
import { prisma } from "../../lib/prisma.js";
import { taskService } from "../../services/task.service.js";
import { createLogger } from "../../lib/logger.js";

const log = createLogger("workflow");

/**
 * Builds the AgentPayHub LangGraph:
 *
 *   START → lead(decompose) → discover(select) → execute → validate
 *         → pay(x402) → reputation(ERC-8004) → aggregate → END
 *
 * If decomposition produces no subtasks the graph routes straight to END after
 * failing the task.
 */
export function buildWorkflow() {
  const graph = new StateGraph(WorkflowState)
    .addNode("lead", leadNode)
    .addNode("discover", discoverNode)
    .addNode("execute", executeNode)
    .addNode("validate", validateNode)
    .addNode("pay", payNode)
    .addNode("reputation", reputationNode)
    .addNode("aggregate", aggregateNode)
    .addEdge(START, "lead")
    .addConditionalEdges("lead", (state: WorkflowStateType) =>
      state.subtasks.length > 0 ? "discover" : END
    )
    .addEdge("discover", "execute")
    .addEdge("execute", "validate")
    .addEdge("validate", "pay")
    .addEdge("pay", "reputation")
    .addEdge("reputation", "aggregate")
    .addEdge("aggregate", END);

  return graph.compile();
}

// Compile once and reuse.
let compiled: ReturnType<typeof buildWorkflow> | null = null;
function getWorkflow() {
  if (!compiled) compiled = buildWorkflow();
  return compiled;
}

/**
 * Runs the full multi-agent workflow for a task. Loads the task, seeds the
 * graph state, invokes the graph, and records the LangGraph thread id.
 */
export async function runTaskWorkflow(taskId: string): Promise<void> {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) throw new Error(`Task ${taskId} not found`);

  const threadId = `task-${taskId}`;
  await taskService.setThreadId(taskId, threadId);

  const initialState: Partial<WorkflowStateType> = {
    taskId: task.id,
    title: task.title,
    prompt: task.prompt,
    budget: task.budget,
  };

  log.info("Invoking workflow graph", { taskId, threadId });

  const workflow = getWorkflow();
  const finalState = await workflow.invoke(initialState, {
    configurable: { thread_id: threadId },
    recursionLimit: 50,
  });

  if (finalState.error) {
    log.warn("Workflow ended with error", { taskId, error: finalState.error });
  } else {
    log.info("Workflow graph complete", { taskId });
  }
}
