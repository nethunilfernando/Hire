import type { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { userId } from '../middleware/auth.js';
import { fileUrl } from '../middleware/upload.js';
import { badRequest } from '../utils/errors.js';
import { toMe } from '../utils/serialize.js';
import { updateMeSchema } from '../validators/user.js';

const include = { workerProfile: { select: { id: true } } } as const;

export async function updateMe(req: Request, res: Response) {
  const data = updateMeSchema.parse(req.body);
  const user = await prisma.user.update({ where: { id: userId(req) }, data, include });
  res.json(toMe(user));
}

export async function uploadAvatar(req: Request, res: Response) {
  if (!req.file) throw badRequest('Please choose an image');
  const user = await prisma.user.update({
    where: { id: userId(req) },
    data: { avatarUrl: fileUrl(req.file.filename) },
    include,
  });
  res.json(toMe(user));
}
