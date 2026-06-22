import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format USDC base units (6 decimals, string) to a human amount. */
export function formatUsdc(baseUnits: string | bigint): string {
  const value = typeof baseUnits === "string" ? BigInt(baseUnits) : baseUnits;
  const divisor = 1_000_000n;
  const whole = value / divisor;
  const frac = (value % divisor).toString().padStart(6, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
}

/** Shorten an EVM address: 0x1234…abcd */
export function shortAddress(address?: string | null): string {
  if (!address) return "—";
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

/** Relative "x ago" timestamp. */
export function timeAgo(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/** Snowtrace testnet tx URL. */
export function fujiTxUrl(txHash: string): string {
  return `https://testnet.snowtrace.io/tx/${txHash}`;
}
