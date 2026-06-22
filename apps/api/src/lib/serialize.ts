/**
 * Recursively converts BigInt values to strings so Prisma records can be
 * returned as JSON. Dates are left as-is (Express JSON serializes them to ISO).
 */
export function serialize<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === "bigint" ? v.toString() : v
    )
  );
}
