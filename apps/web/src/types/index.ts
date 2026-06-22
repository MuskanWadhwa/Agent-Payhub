// Shared frontend types mirroring the API's serialized (BigInt -> string) shapes.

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
export type AgentStatus = "ACTIVE" | "BUSY" | "OFFLINE" | "SUSPENDED";
export type ValidationVerdict = "PASS" | "FAIL" | "PARTIAL";
export type PaymentStatus =
  | "REQUIRED"
  | "PENDING"
  | "VERIFIED"
  | "SETTLED"
  | "FAILED"
  | "REFUNDED";

export type ActivityType =
  | "TASK_CREATED"
  | "TASK_DECOMPOSED"
  | "AGENT_DISCOVERED"
  | "AGENT_SELECTED"
  | "SUBTASK_ASSIGNED"
  | "SUBTASK_EXECUTED"
  | "VALIDATION_RUN"
  | "PAYMENT_SETTLED"
  | "REPUTATION_UPDATED"
  | "TASK_COMPLETED"
  | "TASK_FAILED"
  | "ERROR";

export interface Agent {
  id: string;
  onchainId: string | null;
  walletAddress: string;
  name: string;
  role: AgentRole;
  status: AgentStatus;
  description: string | null;
  skills: string[];
  pricePerTask: string;
  reputationScore: number;
  effectiveReputation?: number;
  totalJobs: number;
  successfulJobs: number;
  totalEarned: string;
  createdAt: string;
}

export interface Validation {
  id: string;
  subtaskId: string;
  validatorId: string | null;
  verdict: ValidationVerdict;
  score: number;
  feedback: string | null;
  createdAt: string;
}

export interface Payment {
  id: string;
  taskId: string;
  subtaskId: string | null;
  agentId: string;
  amount: string;
  status: PaymentStatus;
  asset: string;
  payTo: string;
  txHash: string | null;
  settledAt: string | null;
  createdAt: string;
  agent?: { id: string; name: string; walletAddress?: string };
  task?: { id: string; title: string };
}

export interface Subtask {
  id: string;
  taskId: string;
  agentId: string | null;
  index: number;
  title: string;
  description: string;
  requiredSkills: string[];
  status: SubtaskStatus;
  output: string | null;
  price: string;
  dependsOn: string[];
  attempts: number;
  agent?: Agent | null;
  validations?: Validation[];
  payment?: Payment | null;
}

export interface Discovery {
  id: string;
  taskId: string;
  agentId: string;
  selected: boolean;
  matchScore: number;
  reason: string | null;
  agent: Agent;
}

export interface Activity {
  id: string;
  taskId: string | null;
  type: ActivityType;
  message: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  task?: { id: string; title: string } | null;
}

export interface Task {
  id: string;
  userId: string | null;
  title: string;
  prompt: string;
  status: TaskStatus;
  budget: string;
  totalCost: string;
  result: string | null;
  error: string | null;
  threadId: string | null;
  createdAt: string;
  completedAt: string | null;
  subtasks?: Subtask[];
  discoveries?: Discovery[];
  payments?: Payment[];
  activities?: Activity[];
  _count?: { subtasks: number; payments: number };
}

export interface DashboardStats {
  totalTasks: number;
  completedTasks: number;
  totalAgents: number;
  totalPayments: number;
  settledPayments: number;
  totalSettledAmount: string;
}

export interface AgentMatch {
  agent: Agent;
  matchScore: number;
  matchedSkills: string[];
  reason: string;
}
