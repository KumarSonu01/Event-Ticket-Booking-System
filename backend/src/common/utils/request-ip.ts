import type { Request } from 'express';

/** Returns the best available address for request audit and throttling keys. */
export function requestIp(req: Request): string {
  return req.ip ?? req.socket.remoteAddress ?? 'unknown';
}
