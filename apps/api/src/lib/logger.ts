/**
 * Tiny structured logger. Avoids a heavy dependency for the MVP while keeping
 * a consistent, greppable log format.
 */
type Level = "debug" | "info" | "warn" | "error";

function emit(level: Level, scope: string, message: string, meta?: unknown) {
  const ts = new Date().toISOString();
  const base = `[${ts}] ${level.toUpperCase().padEnd(5)} (${scope}) ${message}`;
  const line = meta !== undefined ? `${base} ${safe(meta)}` : base;
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

function safe(meta: unknown): string {
  try {
    return JSON.stringify(meta, (_k, v) =>
      typeof v === "bigint" ? v.toString() : v
    );
  } catch {
    return String(meta);
  }
}

export function createLogger(scope: string) {
  return {
    debug: (m: string, meta?: unknown) => emit("debug", scope, m, meta),
    info: (m: string, meta?: unknown) => emit("info", scope, m, meta),
    warn: (m: string, meta?: unknown) => emit("warn", scope, m, meta),
    error: (m: string, meta?: unknown) => emit("error", scope, m, meta),
  };
}

export const logger = createLogger("api");
