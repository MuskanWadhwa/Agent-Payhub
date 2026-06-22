/** Cross-package constants for AgentPayHub. */

export const CHAIN = {
  FUJI_ID: 43113,
  FUJI_RPC: "https://api.avax-test.network/ext/bc/C/rpc",
  SNOWTRACE: "https://testnet.snowtrace.io",
  USDC_FUJI: "0x5425890298aed601595a70AB815c96711a31Bc65",
  USDC_DECIMALS: 6,
} as const;

export const X402 = {
  NETWORK: "avalanche-fuji",
  SCHEME: "exact",
} as const;

/** Skill vocabulary used for decomposition + discovery. */
export const SKILL_VOCABULARY = [
  "research",
  "analysis",
  "summarization",
  "data",
  "code",
  "typescript",
  "solidity",
  "debugging",
  "architecture",
  "writing",
  "copywriting",
  "documentation",
  "editing",
  "design",
  "ui",
  "ux",
  "branding",
] as const;

export const AGENT_ROLES = ["LEAD", "SPECIALIST", "VALIDATOR"] as const;

/** On-chain enum mappings (mirror the Solidity contracts). */
export const ROLE_ENUM = { LEAD: 0, SPECIALIST: 1, VALIDATOR: 2 } as const;
export const VERDICT_ENUM = { FAIL: 0, PARTIAL: 1, PASS: 2 } as const;
export const ESCROW_STATE = {
  NONE: 0,
  FUNDED: 1,
  RELEASED: 2,
  REFUNDED: 3,
} as const;
