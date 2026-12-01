import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Response } from 'express';
import type { Role } from '@prisma/client';
import { env } from '../config/env.js';

export interface AccessPayload {
  sub: string;
  role: Role;
}

interface RefreshPayload {
  sub: string;
  ver: number;
}

export const REFRESH_COOKIE = 'hire_refresh';

export function signAccessToken(userId: string, role: Role) {
  return jwt.sign({ sub: userId, role } satisfies AccessPayload, env.jwtAccessSecret, { expiresIn: '15m' });
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, env.jwtAccessSecret) as AccessPayload;
}

export function signRefreshToken(userId: string, tokenVersion: number) {
  return jwt.sign({ sub: userId, ver: tokenVersion } satisfies RefreshPayload, env.jwtRefreshSecret, { expiresIn: '7d' });
}

export function verifyRefreshToken(token: string) {
  return jwt.verify(token, env.jwtRefreshSecret) as RefreshPayload;
}

export function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
}

export function randomToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function sha256(value: string) {
  return crypto.createHash('sha256').update(value).digest('hex');
}
