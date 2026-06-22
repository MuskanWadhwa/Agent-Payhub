import {
  GoogleGenerativeAI,
  type GenerativeModel,
  HarmCategory,
  HarmBlockThreshold,
} from "@google/generative-ai";
import { env } from "../lib/env.js";
import { createLogger } from "../lib/logger.js";

const log = createLogger("gemini");

/**
 * Google Gemini 2.5 Flash client. A single GoogleGenerativeAI instance is
 * shared; models are created per-call so generation config (temperature,
 * structured output) can vary by use case.
 */
const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);

// Permissive safety settings — the marketplace generates broad task content.
const SAFETY_SETTINGS = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
];

export function getModel(params?: {
  system?: string;
  temperature?: number;
  json?: boolean;
  responseSchema?: unknown;
}): GenerativeModel {
  return genAI.getGenerativeModel({
    model: env.GEMINI_MODEL,
    systemInstruction: params?.system,
    safetySettings: SAFETY_SETTINGS,
    generationConfig: {
      temperature: params?.temperature ?? 0.7,
      maxOutputTokens: 8192,
      ...(params?.json
        ? {
            responseMimeType: "application/json",
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ...(params.responseSchema
              ? { responseSchema: params.responseSchema as any }
              : {}),
          }
        : {}),
    },
  });
}

export interface GenerateTextResult {
  text: string;
  tokensUsed: number;
}

/**
 * Plain text generation. Used by specialists and the lead synthesis step.
 * Retries once on transient errors.
 */
export async function generateText(params: {
  system?: string;
  prompt: string;
  temperature?: number;
}): Promise<GenerateTextResult> {
  const model = getModel({
    system: params.system,
    temperature: params.temperature,
  });

  return withRetry(async () => {
    const result = await model.generateContent(params.prompt);
    const response = result.response;
    const text = response.text();
    const tokensUsed = response.usageMetadata?.totalTokenCount ?? 0;
    if (!text || text.trim().length === 0) {
      throw new Error("Empty Gemini response");
    }
    return { text, tokensUsed };
  });
}

/** Simple retry wrapper for transient Gemini/network failures. */
export async function withRetry<T>(
  fn: () => Promise<T>,
  attempts = 2
): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      log.warn(`Gemini call failed (attempt ${i + 1}/${attempts})`, {
        err: String(err),
      });
      if (i < attempts - 1) {
        await new Promise((r) => setTimeout(r, 500 * (i + 1)));
      }
    }
  }
  throw lastErr;
}
