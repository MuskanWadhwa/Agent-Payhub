import { defineChain } from "viem";
import { avalancheFuji } from "viem/chains";
import { env } from "../lib/env.js";

/**
 * Avalanche Fuji testnet chain definition wired to the configured RPC URL.
 * Re-exports the canonical viem chain but overrides the transport URL so a
 * private/Infura RPC can be supplied via env.
 */
export const fuji = defineChain({
  ...avalancheFuji,
  rpcUrls: {
    default: { http: [env.FUJI_RPC_URL] },
    public: { http: [env.FUJI_RPC_URL] },
  },
});

export const CHAIN_ID = env.CHAIN_ID;
export const USDC_DECIMALS = 6;

/** Convert a human USDC amount to base units (6 decimals). */
export function toUsdcBaseUnits(amount: number): bigint {
  return BigInt(Math.round(amount * 10 ** USDC_DECIMALS));
}

/** Convert USDC base units to a human-readable string. */
export function fromUsdcBaseUnits(units: bigint): string {
  const divisor = BigInt(10 ** USDC_DECIMALS);
  const whole = units / divisor;
  const frac = (units % divisor).toString().padStart(USDC_DECIMALS, "0");
  return `${whole}.${frac}`;
}
