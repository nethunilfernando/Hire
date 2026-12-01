import type { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { insensitive, prisma } from '../config/db.js';
import { userId } from '../middleware/auth.js';
import { fileUrl } from '../middleware/upload.js';
import { isMockPayments } from '../services/payment/index.js';
import { badRequest, notFound } from '../utils/errors.js';
import { param } from '../utils/params.js';
import { publicUserSelect } from '../utils/serialize.js';
import { portfolioItemSchema, searchWorkersSchema, workerProfileSchema } from '../validators/worker.js';

const cardSelect = {
  id: true,
  headline: true,
  location: true,
  hourlyRate: true,
  fixedRateFrom: true,
  experienceYears: true,
  ratingAvg: true,
  ratingCount: true,
  isVerified: true,
  isAvailable: true,
  user: { select: { id: true, name: true, avatarUrl: true } },
  category: { select: { id: true, name: true, slug: true, icon: true } },
  specialities: { select: { speciality: { select: { id: true, name: true } } } },
} satisfies Prisma.WorkerProfileSelect;

const fullInclude = {
  user: { select: publicUserSelect },
  category: true,
  specialities: { include: { speciality: true } },
  portfolio: { orderBy: { createdAt: 'desc' } },
} satisfies Prisma.WorkerProfileInclude;

type Card = Prisma.WorkerProfileGetPayload<{ select: typeof cardSelect }>;
type Full = Prisma.WorkerProfileGetPayload<{ include: typeof fullInclude }>;

function formatCard(p: Card) {
  return { ...p, specialities: p.specialities.map((s) => s.speciality) };
}

function formatFull(p: Full) {
  const { payoutAccountId, ...rest } = p;
  return {
    ...rest,
    hasPayoutAccount: Boolean(payoutAccountId),
    skills: p.skills ? p.skills.split(',') : [],
    specialities: p.specialities.map((s) => s.speciality),
  };
}

export async function searchWorkers(req: Request, res: Response) {
  const f = searchWorkersSchema.parse(req.query);
  const and: Prisma.WorkerProfileWhereInput[] = [{ user: { isBanned: false } }];

  if (f.category) and.push({ category: { slug: f.category } });
  if (f.speciality) and.push({ specialities: { some: { specialityId: f.speciality } } });
  if (f.location) and.push({ location: { contains: f.location, ...insensitive } });
  if (f.minRating) and.push({ ratingAvg: { gte: f.minRating } });
  if (f.minRate !== undefined || f.maxRate !== undefined) {
    const range = { gte: f.minRate, lte: f.maxRate };
    and.push({ OR: [{ hourlyRate: range }, { hourlyRate: null, fixedRateFrom: range }] });
  }
  if (f.q) {
    const text = { contains: f.q, ...insensitive };
    and.push({
      OR: [
        { headline: text },
        { bio: text },
        { skills: text },
        { user: { name: text } },
        { category: { name: text } },
        { specialities: { some: { speciality: { name: text } } } },
      ],
    });
  }

  const orderBy: Prisma.WorkerProfileOrderByWithRelationInput[] = {
    rating: [{ ratingAvg: 'desc' as const }, { ratingCount: 'desc' as const }],
    price_low: [{ hourlyRate: { sort: 'asc' as const, nulls: 'last' as const } }],
    price_high: [{ hourlyRate: { sort: 'desc' as const, nulls: 'last' as const } }],
    newest: [{ createdAt: 'desc' as const }],
  }[f.sort];

  const where = { AND: and };
  const [items, total] = await Promise.all([
    prisma.workerProfile.findMany({
      where,
      select: cardSelect,
      orderBy,
      skip: (f.page - 1) * f.pageSize,
      take: f.pageSize,
    }),
    prisma.workerProfile.count({ where }),
  ]);
  res.json({ items: items.map(formatCard), total, page: f.page, pageSize: f.pageSize });
}

export async function getWorker(req: Request, res: Response) {
  const profile = await prisma.workerProfile.findUnique({ where: { id: param(req, 'id') }, include: fullInclude });
  if (!profile) throw notFound('Worker not found');
  const completedJobs = await prisma.booking.count({ where: { workerId: profile.userId, status: 'RELEASED' } });
  res.json({ ...formatFull(profile), completedJobs });
}

export async function getWorkerReviews(req: Request, res: Response) {
  const profile = await prisma.workerProfile.findUnique({ where: { id: param(req, 'id') } });
  if (!profile) throw notFound('Worker not found');
  const reviews = await prisma.review.findMany({
    where: { targetId: profile.userId },
    include: { author: { select: publicUserSelect }, booking: { select: { title: true } } },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json(reviews);
}

export async function getMyProfile(req: Request, res: Response) {
  const profile = await prisma.workerProfile.findUnique({ where: { userId: userId(req) }, include: fullInclude });
  if (!profile) {
    res.json(null);
    return;
  }
  res.json({ ...formatFull(profile), payoutsRequired: !isMockPayments });
}

export async function saveMyProfile(req: Request, res: Response) {
  const data = workerProfileSchema.parse(req.body);
  const me = userId(req);

  const category = await prisma.category.findUnique({
    where: { id: data.categoryId },
    include: { specialities: { select: { id: true } } },
  });
  if (!category) throw badRequest('Please choose a valid category');
  const allowed = new Set(category.specialities.map((s) => s.id));
  const specialityIds = [...new Set(data.specialityIds)].filter((id) => allowed.has(id));
  if (data.hourlyRate == null && data.fixedRateFrom == null) {
    throw badRequest('Please set an hourly rate or a starting fixed price');
  }

  const fields = {
    headline: data.headline,
    bio: data.bio,
    categoryId: data.categoryId,
    hourlyRate: data.hourlyRate ?? null,
    fixedRateFrom: data.fixedRateFrom ?? null,
    experienceYears: data.experienceYears,
    location: data.location,
    availability: data.availability ?? null,
    isAvailable: data.isAvailable,
    skills: [...new Set(data.skills.map((s) => s.replaceAll(',', ' ')))].join(','),
  };

  const profile = await prisma.$transaction(async (tx) => {
    const saved = await tx.workerProfile.upsert({
      where: { userId: me },
      create: { ...fields, userId: me },
      update: fields,
    });
    await tx.workerSpeciality.deleteMany({ where: { workerProfileId: saved.id } });
    if (specialityIds.length) {
      await tx.workerSpeciality.createMany({
        data: specialityIds.map((specialityId) => ({ workerProfileId: saved.id, specialityId })),
      });
    }
    return tx.workerProfile.findUniqueOrThrow({ where: { id: saved.id }, include: fullInclude });
  });
  res.json({ ...formatFull(profile), payoutsRequired: !isMockPayments });
}

async function myProfileOrThrow(req: Request) {
  const profile = await prisma.workerProfile.findUnique({ where: { userId: userId(req) } });
  if (!profile) throw badRequest('Create your worker profile first');
  return profile;
}

export async function addPortfolioItem(req: Request, res: Response) {
  const profile = await myProfileOrThrow(req);
  if (!req.file) throw badRequest('Please choose an image');
  const data = portfolioItemSchema.parse(req.body);
  const count = await prisma.portfolioItem.count({ where: { workerProfileId: profile.id } });
  if (count >= 20) throw badRequest('You can have up to 20 portfolio items');
  const item = await prisma.portfolioItem.create({
    data: { ...data, imageUrl: fileUrl(req.file.filename), workerProfileId: profile.id },
  });
  res.status(201).json(item);
}

export async function deletePortfolioItem(req: Request, res: Response) {
  const profile = await myProfileOrThrow(req);
  const { count } = await prisma.portfolioItem.deleteMany({
    where: { id: param(req, 'itemId'), workerProfileId: profile.id },
  });
  if (count === 0) throw notFound('Portfolio item not found');
  res.json({ ok: true });
}
