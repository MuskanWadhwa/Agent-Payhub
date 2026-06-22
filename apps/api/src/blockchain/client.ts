import {
  createPublicClient,
  createWalletClient,
  http,
  type PublicClient,
  type WalletClient,
  type Account,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { fuji } from "../config/chains.js";
import { env, chainEnabled } from "../lib/env.js";
import { createLogger } from "../lib/logger.js";

const log = createLogger("blockchain");

/**
 * Shared viem clients for Avalanche Fuji.
 *  - publicClient: read-only (reputation reads, escrow state)
 *  - walletClient: orchestrator-signed writes (feedback, deposit/release)
 *
 * When ORCHESTRATOR_PRIVATE_KEY / contract addresses are not set, the wallet
 * client is null and the service layer falls back to off-chain-only behavior
 * so the app still boots and demos.
 */
export const publicClient: PublicClient = createPublicClient({
  chain: fuji,
  transport: http(env.FUJI_RPC_URL),
});

export const orchestratorAccount: Account | null =
  env.ORCHESTRATOR_PRIVATE_KEY
    ? privateKeyToAccount(env.ORCHESTRATOR_PRIVATE_KEY as `0x${string}`)
    : null;

export const walletClient: WalletClient | null = orchestratorAccount
  ? createWalletClient({
      account: orchestratorAccount,
      chain: fuji,
      transport: http(env.FUJI_RPC_URL),
    })
  : null;

export function requireWallet(): {
  wallet: WalletClient;
  account: Account;
} {
  if (!walletClient || !orchestratorAccount) {
    throw new Error(
      "On-chain write attempted but ORCHESTRATOR_PRIVATE_KEY is not configured"
    );
  }
  return { wallet: walletClient, account: orchestratorAccount };
}

export { chainEnabled };

if (chainEnabled) {
  log.info("Blockchain enabled", {
    chainId: fuji.id,
    orchestrator: orchestratorAccount?.address,
  });
} else {
  log.warn("Blockchain disabled (missing keys/addresses) — off-chain fallback");
}
