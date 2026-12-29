import type { Request } from 'express';

/** cookie-parser can also produce objects, so anything but a string is ignored. */
export function readCookie(request: Request, name: string): string | undefined {
  const cookies = request.cookies as Record<string, unknown>;
  const value = cookies[name];
  return typeof value === 'string' && value !== '' ? value : undefined;
}
