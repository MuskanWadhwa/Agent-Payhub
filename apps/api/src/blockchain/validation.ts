import { keccak256, toHex, toBytes } from "viem";
import { publicClient, walletClient, orchestratorAccount } from "./client.js";
import { env, chainEnabled } from "../lib/env.js";
import { createLogger } from "../lib/logger.js";
import abi from "./abis/ValidationRegistry.json" assert { type: "json" };

const log = createLogger("validation-chain");

export const VERDICT_ENUM = { FAIL: 0, PARTIAL: 1, PASS: 2 } as const;
export type OnchainVerdict = keyof typeof VERDICT_ENUM;

function contractAddress(): `0x${string}` | null {
  return (env.VALIDATION_REGISTRY_ADDRESS as `0x${string}`) ?? null;
}

/** keccak256 of an arbitrary string (taskRef). */
export function refHash(id: string): `0x${string}` {
  return keccak256(toHex(id));
}

/** keccak256 of the validated output artifact. */
export function dataHash(output: string): `0x${string}` {
  return keccak256(toBytes(output));
}

/**
 * Record an ERC-8004 validation attestation on-chain. Returns the tx hash, or
 * null when the chain (or the ValidationRegistry address) is unavailable — in
 * which case the DB-side validation record is still the source for the UI.
 */
export async function recordOnchainValidation(params: {
  subjectAgentOnchainId: bigint;
  validatorAgentOnchainId: bigint;
  score: number;
  verdict: OnchainVerdict;
  ref: string;
  output: string;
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
      functionName: "recordValidation",
      args: [
        params.subjectAgentOnchainId,
        params.validatorAgentOnchainId,
        score,
        VERDICT_ENUM[params.verdict],
        refHash(params.ref),
        dataHash(params.output),
      ],
      account: orchestratorAccount,
      chain: undefined,
    });
    await publicClient.waitForTransactionReceipt({ hash });
    log.info("Validation recorded on-chain (ERC-8004)", {
      subject: params.subjectAgentOnchainId.toString(),
      score,
      verdict: params.verdict,
      hash,
    });
    return hash;
  } catch (err) {
    log.error("recordValidation failed", { err: String(err) });
    return null;
  }
}

/** Count of on-chain validations recorded for an agent. */
export async function getOnchainValidationCount(
  onchainId: bigint
): Promise<number | null> {
  const address = contractAddress();
  if (!chainEnabled || !address) return null;
  try {
    const count = (await publicClient.readContract({
      address,
      abi,
      functionName: "validationCount",
      args: [onchainId],
    })) as bigint;
    return Number(count);
  } catch {
    return null;
  }
}
