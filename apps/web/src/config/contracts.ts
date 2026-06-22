/** Deployed contract addresses + chain metadata for the frontend. */
export const CHAIN_ID = Number(
  process.env.NEXT_PUBLIC_CHAIN_ID ?? "43113"
);

export const contracts = {
  agentRegistry: process.env.NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS ?? "",
  reputationRegistry:
    process.env.NEXT_PUBLIC_REPUTATION_REGISTRY_ADDRESS ?? "",
  paymentEscrow: process.env.NEXT_PUBLIC_PAYMENT_ESCROW_ADDRESS ?? "",
  usdc:
    process.env.NEXT_PUBLIC_USDC_ADDRESS ??
    "0x5425890298aed601595a70AB815c96711a31Bc65",
} as const;

export const SNOWTRACE = "https://testnet.snowtrace.io";
