import { env } from "../lib/env.js";

/**
 * x402 payment scheme helpers.
 *
 * x402 ("HTTP 402 Payment Required") expresses a machine-payable price as a set
 * of PaymentRequirements returned in a 402 response. A paying client retries
 * with an `X-PAYMENT` header carrying a signed payment payload, which the
 * facilitator verifies and settles. For AgentPayHub the settlement asset is
 * USDC on Avalanche Fuji and the recipient is the specialist agent wallet.
 */

export const X402_NETWORK = "avalanche-fuji";
export const X402_SCHEME = "exact";

export interface PaymentRequirements {
  scheme: string;
  network: string;
  /** Amount in USDC base units (6 decimals), as a string. */
  maxAmountRequired: string;
  /** ERC20 asset address (USDC). */
  asset: string;
  /** Recipient address (specialist agent wallet). */
  payTo: string;
  /** Resource being paid for. */
  resource: string;
  description: string;
  /** Seconds the requirement stays valid. */
  maxTimeoutSeconds: number;
  /** Opaque nonce binding this requirement to a single payment. */
  nonce: string;
  extra: Record<string, unknown>;
}

/** RFC-4122-ish nonce without external deps (crypto.randomUUID is global). */
export function makeNonce(): string {
  return globalThis.crypto.randomUUID();
}

/**
 * Build the x402 PaymentRequirements for a subtask payment.
 */
export function buildPaymentRequirements(params: {
  amount: bigint;
  payTo: string;
  resource: string;
  description: string;
  nonce?: string;
}): PaymentRequirements {
  return {
    scheme: X402_SCHEME,
    network: X402_NETWORK,
    maxAmountRequired: params.amount.toString(),
    asset: env.USDC_ADDRESS,
    payTo: params.payTo,
    resource: params.resource,
    description: params.description,
    maxTimeoutSeconds: 300,
    nonce: params.nonce ?? makeNonce(),
    extra: {
      name: "USD Coin",
      symbol: "USDC",
      decimals: 6,
    },
  };
}

/** Shape of the decoded `X-PAYMENT` header a paying client sends. */
export interface PaymentPayload {
  scheme: string;
  network: string;
  asset: string;
  payTo: string;
  amount: string;
  nonce: string;
  /** Payer signature / authorization (EIP-3009 transferWithAuthorization etc.). */
  signature?: string;
  payer?: string;
  txHash?: string;
}

/** Decode a base64-encoded `X-PAYMENT` header into a PaymentPayload. */
export function decodePaymentHeader(header: string): PaymentPayload | null {
  try {
    const json = Buffer.from(header, "base64").toString("utf8");
    return JSON.parse(json) as PaymentPayload;
  } catch {
    return null;
  }
}

/** Encode a PaymentPayload as a base64 `X-PAYMENT` header value. */
export function encodePaymentHeader(payload: PaymentPayload): string {
  return Buffer.from(JSON.stringify(payload)).toString("base64");
}
