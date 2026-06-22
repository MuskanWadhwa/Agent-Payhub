import { keccak256, toHex } from "viem";
import { publicClient, walletClient, orchestratorAccount } from "./client.js";
import { env, chainEnabled } from "../lib/env.js";
import { createLogger } from "../lib/logger.js";
import escrowAbi from "./abis/PaymentEscrow.json" assert { type: "json" };

const log = createLogger("escrow-chain");

// Minimal ERC20 ABI for approve.
const erc20Abi = [
  {
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    name: "approve",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ name: "account", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

export const ESCROW_STATE = {
  NONE: 0,
  FUNDED: 1,
  RELEASED: 2,
  REFUNDED: 3,
} as const;

function escrowAddress(): `0x${string}` | null {
  return (env.PAYMENT_ESCROW_ADDRESS as `0x${string}`) ?? null;
}

/** Deterministic escrow id from a subtask/payment id. */
export function escrowId(id: string): `0x${string}` {
  return keccak256(toHex(id));
}

/**
 * Fund an escrow for a subtask: approve USDC then deposit. Returns the deposit
 * tx hash, or null when the chain is disabled.
 */
export async function fundEscrow(params: {
  id: string;
  payee: `0x${string}`;
  amount: bigint;
}): Promise<`0x${string}` | null> {
  const address = escrowAddress();
  if (!chainEnabled || !address || !walletClient || !orchestratorAccount) {
    return null;
  }
  try {
    const approveHash = await walletClient.writeContract({
      address: env.USDC_ADDRESS as `0x${string}`,
      abi: erc20Abi,
      functionName: "approve",
      args: [address, params.amount],
      account: orchestratorAccount,
      chain: undefined,
    });
    await publicClient.waitForTransactionReceipt({ hash: approveHash });

    const depositHash = await walletClient.writeContract({
      address,
      abi: escrowAbi,
      functionName: "deposit",
      args: [escrowId(params.id), params.payee, params.amount],
      account: orchestratorAccount,
      chain: undefined,
    });
    await publicClient.waitForTransactionReceipt({ hash: depositHash });

    log.info("Escrow funded", { id: params.id, amount: params.amount.toString(), depositHash });
    return depositHash;
  } catch (err) {
    log.error("fundEscrow failed", { id: params.id, err: String(err) });
    return null;
  }
}

/** Release a funded escrow to the specialist agent. */
export async function releaseEscrow(id: string): Promise<`0x${string}` | null> {
  const address = escrowAddress();
  if (!chainEnabled || !address || !walletClient || !orchestratorAccount) {
    return null;
  }
  try {
    const hash = await walletClient.writeContract({
      address,
      abi: escrowAbi,
      functionName: "release",
      args: [escrowId(id)],
      account: orchestratorAccount,
      chain: undefined,
    });
    await publicClient.waitForTransactionReceipt({ hash });
    log.info("Escrow released", { id, hash });
    return hash;
  } catch (err) {
    log.error("releaseEscrow failed", { id, err: String(err) });
    return null;
  }
}

/** Refund a funded escrow back to the payer (validation failed). */
export async function refundEscrow(id: string): Promise<`0x${string}` | null> {
  const address = escrowAddress();
  if (!chainEnabled || !address || !walletClient || !orchestratorAccount) {
    return null;
  }
  try {
    const hash = await walletClient.writeContract({
      address,
      abi: escrowAbi,
      functionName: "refund",
      args: [escrowId(id)],
      account: orchestratorAccount,
      chain: undefined,
    });
    await publicClient.waitForTransactionReceipt({ hash });
    log.info("Escrow refunded", { id, hash });
    return hash;
  } catch (err) {
    log.error("refundEscrow failed", { id, err: String(err) });
    return null;
  }
}
