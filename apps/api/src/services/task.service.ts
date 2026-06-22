import {
  TaskStatus,
  SubtaskStatus,
  ValidationVerdict,
  PaymentStatus,
  ActivityType,
  Prisma,
  type Task,
  type Subtask,
} from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import type { PlannedSubtask, ValidationResult } from "../types/index.js";

/**
 * Task persistence + activity stream. All workflow nodes mutate task state
 * through this service so the dashboard (Activity feed) stays consistent.
 */
export const taskService = {
  async create(input: {
    title: string;
    prompt: string;
    budget: bigint;
    userId?: string;
  }): Promise<Task> {
    const task = await prisma.task.create({
      data: {
        title: input.title,
        prompt: input.prompt,
        budget: input.budget,
        userId: input.userId,
        status: TaskStatus.PENDING,
      },
    });
    await this.logActivity(task.id, ActivityType.TASK_CREATED, "Task submitted", {
      title: task.title,
    });
    return task;
  },

  async getById(id: string) {
    return prisma.task.findUnique({
      where: { id },
      include: {
        subtasks: {
          orderBy: { index: "asc" },
          include: { agent: true, validations: true, payment: true },
        },
        discoveries: { include: { agent: true } },
        payments: true,
        activities: { orderBy: { createdAt: "asc" } },
      },
    });
  },

  async list(limit = 50) {
    return prisma.task.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        subtasks: { select: { id: true, status: true } },
        _count: { select: { subtasks: true, payments: true } },
      },
    });
  },

  async setStatus(id: string, status: TaskStatus, extra?: Prisma.TaskUpdateInput) {
    return prisma.task.update({
      where: { id },
      data: { status, ...extra },
    });
  },

  async setThreadId(id: string, threadId: string) {
    return prisma.task.update({ where: { id }, data: { threadId } });
  },

  async complete(id: string, result: string) {
    const task = await prisma.task.update({
      where: { id },
      data: {
        status: TaskStatus.COMPLETED,
        result,
        completedAt: new Date(),
      },
    });
    await this.logActivity(id, ActivityType.TASK_COMPLETED, "Task completed");
    return task;
  },

  async fail(id: string, error: string) {
    const task = await prisma.task.update({
      where: { id },
      data: { status: TaskStatus.FAILED, error },
    });
    await this.logActivity(id, ActivityType.TASK_FAILED, error);
    return task;
  },

  // ── Subtasks ──

  async createSubtasks(taskId: string, planned: PlannedSubtask[]): Promise<Subtask[]> {
    const created: Subtask[] = [];
    // Two-pass so dependsOn (index references) become subtask ids.
    const byIndex = new Map<number, string>();
    for (const p of planned) {
      const sub = await prisma.subtask.create({
        data: {
          taskId,
          index: p.index,
          title: p.title,
          description: p.description,
          requiredSkills: p.requiredSkills,
          status: SubtaskStatus.PENDING,
        },
      });
      byIndex.set(p.index, sub.id);
      created.push(sub);
    }
    for (const p of planned) {
      if (p.dependsOn.length === 0) continue;
      const id = byIndex.get(p.index)!;
      const deps = p.dependsOn
        .map((i) => byIndex.get(i))
        .filter((x): x is string => Boolean(x));
      await prisma.subtask.update({ where: { id }, data: { dependsOn: deps } });
    }
    return created;
  },

  async assignSubtask(subtaskId: string, agentId: string, price: bigint) {
    return prisma.subtask.update({
      where: { id: subtaskId },
      data: { agentId, price, status: SubtaskStatus.ASSIGNED },
    });
  },

  async setSubtaskStatus(subtaskId: string, status: SubtaskStatus) {
    return prisma.subtask.update({ where: { id: subtaskId }, data: { status } });
  },

  async setSubtaskOutput(subtaskId: string, output: string) {
    return prisma.subtask.update({
      where: { id: subtaskId },
      data: { output, status: SubtaskStatus.SUBMITTED, attempts: { increment: 1 } },
    });
  },

  async recordValidation(
    subtaskId: string,
    validatorId: string | null,
    result: ValidationResult
  ) {
    const verdict =
      result.verdict === "PASS"
        ? ValidationVerdict.PASS
        : result.verdict === "PARTIAL"
        ? ValidationVerdict.PARTIAL
        : ValidationVerdict.FAIL;

    const validation = await prisma.validation.create({
      data: {
        subtaskId,
        validatorId,
        verdict,
        score: result.score,
        feedback: result.feedback,
        details: (result.details ?? {}) as Prisma.InputJsonValue,
      },
    });

    await prisma.subtask.update({
      where: { id: subtaskId },
      data: {
        status:
          verdict === ValidationVerdict.FAIL
            ? SubtaskStatus.REJECTED
            : SubtaskStatus.VALIDATED,
      },
    });

    return validation;
  },

  // ── Discovery snapshots ──

  async recordDiscovery(
    taskId: string,
    entries: {
      agentId: string;
      selected: boolean;
      matchScore: number;
      reason: string;
    }[]
  ) {
    for (const e of entries) {
      await prisma.discovery.upsert({
        where: { taskId_agentId: { taskId, agentId: e.agentId } },
        update: {
          selected: e.selected,
          matchScore: e.matchScore,
          reason: e.reason,
        },
        create: {
          taskId,
          agentId: e.agentId,
          selected: e.selected,
          matchScore: e.matchScore,
          reason: e.reason,
        },
      });
    }
  },

  // ── Payments ──

  async createPayment(input: {
    taskId: string;
    subtaskId: string;
    agentId: string;
    amount: bigint;
    asset: string;
    payTo: string;
    nonce: string;
  }) {
    return prisma.payment.create({
      data: {
        taskId: input.taskId,
        subtaskId: input.subtaskId,
        agentId: input.agentId,
        amount: input.amount,
        asset: input.asset,
        payTo: input.payTo,
        nonce: input.nonce,
        status: PaymentStatus.PENDING,
      },
    });
  },

  async settlePayment(paymentId: string, txHash: string | null) {
    const payment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: PaymentStatus.SETTLED,
        txHash: txHash ?? undefined,
        settledAt: new Date(),
      },
    });
    await prisma.subtask.update({
      where: { id: payment.subtaskId! },
      data: { status: SubtaskStatus.PAID },
    });
    await prisma.task.update({
      where: { id: payment.taskId },
      data: { totalCost: { increment: payment.amount } },
    });
    return payment;
  },

  async failPayment(paymentId: string, reason: string) {
    return prisma.payment.update({
      where: { id: paymentId },
      data: { status: PaymentStatus.FAILED, facilitatorRef: reason },
    });
  },

  // ── Activity stream (dashboard) ──

  async logActivity(
    taskId: string | null,
    type: ActivityType,
    message: string,
    metadata?: Record<string, unknown>
  ) {
    return prisma.activity.create({
      data: {
        taskId,
        type,
        message,
        metadata: (metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  },

  async recentActivity(limit = 100) {
    return prisma.activity.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
      include: { task: { select: { id: true, title: true } } },
    });
  },
};
