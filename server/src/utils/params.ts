import type { Request } from 'express';
import { badRequest } from './errors.js';

/** Read a route parameter as a string (Express 5 types allow string | string[]). */
export function param(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== 'string' || !value) throw badRequest(`Missing parameter: ${name}`);
  return value;
}
