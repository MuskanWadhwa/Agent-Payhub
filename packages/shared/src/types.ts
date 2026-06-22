/** Shared DTO/enum types usable by both the API and the web app. */

export type TaskStatus =
  | "PENDING"
  | "DECOMPOSING"
  | "DISCOVERING"
  | "EXECUTING"
  | "VALIDATING"
  | "PAYING"
  | "COMPLETED"
  | "FAILED";

export type SubtaskStatus =
  | "PENDING"
  | "ASSIGNED"
  | "RUNNING"
  | "SUBMITTED"
  | "VALIDATED"
  | "REJECTED"
  | "PAID"
  | "FAILED";

export type AgentRole = "LEAD" | "SPECIALIST" | "VALIDATOR";
export type ValidationVerdict = "PASS" | "FAIL" | "PARTIAL";

export interface PlannedSubtask {
  index: number;
  title: string;
  description: string;
  requiredSkills: string[];
  dependsOn: number[];
}

export interface ValidationResult {
  verdict: ValidationVerdict;
  score: number;
  feedback: string;
}

export interface PaymentRequirementsDTO {
  scheme: string;
  network: string;
  maxAmountRequired: string;
  asset: string;
  payTo: string;
  resource: string;
  nonce: string;
}
