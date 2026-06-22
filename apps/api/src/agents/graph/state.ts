import { Annotation } from "@langchain/langgraph";
import type { PlannedSubtask, ValidationResult } from "../../types/index.js";

/**
 * In-flight representation of a subtask as it moves through the graph. The
 * canonical record lives in PostgreSQL; this mirror keeps the graph nodes
 * decoupled from repeated DB reads within a single run.
 */
export interface WorkSubtask {
  id: string; // DB subtask id
  index: number;
  title: string;
  description: string;
  requiredSkills: string[];
  dependsOn: string[]; // DB subtask ids
  agentId: string | null;
  agentOnchainId: bigint | null;
  price: bigint;
  output: string | null;
  validation: ValidationResult | null;
  paymentId: string | null;
  paid: boolean;
}

/**
 * LangGraph state for the AgentPayHub workflow. Each node returns a partial
 * update; reducers replace scalar fields and merge collections.
 */
export const WorkflowState = Annotation.Root({
  taskId: Annotation<string>(),
  title: Annotation<string>(),
  prompt: Annotation<string>(),
  budget: Annotation<bigint>(),

  leadAgentId: Annotation<string | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  validatorId: Annotation<string | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),

  plan: Annotation<PlannedSubtask[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),

  subtasks: Annotation<WorkSubtask[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),

  finalResult: Annotation<string | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),

  error: Annotation<string | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
});

export type WorkflowStateType = typeof WorkflowState.State;
