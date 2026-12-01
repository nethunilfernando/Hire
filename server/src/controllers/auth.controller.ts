import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { env } from '../config/env.js';
import { userId } from '../middleware/auth.js';
import { sendEmail } from '../services/email.service.js';
import { badRequest, conflict, forbidden, unauthorized } from '../utils/errors.js';
import { toMe } from '../utils/serialize.js';
import {
  REFRESH_COOKIE,
  clearRefreshCookie,
  randomToken,
  setRefreshCookie,
  sha256,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/auth.js';

const userWithProfile = { workerProfile: { select: { id: true } } } as const;

async function startSession(res: Response, userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, include: userWithProfile });
  setRefreshCookie(res, signRefreshToken(user.id, user.tokenVersion));
  return { accessToken: signAccessToken(user.id, user.role), user: toMe(user) };
}

export async function register(req: Request, res: Response) {
  const data = registerSchema.parse(req.body);
  if (await prisma.user.findUnique({ where: { email: data.email } })) {
    throw conflict('An account with this email already exists');
  }
  const user = await prisma.user.create({
    data: { name: data.name, email: data.email, passwordHash: await bcrypt.hash(data.password, 10) },
  });
  res.status(201).json(await startSession(res, user.id));
}

export async function login(req: Request, res: Response) {
  const data = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: data.email } });
  if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) {
    throw unauthorized('Incorrect email or password');
  }
  if (user.isBanned) throw forbidden('This account has been suspended');
  res.json(await startSession(res, user.id));
}

export async function refresh(req: Request, res: Response) {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) {
    // Not logged in. Not an error, so the browser console stays clean for guests.
    res.status(204).end();
    return;
  }
  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    clearRefreshCookie(res);
    throw unauthorized('Session expired');
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || user.tokenVersion !== payload.ver || user.isBanned) {
    clearRefreshCookie(res);
    throw unauthorized('Session expired');
  }
  res.json(await startSession(res, user.id));
}

export async function logout(_req: Request, res: Response) {
  clearRefreshCookie(res);
  res.json({ ok: true });
}

export async function me(req: Request, res: Response) {
  const user = await prisma.user.findUnique({ where: { id: userId(req) }, include: userWithProfile });
  if (!user) throw unauthorized();
  res.json(toMe(user));
}

export async function forgotPassword(req: Request, res: Response) {
  const { email } = forgotPasswordSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    const token = randomToken();
    await prisma.user.update({
      where: { id: user.id },
      data: { resetTokenHash: sha256(token), resetTokenExpires: new Date(Date.now() + 60 * 60 * 1000) },
    });
    await sendEmail({
      to: user.email,
      subject: 'Reset your Hire password',
      text: `Hi ${user.name},\n\nReset your password here (valid for 1 hour):\n${env.clientUrl}/reset-password?token=${token}`,
    });
  }
  // Same response either way so nobody can check which emails are registered.
  res.json({ message: 'If that email is registered, a reset link has been sent.' });
}

export async function resetPassword(req: Request, res: Response) {
  const { token, password } = resetPasswordSchema.parse(req.body);
  const user = await prisma.user.findFirst({
    where: { resetTokenHash: sha256(token), resetTokenExpires: { gt: new Date() } },
  });
  if (!user) throw badRequest('This reset link is invalid or has expired');
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(password, 10),
      resetTokenHash: null,
      resetTokenExpires: null,
      tokenVersion: { increment: 1 },
    },
  });
  res.json({ message: 'Password updated. You can now log in.' });
}

export async function changePassword(req: Request, res: Response) {
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId(req) } });
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) throw badRequest('Current password is incorrect');
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(newPassword, 10), tokenVersion: { increment: 1 } },
  });
  // Other sessions are now signed out; keep this one going.
  res.json(await startSession(res, user.id));
}
