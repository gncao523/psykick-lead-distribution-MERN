import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import { clientCreateSchema, clientUpdateSchema } from '../validators';

/** GET /api/clients — list all clients with their total lead count. */
export async function listClients(_req: Request, res: Response) {
  const clients = await prisma.client.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { leads: true } } },
  });
  res.json({ clients });
}

/** GET /api/clients/:id — single client. */
export async function getClient(req: Request, res: Response) {
  const id = Number(req.params.id);
  const client = await prisma.client.findUnique({
    where: { id },
    include: { _count: { select: { leads: true } } },
  });
  if (!client) throw AppError.notFound('Client not found');
  res.json({ client });
}

/** GET /api/clients/:id/leads — every lead this client received. */
export async function getClientLeads(req: Request, res: Response) {
  const id = Number(req.params.id);
  const client = await prisma.client.findUnique({ where: { id } });
  if (!client) throw AppError.notFound('Client not found');

  const leads = await prisma.lead.findMany({
    where: { clientId: id },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ client, leads });
}

/** POST /api/clients — create a client. */
export async function createClient(req: Request, res: Response) {
  const data = clientCreateSchema.parse(req.body);
  const client = await prisma.client.create({ data });
  res.status(201).json({ client });
}

/** PUT /api/clients/:id — update a client. */
export async function updateClient(req: Request, res: Response) {
  const id = Number(req.params.id);
  const data = clientUpdateSchema.parse(req.body);

  const existing = await prisma.client.findUnique({ where: { id } });
  if (!existing) throw AppError.notFound('Client not found');

  const client = await prisma.client.update({ where: { id }, data });
  res.json({ client });
}

/** DELETE /api/clients/:id — remove a client (lead links are nulled). */
export async function deleteClient(req: Request, res: Response) {
  const id = Number(req.params.id);
  const existing = await prisma.client.findUnique({ where: { id } });
  if (!existing) throw AppError.notFound('Client not found');

  await prisma.client.delete({ where: { id } });
  res.status(204).send();
}
