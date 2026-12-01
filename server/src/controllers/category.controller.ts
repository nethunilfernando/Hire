import type { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { badRequest, notFound } from '../utils/errors.js';
import { param } from '../utils/params.js';
import { slugify } from '../utils/slug.js';
import { categorySchema, specialitySchema } from '../validators/category.js';

const include = {
  specialities: { orderBy: { name: 'asc' } },
  _count: { select: { workers: true } },
} as const;

export async function listCategories(_req: Request, res: Response) {
  const categories = await prisma.category.findMany({ include, orderBy: { name: 'asc' } });
  res.json(categories);
}

export async function getCategory(req: Request, res: Response) {
  const category = await prisma.category.findUnique({ where: { slug: param(req, 'slug') }, include });
  if (!category) throw notFound('Category not found');
  res.json(category);
}

export async function createCategory(req: Request, res: Response) {
  const data = categorySchema.parse(req.body);
  const category = await prisma.category.create({ data: { ...data, slug: slugify(data.name) }, include });
  res.status(201).json(category);
}

export async function updateCategory(req: Request, res: Response) {
  const data = categorySchema.partial().parse(req.body);
  const category = await prisma.category.update({
    where: { id: param(req, 'id') },
    data: { ...data, ...(data.name ? { slug: slugify(data.name) } : {}) },
    include,
  });
  res.json(category);
}

export async function deleteCategory(req: Request, res: Response) {
  const id = param(req, 'id');
  const workers = await prisma.workerProfile.count({ where: { categoryId: id } });
  if (workers > 0) throw badRequest(`This category has ${workers} worker(s). Move them before deleting it.`);
  await prisma.category.delete({ where: { id } });
  res.json({ ok: true });
}

export async function addSpeciality(req: Request, res: Response) {
  const { name } = specialitySchema.parse(req.body);
  const speciality = await prisma.speciality.create({ data: { name, categoryId: param(req, 'id') } });
  res.status(201).json(speciality);
}

export async function deleteSpeciality(req: Request, res: Response) {
  await prisma.speciality.delete({ where: { id: param(req, 'specialityId') } });
  res.json({ ok: true });
}
