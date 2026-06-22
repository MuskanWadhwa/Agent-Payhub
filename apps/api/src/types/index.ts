import type {
  Agent,
  Task,
  Subtask,
  Validation,
  Payment,
  Activity,
  Discovery,
} from "@prisma/client";

/** JSON-safe serialization of a Prisma record (BigInt -> string). */
export type Serialized<T> = {
  [K in keyof T]: T[K] extends bigint ? string : T[K];
};

export type SerializedAgent = Serialized<Agent>;
export type SerializedTask = Serialized<Task>;
export type SerializedSubtask = Serialized<Subtask>;
export type SerializedPayment = Serialized<Payment>;

export interface TaskWithRelations extends Task {
  subtasks: (Subtask & {
    agent: Agent | null;
    validations: Validation[];
    payment: Payment | null;
  })[];
  activities: Activity[];
  discoveries: (Discovery & { agent: Agent })[];
  payments: Payment[];
}

/** A planned subtask emitted by the lead agent's decomposition step. */
export interface PlannedSubtask {
  index: number;
  title: string;
  description: string;
  requiredSkills: string[];
  dependsOn: number[];
}

/** Specialist execution result. */
export interface SpecialistResult {
  output: string;
  tokensUsed?: number;
}

/** Validation agent verdict. */
export interface ValidationResult {
  verdict: "PASS" | "FAIL" | "PARTIAL";
  score: number; // 0-100
  feedback: string;
  details?: Record<string, unknown>;
}
