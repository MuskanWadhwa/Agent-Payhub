import { env, chainEnabled } from "../lib/env.js";
import { createLogger } from "../lib/logger.js";
import {
  fundEscrow,
  releaseEscrow,
  refundEscrow,
} from "../blockchain/escrow.js";
import type { PaymentPayload, PaymentRequirements } from "./scheme.js";

const log = createLogger("x402-facilitator");

export interface VerifyResult {
  valid: boolean;
  reason?: string;
}

export interface SettleResult {
  settled: boolean;
  txHash?: string;
  reason?: string;
}

/**
 * x402 facilitator integration.
 *
 * In this MVP the orchestrator acts as both the payer and the facilitator: it
 * funds a PaymentEscrow up front (deposit) and, once the validation agent
 * approves the work, settles by releasing the escrow to the specialist. A real
 * deployment would forward the signed payload to env.X402_FACILITATOR_URL; that
 * path is implemented here and used when a payer signature is present.
 */
export class Facilitator {
  /**
   * Verify a payment payload matches the requirements. For escrow-backed flows
   * (no external signature) this validates the amount/asset/recipient; for
   * signature flows it can delegate to the remote facilitator's /verify.
   */
  async verify(
    payload: PaymentPayload,
    requirements: PaymentRequirements
  ): Promise<VerifyResult> {
    if (payload.scheme !== requirements.scheme) {
      return { valid: false, reason: "scheme mismatch" };
    }
    if (payload.network !== requirements.network) {
      return { valid: false, reason: "network mismatch" };
    }
    if (
      payload.asset.toLowerCase() !== requirements.asset.toLowerCase()
    ) {
      return { valid: false, reason: "asset mismatch" };
    }
    if (payload.payTo.toLowerCase() !== requirements.payTo.toLowerCase()) {
      return { valid: false, reason: "payTo mismatch" };
    }
    if (BigInt(payload.amount) < BigInt(requirements.maxAmountRequired)) {
      return { valid: false, reason: "insufficient amount" };
    }
    if (payload.nonce !== requirements.nonce) {
      return { valid: false, reason: "nonce mismatch" };
    }

    // Remote facilitator verification path (signature-based payments).
    if (payload.signature) {
      try {
        const res = await fetch(`${env.X402_FACILITATOR_URL}/verify`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ payload, requirements }),
        });
        if (!res.ok) return { valid: false, reason: `facilitator ${res.status}` };
        const data = (await res.json()) as { valid?: boolean; reason?: string };
        return { valid: Boolean(data.valid), reason: data.reason };
      } catch (err) {
        log.warn("remote verify failed, accepting escrow-backed payment", {
          err: String(err),
        });
      }
    }

    return { valid: true };
  }

  /**
   * Fund the escrow that backs a subtask payment (called before specialist work
   * begins). Returns the deposit tx hash (null when chain disabled).
   */
  async fund(params: {
    paymentId: string;
    payee: `0x${string}`;
    amount: bigint;
  }): Promise<string | null> {
    if (!chainEnabled) {
      log.warn("fund skipped (chain disabled)", { paymentId: params.paymentId });
      return null;
    }
    return fundEscrow({
      id: params.paymentId,
      payee: params.payee,
      amount: params.amount,
    });
  }

  /**
   * Settle a verified payment by releasing the escrow to the specialist.
   */
  async settle(params: { paymentId: string }): Promise<SettleResult> {
    if (!chainEnabled) {
      // Off-chain fallback so demos work without a funded wallet.
      log.warn("settle simulated (chain disabled)", { paymentId: params.paymentId });
      return { settled: true, txHash: undefined, reason: "simulated" };
    }
    const hash = await releaseEscrow(params.paymentId);
    if (!hash) return { settled: false, reason: "release failed" };
    return { settled: true, txHash: hash };
  }

  /**
   * Refund a payment whose work failed validation.
   */
  async refund(params: { paymentId: string }): Promise<SettleResult> {
    if (!chainEnabled) {
      return { settled: true, reason: "simulated" };
    }
    const hash = await refundEscrow(params.paymentId);
    if (!hash) return { settled: false, reason: "refund failed" };
    return { settled: true, txHash: hash };
  }
}

export const facilitator = new Facilitator();
