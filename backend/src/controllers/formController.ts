import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import { formCreateSchema } from '../validators';
import { slugify } from '../utils/slug';

/** GET /api/form — return the single form (or null if none exists). */
export async function getForm(_req: Request, res: Response) {
  const form = await prisma.form.findFirst({ include: { distribution: true } });
  res.json({ form });
}

/**
 * POST /api/form — create the single lead form. Only one form may ever exist.
 */
export async function createForm(req: Request, res: Response) {
  const { name } = formCreateSchema.parse(req.body);

  const existing = await prisma.form.findFirst();
  if (existing) {
    throw AppError.conflict('A form already exists. Only one form can be created.');
  }

  const slug = slugify(name);
  if (!slug) {
    throw AppError.badRequest('Form name must contain at least one letter or number.');
  }

  const form = await prisma.form.create({ data: { name, slug } });
  res.status(201).json({ form });
}

/**
 * GET /api/form/public/:slug — public lookup used by the form page to render
 * the form. No authentication required.
 */
export async function getPublicForm(req: Request, res: Response) {
  const { slug } = req.params;
  const form = await prisma.form.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true },
  });
  if (!form) throw AppError.notFound('Form not found');
  res.json({ form });
}
