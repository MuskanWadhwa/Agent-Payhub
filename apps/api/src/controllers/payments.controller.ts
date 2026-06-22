import type { Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { serialize } from "../lib/serialize.js";
import { requirePayment, type PaidRequest } from "../middleware/x402.middleware.js";
import { env } from "../lib/env.js";
import { toUsdcBaseUnits } from "../config/chains.js";
import { HttpError } from "../middleware/error.middleware.js";

export const paymentsController = {
  async list(_req: Request, res: Response) {
    const payments = await prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        agent: { select: { id: true, name: true, walletAddress: true } },
        task: { select: { id: true, title: true } },
      },
    });
    res.json(serialize(payments));
  },

  async getByTask(req: Request, res: Response) {
    const taskId = req.params.taskId;
    if (!taskId) throw new HttpError(400, "Missing task id");
    const payments = await prisma.payment.findMany({
      where: { taskId },
      orderBy: { createdAt: "asc" },
      include: { agent: { select: { id: true, name: true } } },
    });
    res.json(serialize(payments));
  },

  /**
   * x402 gate applied to the demo resource. The first call returns HTTP 402
   * with PaymentRequirements; a call carrying a valid X-PAYMENT header passes
   * through to demoResource below.
   */
  demoGate: requirePayment({
    amount: toUsdcBaseUnits(0.1),
    payTo: env.USDC_ADDRESS,
    resource: "/payments/x402-demo",
    description: "AgentPayHub x402 demo resource (0.1 USDC)",
    // Deterministic nonce so a client can read the 402 and immediately pay.
    nonce: "agentpayhub-x402-demo",
  }),

  /** Protected resource reached only after x402 verification succeeds. */
  demoResource(req: PaidRequest, res: Response) {
    res.json({
      ok: true,
      message: "Payment accepted — protected resource unlocked.",
      payment: req.payment?.requirements,
    });
  },
};
