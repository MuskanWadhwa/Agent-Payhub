import "dotenv/config";
import { z } from "zod";

/**
 * Centralized, validated environment configuration.
 * Fails fast at boot if a required variable is missing or malformed.
 */
const EnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  // Gemini
  GEMINI_API_KEY: z.string().min(1, "GEMINI_API_KEY is required"),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),

  // Avalanche Fuji
  FUJI_RPC_URL: z
    .string()
    .url()
    .default("https://api.avax-test.network/ext/bc/C/rpc"),
  CHAIN_ID: z.coerce.number().int().default(43113),
  ORCHESTRATOR_PRIVATE_KEY: z
    .string()
    .regex(/^0x[0-9a-fA-F]{64}$/, "ORCHESTRATOR_PRIVATE_KEY must be 0x + 64 hex")
    .optional(),

  // Contracts (set after Phase 3 deploy)
  AGENT_REGISTRY_ADDRESS: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/)
    .optional(),
  REPUTATION_REGISTRY_ADDRESS: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/)
    .optional(),
  VALIDATION_REGISTRY_ADDRESS: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/)
    .optional(),
  PAYMENT_ESCROW_ADDRESS: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/)
    .optional(),

  // x402 / USDC
  USDC_ADDRESS: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/)
    .default("0x5425890298aed601595a70AB815c96711a31Bc65"),
  X402_FACILITATOR_URL: z.string().url().default("https://x402.org/facilitator"),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment configuration:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

/** True when on-chain features are fully configured. */
export const chainEnabled = Boolean(
  env.ORCHESTRATOR_PRIVATE_KEY &&
    env.AGENT_REGISTRY_ADDRESS &&
    env.REPUTATION_REGISTRY_ADDRESS &&
    env.PAYMENT_ESCROW_ADDRESS
);
