import { TaskStatus, ActivityType } from "@prisma/client";
import { taskService } from "../../services/task.service.js";
import { agentService } from "../../services/agent.service.js";
import { facilitator } from "../../x402/facilitator.js";
import { makeNonce } from "../../x402/scheme.js";
import { env } from "../../lib/env.js";
import { fromUsdcBaseUnits } from "../../config/chains.js";
import { createLogger } from "../../lib/logger.js";
import type { WorkflowStateType, WorkSubtask } from "../graph/state.js";

const log = createLogger("node:pay");

/**
 * PAY node — workflow step 8.
 * For each subtask whose validation did not FAIL, the orchestrator settles an
 * x402 payment in USDC: it funds a PaymentEscrow and releases it to the
 * specialist's wallet. Failed work is skipped (and refunded if pre-funded).
 */
export async function payNode(
  state: WorkflowStateType
): Promise<Partial<WorkflowStateType>> {
  await taskService.setStatus(state.taskId, TaskStatus.PAYING);

  const updated: WorkSubtask[] = [];

  for (const sub of state.subtasks) {
    const passed =
      sub.validation && sub.validation.verdict !== "FAIL" && sub.agentId;

    if (!passed || !sub.agentId) {
      updated.push(sub);
      continue;
    }

    const agent = await agentService.getById(sub.agentId);
    if (!agent || sub.price <= 0n) {
      // Nothing to pay (e.g. zero-priced specialist) — mark done without payment.
      updated.push(sub);
      continue;
    }

    const nonce = makeNonce();
    const payment = await taskService.createPayment({
      taskId: state.taskId,
      subtaskId: sub.id,
      agentId: agent.id,
      amount: sub.price,
      asset: env.USDC_ADDRESS,
      payTo: agent.walletAddress,
      nonce,
    });

    try {
      // Fund escrow, then settle (release) to the specialist.
      await facilitator.fund({
        paymentId: payment.id,
        payee: agent.walletAddress as `0x${string}`,
        amount: sub.price,
      });

      const settlement = await facilitator.settle({ paymentId: payment.id });

      if (settlement.settled) {
        await taskService.settlePayment(payment.id, settlement.txHash ?? null);
        await agentService.recordJobResult(agent.id, true, sub.price);
        await taskService.logActivity(
          state.taskId,
          ActivityType.PAYMENT_SETTLED,
          `Paid ${fromUsdcBaseUnits(sub.price)} USDC to ${agent.name} for "${sub.title}"`,
          {
            subtask: sub.title,
            agent: agent.name,
            amount: sub.price.toString(),
            txHash: settlement.txHash,
          }
        );
        updated.push({ ...sub, paymentId: payment.id, paid: true });
        log.info("Payment settled", { paymentId: payment.id, txHash: settlement.txHash });
      } else {
        await taskService.failPayment(payment.id, settlement.reason ?? "unknown");
        await taskService.logActivity(
          state.taskId,
          ActivityType.ERROR,
          `Payment failed for "${sub.title}": ${settlement.reason}`
        );
        updated.push({ ...sub, paymentId: payment.id, paid: false });
      }
    } catch (err) {
      await taskService.failPayment(payment.id, String(err));
      log.error("Payment error", { paymentId: payment.id, err: String(err) });
      updated.push({ ...sub, paymentId: payment.id, paid: false });
    }
  }

  return { subtasks: updated };
}
