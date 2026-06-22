import { SchemaType, type Schema } from "@google/generative-ai";
import { z, type ZodTypeAny } from "zod";
import { getModel, withRetry } from "./client.js";
import { createLogger } from "../lib/logger.js";

const log = createLogger("gemini-structured");

/**
 * Constrained JSON generation. Converts a Zod schema to a Gemini responseSchema
 * so the model returns well-formed JSON, then validates the response with Zod
 * (the source of truth). Retries on parse/validation failure.
 */
export async function generateStructured<S extends ZodTypeAny>(params: {
  system?: string;
  prompt: string;
  schema: S;
  temperature?: number;
}): Promise<z.infer<S>> {
  const responseSchema = zodToGeminiSchema(params.schema);
  const model = getModel({
    system: params.system,
    temperature: params.temperature ?? 0.3,
    json: true,
    responseSchema,
  });

  return withRetry(async () => {
    const result = await model.generateContent(params.prompt);
    const raw = result.response.text();
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      // Recover JSON embedded in stray text/markdown fences.
      json = JSON.parse(extractJson(raw));
    }
    const parsed = params.schema.safeParse(json);
    if (!parsed.success) {
      log.warn("Structured validation failed", {
        issues: parsed.error.issues.map((i) => i.message),
      });
      throw new Error(
        `Schema validation failed: ${parsed.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ")}`
      );
    }
    return parsed.data as z.infer<S>;
  });
}

/** Strips markdown fences / surrounding prose to isolate a JSON object/array. */
function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) return fenced[1].trim();
  const start = text.search(/[[{]/);
  const end = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
  if (start !== -1 && end !== -1 && end > start) {
    return text.slice(start, end + 1);
  }
  return text;
}

/**
 * Converts a (subset of) Zod schema into a Gemini Schema. Supports the shapes
 * used by AgentPayHub: objects, arrays, strings, numbers, integers, booleans,
 * enums, and the wrappers default/optional/nullable.
 */
export function zodToGeminiSchema(schema: ZodTypeAny): Schema {
  const def = schema._def as { typeName: string } & Record<string, unknown>;

  switch (def.typeName) {
    case "ZodObject": {
      const shape = (schema as z.ZodObject<z.ZodRawShape>).shape;
      const properties: Record<string, Schema> = {};
      const required: string[] = [];
      for (const [key, value] of Object.entries(shape)) {
        const child = value as ZodTypeAny;
        properties[key] = zodToGeminiSchema(child);
        if (!isOptional(child)) required.push(key);
      }
      return {
        type: SchemaType.OBJECT,
        properties,
        required,
      } as Schema;
    }

    case "ZodArray": {
      const element = (schema as z.ZodArray<ZodTypeAny>).element;
      return {
        type: SchemaType.ARRAY,
        items: zodToGeminiSchema(element),
      } as Schema;
    }

    case "ZodString":
      return { type: SchemaType.STRING } as Schema;

    case "ZodNumber": {
      const checks = (def.checks as { kind: string }[] | undefined) ?? [];
      const isInt = checks.some((c) => c.kind === "int");
      return {
        type: isInt ? SchemaType.INTEGER : SchemaType.NUMBER,
      } as Schema;
    }

    case "ZodBoolean":
      return { type: SchemaType.BOOLEAN } as Schema;

    case "ZodEnum":
      return {
        type: SchemaType.STRING,
        enum: (def.values as string[]) ?? [],
      } as unknown as Schema;

    case "ZodDefault":
      return zodToGeminiSchema((def.innerType as ZodTypeAny));

    case "ZodOptional":
    case "ZodNullable":
      return zodToGeminiSchema((def.innerType as ZodTypeAny));

    default:
      // Fallback: let the model return a string.
      return { type: SchemaType.STRING } as Schema;
  }
}

function isOptional(schema: ZodTypeAny): boolean {
  const tn = (schema._def as { typeName: string }).typeName;
  return tn === "ZodOptional" || tn === "ZodDefault" || tn === "ZodNullable";
}
