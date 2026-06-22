import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny, infer as ZodInfer } from "zod";

/**
 * Validates `req.body` against a Zod schema, replacing it with the parsed
 * (typed, coerced) value. Throws ZodError -> handled by errorHandler.
 */
export function validateBody<S extends ZodTypeAny>(schema: S) {
  return (req: Request, _res: Response, next: NextFunction) => {
    req.body = schema.parse(req.body) as ZodInfer<S>;
    next();
  };
}

export function validateQuery<S extends ZodTypeAny>(schema: S) {
  return (req: Request, _res: Response, next: NextFunction) => {
    // Express 4 query is read-only via the getter; attach parsed copy.
    (req as Request & { validatedQuery: ZodInfer<S> }).validatedQuery =
      schema.parse(req.query);
    next();
  };
}
