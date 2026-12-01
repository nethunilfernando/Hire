import type { NextFunction, Request, Response } from 'express';
import { forbidden, unauthorized } from '../utils/errors.js';
import { type AccessPayload, verifyAccessToken } from '../utils/tokens.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AccessPayload;
    }
  }
}

function readToken(req: Request) {
  const header = req.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7) : null;
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = readToken(req);
  if (!token) throw unauthorized();
  try {
    req.user = verifyAccessToken(token);
  } catch {
    throw unauthorized('Session expired, please log in again');
  }
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'ADMIN') throw forbidden();
  next();
}

/** The logged-in user's id. Only call after requireAuth. */
export function userId(req: Request) {
  if (!req.user) throw unauthorized();
  return req.user.sub;
}
