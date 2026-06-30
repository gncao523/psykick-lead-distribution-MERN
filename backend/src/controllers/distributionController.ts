import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import { distributionCreateSchema, distributionUpdateSchema } from '../validators';

const NO_FORM_MESSAGE = 'Oops, please create a form first.';

/** Load the one distribution with its client settings, or null. */
async function loadDistribution() {
  return prisma.distribution.findFirst({
    include: {
      form: true,
      clients: { include: { client: true }, orderBy: { id: 'asc' } },
    },
  });
}

/**
 * GET /api/distribution — the single distribution (or null) plus the list of all
 * clients so the admin can pick which ones to include.
 */
export async function getDistribution(_req: Request, res: Response) {
  const distribution = await loadDistribution();
  const allClients = await prisma.client.findMany({ orderBy: { name: 'asc' } });
  res.json({ distribution, allClients });
}

/**
 * POST /api/distribution — create the single distribution. A form must exist
 * first; the distribution auto-attaches to it. Only one distribution allowed.
 */
export async function createDistribution(req: Request, res: Response) {
  const { name, clientIds } = distributionCreateSchema.parse(req.body);

  const form = await prisma.form.findFirst();
  if (!form) {
    throw AppError.badRequest(NO_FORM_MESSAGE);
  }

  const existing = await prisma.distribution.findFirst();
  if (existing) {
    throw AppError.conflict('A distribution already exists. Only one can be created.');
  }

  const distribution = await prisma.distribution.create({
    data: {
      name: name || `${form.name} distribution`,
      formId: form.id,
      clients: {
        create: clientIds.map((clientId) => ({ clientId, percentage: 0, active: true })),
      },
    },
    include: { form: true, clients: { include: { client: true } } },
  });

  res.status(201).json({ distribution });
}

/**
 * PUT /api/distribution — replace the set of included clients and their
 * percentage / active settings.
 */
export async function updateDistribution(req: Request, res: Response) {
  const { clients } = distributionUpdateSchema.parse(req.body);

  const distribution = await prisma.distribution.findFirst();
  if (!distribution) throw AppError.notFound('No distribution exists yet.');

  // Validate every referenced client exists.
  const clientIds = clients.map((c) => c.clientId);
  const found = await prisma.client.findMany({ where: { id: { in: clientIds } } });
  if (found.length !== new Set(clientIds).size) {
    throw AppError.badRequest('One or more selected clients do not exist.');
  }

  await prisma.$transaction([
    prisma.distributionClient.deleteMany({ where: { distributionId: distribution.id } }),
    prisma.distributionClient.createMany({
      data: clients.map((c) => ({
        distributionId: distribution.id,
        clientId: c.clientId,
        percentage: c.percentage,
        active: c.active ?? true,
      })),
    }),
  ]);

  const updated = await loadDistribution();
  res.json({ distribution: updated });
}

/**
 * GET /api/distribution/leads — the complete history of leads that passed
 * through the distribution (sent, unsent, duplicate, failed).
 */
export async function getDistributionLeads(_req: Request, res: Response) {
  const distribution = await prisma.distribution.findFirst();
  if (!distribution) throw AppError.notFound('No distribution exists yet.');

  const leads = await prisma.lead.findMany({
    where: { distributionId: distribution.id },
    orderBy: { createdAt: 'desc' },
    include: { client: { select: { id: true, name: true } } },
  });
  res.json({ distribution, leads });
}
