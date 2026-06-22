import type { NextFunction, Request, Response } from "express";
import {
  buildPaymentRequirements,
  decodePaymentHeader,
  type PaymentRequirements,
} from "../x402/scheme.js";
import { facilitator } from "../x402/facilitator.js";
import { createLogger } from "../lib/logger.js";

const log = createLogger("x402-mw");

export interface PaidRequest extends Request {
  payment?: {
    requirements: PaymentRequirements;
    verified: boolean;
  };
}

/**
 * x402 gating middleware for paid HTTP resources.
 *
 * If the request lacks a valid `X-PAYMENT` header, responds 402 with the
 * PaymentRequirements describing the price (USDC on Fuji) and recipient. If a
 * valid, facilitator-verified payment is present, attaches it to the request
 * and continues. Used to demonstrate the x402 protocol on agent endpoints.
 */
export function requirePayment(opts: {
  amount: bigint;
  payTo: string;
  resource: string;
  description: string;
  /** Stable nonce so the 402 challenge and the paid retry agree (demo/idempotent resources). */
  nonce?: string;
}) {
  return async (req: PaidRequest, res: Response, next: NextFunction) => {
    const requirements = buildPaymentRequirements(opts);
    const header = req.header("X-PAYMENT");

    if (!header) {
      res
        .status(402)
        .set("Accept-Payment", "x402")
        .json({
          error: "Payment Required",
          accepts: [requirements],
        });
      return;
    }

    const payload = decodePaymentHeader(header);
    if (!payload) {
      res.status(400).json({ error: "Malformed X-PAYMENT header" });
      return;
    }

    const verification = await facilitator.verify(payload, requirements);
    if (!verification.valid) {
      log.warn("Payment verification failed", { reason: verification.reason });
      res
        .status(402)
        .json({ error: "Payment verification failed", reason: verification.reason, accepts: [requirements] });
      return;
    }

    req.payment = { requirements, verified: true };
    next();
  };
}
