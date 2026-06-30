import { DateTime } from 'luxon';
import type { Lead } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import { selectClientForLead } from './distribution';

export interface SubmitLeadInput {
  name: string;
  email: string; // already trimmed + lowercased by the validator
  phone?: string;
  ipAddress: string;
}

/**
 * Full public-form submission workflow:
 *  1. Save the lead (name, email, phone, form name, created date, visitor IP).
 *  2. Detect duplicates — an email previously assigned to any client.
 *  3. Run the one distribution attached to the form and assign an eligible client.
 *  4. Fall back to `unsent` when no distribution or no eligible client exists.
 */
export async function submitLead(input: SubmitLeadInput): Promise<Lead> {
  const form = await prisma.form.findFirst({ include: { distribution: true } });
  if (!form) {
    throw AppError.badRequest('No form has been created yet.');
  }

  const email = input.email.trim().toLowerCase();

  // 1. Persist the raw lead first so nothing is lost, even if assignment fails.
  let lead = await prisma.lead.create({
    data: {
      name: input.name,
      email,
      phone: input.phone || null,
      ipAddress: input.ipAddress,
      formName: form.name,
      formId: form.id,
      distributionId: form.distribution?.id ?? null,
      status: 'unsent',
    },
  });

  // 2. Duplicate prevention: was this email ever assigned to a client before?
  const priorAssignment = await prisma.lead.findFirst({
    where: { email, clientId: { not: null }, id: { not: lead.id } },
  });
  if (priorAssignment) {
    return prisma.lead.update({ where: { id: lead.id }, data: { status: 'duplicate' } });
  }

  // 3. Need a distribution to assign anything.
  if (!form.distribution) {
    return lead; // remains unsent
  }

  // 4. Run the distribution engine and assign, or leave unsent.
  try {
    const { clientId } = await selectClientForLead(form.distribution.id, DateTime.utc());
    if (clientId === null) {
      return lead; // no eligible client -> unsent
    }
    lead = await prisma.lead.update({
      where: { id: lead.id },
      data: { status: 'sent', clientId },
    });
    return lead;
  } catch (err) {
    // Unexpected failure during assignment -> mark as failed for visibility.
    // eslint-disable-next-line no-console
    console.error('Lead distribution failed:', err);
    return prisma.lead.update({ where: { id: lead.id }, data: { status: 'failed' } });
  }
}

/**
 * Admin manual assignment of an unsent lead to a chosen client. Respects the
 * duplicate-email invariant: a lead whose email is already assigned elsewhere
 * cannot be assigned again.
 */
export async function manualAssignLead(leadId: number, clientId: number): Promise<Lead> {
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) throw AppError.notFound('Lead not found');
  if (lead.status !== 'unsent') {
    throw AppError.badRequest('Only unsent leads can be manually assigned.');
  }

  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client) throw AppError.notFound('Client not found');

  const priorAssignment = await prisma.lead.findFirst({
    where: { email: lead.email, clientId: { not: null }, id: { not: lead.id } },
  });
  if (priorAssignment) {
    throw AppError.conflict('This email is already assigned to a client.');
  }

  return prisma.lead.update({
    where: { id: leadId },
    data: { status: 'sent', clientId },
  });
}
