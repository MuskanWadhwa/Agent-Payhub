import { keccak256, toHex, getContract } from "viem";
import { publicClient, walletClient, orchestratorAccount } from "./client.js";
import { env, chainEnabled } from "../lib/env.js";
import { createLogger } from "../lib/logger.js";
import abi from "./abis/ReputationRegistry.json" assert { type: "json" };

const log = createLogger("reputation-chain");

export const VERDICT_ENUM = { FAIL: 0, PARTIAL: 1, PASS: 2 } as const;
export type OnchainVerdict = keyof typeof VERDICT_ENUM;

function contractAddress(): `0x${string}` | null {
  return (env.REPUTATION_REGISTRY_ADDRESS as `0x${string}`) ?? null;
}

/** keccak256 reference for an off-chain task/subtask id. */
export function taskRef(id: string): `0x${string}` {
  return keccak256(toHex(id));
}

/**
 * Read an agent's current on-chain reputation (0-100). Returns null when the
 * chain is disabled so callers fall back to the DB snapshot.
 */
export async function getOnchainReputation(
  onchainId: bigint
): Promise<number | null> {
  const address = contractAddress();
  if (!chainEnabled || !address) return null;
  try {
    const value = (await publicClient.readContract({
      address,
      abi,
      functionName: "getReputation",
      args: [onchainId],
    })) as bigint;
    return Number(value);
  } catch (err) {
    log.warn("getReputation read failed", { onchainId: onchainId.toString(), err: String(err) });
    return null;
  }
}

export interface OnchainReputationData {
  score: number;
  feedbackCount: number;
  successCount: number;
  successRateBps: number;
  lastUpdated: number;
}

export async function getOnchainReputationData(
  onchainId: bigint
): Promise<OnchainReputationData | null> {
  const address = contractAddress();
  if (!chainEnabled || !address) return null;
  try {
    const r = (await publicClient.readContract({
      address,
      abi,
      functionName: "getReputationData",
      args: [onchainId],
    })) as readonly [bigint, bigint, bigint, bigint, bigint];
    return {
      score: Number(r[0]),
      feedbackCount: Number(r[1]),
      successCount: Number(r[2]),
      successRateBps: Number(r[3]),
      lastUpdated: Number(r[4]),
    };
  } catch (err) {
    log.warn("getReputationData read failed", { err: String(err) });
    return null;
  }
}

/**
 * Submit validated feedback on-chain. Returns the tx hash, or null if the chain
 * is disabled (the DB-side reputation update still happens in the service).
 */
export async function submitOnchainFeedback(params: {
  onchainId: bigint;
  score: number; // 0-100
  verdict: OnchainVerdict;
  ref: string;
}): Promise<`0x${string}` | null> {
  const address = contractAddress();
  if (!chainEnabled || !address || !walletClient || !orchestratorAccount) {
    return null;
  }
  const score = Math.max(0, Math.min(100, Math.round(params.score)));
  try {
    const hash = await walletClient.writeContract({
      address,
      abi,
      functionName: "submitFeedback",
      args: [
        params.onchainId,
        score,
        VERDICT_ENUM[params.verdict],
        taskRef(params.ref),
      ],
      account: orchestratorAccount,
      chain: undefined,
    });
    await publicClient.waitForTransactionReceipt({ hash });
    log.info("Feedback submitted on-chain", {
      onchainId: params.onchainId.toString(),
      score,
      verdict: params.verdict,
      hash,
    });
    return hash;
  } catch (err) {
    log.error("submitFeedback failed", { err: String(err) });
    return null;
  }
}
