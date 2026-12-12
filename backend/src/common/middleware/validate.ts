import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodTypeAny } from 'zod';

type RequestPart = 'body' | 'query' | 'params';

/**
 * Builds middleware that validates one request part with Zod and replaces it
 * with the parsed value, so downstream handlers receive typed data.
 */
export function validate(schema: ZodTypeAny, part: RequestPart = 'body'): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      next(result.error);
      return;
    }
    if (part === 'query') {
      // Express 5 makes req.query read-only; stash the parsed value instead.
      (req as Request & { validatedQuery?: unknown }).validatedQuery = result.data;
    } else {
      req[part] = result.data;
    }
    next();
  };
}
