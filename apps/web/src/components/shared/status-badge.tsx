import { Badge } from "@/components/ui/badge";
import type {
  TaskStatus,
  SubtaskStatus,
  ValidationVerdict,
  PaymentStatus,
} from "@/types";

type Variant =
  | "default"
  | "secondary"
  | "destructive"
  | "success"
  | "warning"
  | "accent"
  | "outline";

const TASK_MAP: Record<TaskStatus, Variant> = {
  PENDING: "secondary",
  DECOMPOSING: "accent",
  DISCOVERING: "accent",
  EXECUTING: "warning",
  VALIDATING: "warning",
  PAYING: "accent",
  COMPLETED: "success",
  FAILED: "destructive",
};

const SUBTASK_MAP: Record<SubtaskStatus, Variant> = {
  PENDING: "secondary",
  ASSIGNED: "accent",
  RUNNING: "warning",
  SUBMITTED: "default",
  VALIDATED: "success",
  REJECTED: "destructive",
  PAID: "success",
  FAILED: "destructive",
};

const VERDICT_MAP: Record<ValidationVerdict, Variant> = {
  PASS: "success",
  PARTIAL: "warning",
  FAIL: "destructive",
};

const PAYMENT_MAP: Record<PaymentStatus, Variant> = {
  REQUIRED: "secondary",
  PENDING: "warning",
  VERIFIED: "accent",
  SETTLED: "success",
  FAILED: "destructive",
  REFUNDED: "secondary",
};

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <Badge variant={TASK_MAP[status]}>{status}</Badge>;
}

export function SubtaskStatusBadge({ status }: { status: SubtaskStatus }) {
  return <Badge variant={SUBTASK_MAP[status]}>{status}</Badge>;
}

export function VerdictBadge({ verdict }: { verdict: ValidationVerdict }) {
  return <Badge variant={VERDICT_MAP[verdict]}>{verdict}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge variant={PAYMENT_MAP[status]}>{status}</Badge>;
}
