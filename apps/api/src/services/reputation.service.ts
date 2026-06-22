import { type Agent } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import {
  submitOnchainFeedback,
  type OnchainVerdict,
} from "../blockchain/reputation.js";
import { createLogger } from "../lib/logger.js";

const log = createLogger("reputation.service");

/** Maps a validation verdict to a reputation delta and on-chain verdict enum. */
function verdictToReputation(verdict: "PASS" | "FAIL" | "PARTIAL", score: number) {
  switch (verdict) {
    case "PASS":
      return { delta: Math.max(1, Math.round(score / 20)), onchain: "PASS" as OnchainVerdict };
    case "PARTIAL":
      return { delta: 0, onchain: "PARTIAL" as OnchainVerdict };
    case "FAIL":
      return { delta: -3, onchain: "FAIL" as OnchainVerdict };
  }
}

export const reputationService = {
  /**
   * Apply a validated outcome to an agent's reputation. Updates the DB snapshot,
   * writes an audit log, and mirrors the feedback on-chain (ERC-8004) when the
   * chain is enabled. Implements workflow step 9.
   */
  async applyValidationOutcome(params: {
    agent: Agent;
    subtaskId: string;
    verdict: "PASS" | "FAIL" | "PARTIAL";
    score: number; // 0-100
    reason: string;
  }): Promise<{ scoreAfter: number; txHash: string | null }> {
    const { agent, subtaskId, verdict, score, reason } = params;
    const { delta, onchain } = verdictToReputation(verdict, score);

    const scoreAfter = Math.max(0, Math.min(100, agent.reputationScore + delta));

    // Mirror on-chain first (best-effort; failure does not block DB update).
    let txHash: string | null = null;
    if (agent.onchainId != null) {
      txHash = await submitOnchainFeedback({
        onchainId: agent.onchainId,
        score,
        verdict: onchain,
        ref: subtaskId,
      });
    }

    await prisma.$transaction([
      prisma.agent.update({
        where: { id: agent.id },
        data: { reputationScore: scoreAfter },
      }),
      prisma.reputationLog.create({
        data: {
          agentId: agent.id,
          subtaskId,
          delta,
          scoreAfter,
          reason,
          txHash,
        },
      }),
    ]);

    log.info("Reputation updated", {
      agentId: agent.id,
      delta,
      scoreAfter,
      verdict,
      txHash,
    });

    return { scoreAfter, txHash };
  },

  async history(agentId: string, limit = 50) {
    return prisma.reputationLog.findMany({
      where: { agentId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  },
};
