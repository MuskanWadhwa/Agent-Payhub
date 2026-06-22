import { taskService } from "../../services/task.service.js";
import { generateText } from "../../gemini/client.js";
import {
  SYNTHESIS_SYSTEM_PROMPT,
  buildSynthesisPrompt,
} from "../prompts/lead.prompt.js";
import { createLogger } from "../../lib/logger.js";
import type { WorkflowStateType } from "../graph/state.js";

const log = createLogger("node:aggregate");

/**
 * AGGREGATE node — workflow step 10 (precursor).
 * The lead agent synthesizes all validated specialist outputs into a single
 * final deliverable and marks the task complete. The dashboard then reflects
 * the finished task and its full activity trail.
 */
export async function aggregateNode(
  state: WorkflowStateType
): Promise<Partial<WorkflowStateType>> {
  const parts = state.subtasks
    .filter((s) => s.output && s.validation && s.validation.verdict !== "FAIL")
    .sort((a, b) => a.index - b.index)
    .map((s) => ({ title: s.title, output: s.output! }));

  if (parts.length === 0) {
    await taskService.fail(
      state.taskId,
      "No subtask passed validation; nothing to deliver."
    );
    return { error: "No validated output" };
  }

  let finalResult: string;
  if (parts.length === 1) {
    finalResult = parts[0]!.output;
  } else {
    const { text } = await generateText({
      system: SYNTHESIS_SYSTEM_PROMPT,
      prompt: buildSynthesisPrompt({
        title: state.title,
        prompt: state.prompt,
        parts,
      }),
      temperature: 0.4,
    });
    finalResult = text.trim();
  }

  await taskService.complete(state.taskId, finalResult);
  log.info("Task completed", { taskId: state.taskId, parts: parts.length });

  return { finalResult };
}
