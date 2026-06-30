import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import { leadSubmitSchema, manualAssignSchema } from '../validators';
import { getClientIp } from '../utils/clientIp';
import { submitLead, manualAssignLead } from '../services/leadService';

/** GET /api/leads — all submitted leads (optionally filtered by ?status=). */
export async function listLeads(req: Request, res: Response) {
  const status = req.query.status as string | undefined;
  const where = status ? { status: status as never } : {};

  const leads = await prisma.lead.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { client: { select: { id: true, name: true } } },
  });
  res.json({ leads });
}

/** GET /api/leads/stats — dashboard counts by status. */
export async function leadStats(_req: Request, res: Response) {
  const [grouped, totalLeads, totalClients, form, distribution] = await Promise.all([
    prisma.lead.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.lead.count(),
    prisma.client.count(),
    prisma.form.findFirst(),
    prisma.distribution.findFirst(),
  ]);

  const byStatus = { sent: 0, unsent: 0, duplicate: 0, failed: 0 };
  for (const row of grouped) {
    byStatus[row.status as keyof typeof byStatus] = row._count._all;
  }

  res.json({
    totalLeads,
    totalClients,
    byStatus,
    hasForm: Boolean(form),
    hasDistribution: Boolean(distribution),
  });
}

/** POST /api/leads/:id/assign — admin manually assigns an unsent lead. */
export async function assignLead(req: Request, res: Response) {
  const id = Number(req.params.id);
  const { clientId } = manualAssignSchema.parse(req.body);
  const lead = await manualAssignLead(id, clientId);
  res.json({ lead });
}

/**
 * POST /api/public/:slug — PUBLIC endpoint. A visitor submits the form; we
 * capture their IP and run the distribution workflow.
 */
export async function submitPublicLead(req: Request, res: Response) {
  const { slug } = req.params;
  const form = await prisma.form.findUnique({ where: { slug } });
  if (!form) throw AppError.notFound('Form not found');

  const parsed = leadSubmitSchema.parse(req.body);
  const lead = await submitLead({
    name: parsed.name,
    email: parsed.email,
    phone: parsed.phone || undefined,
    ipAddress: getClientIp(req),
  });

  // Public response stays minimal — we don't leak which client was assigned.
  res.status(201).json({ success: true, status: lead.status });
}
