import { DateTime } from 'luxon';
import type { Client, DistributionClient } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { isClientOpen, startOfClientDay } from './availability';

type Membership = DistributionClient & { client: Client };

export interface ClientEvaluation {
  clientId: number;
  clientName: string;
  percentage: number;
  sentToday: number;
  eligible: boolean;
  reason: string | null;
  targetAfterLead: number | null;
  deficit: number | null;
}

export interface SelectionResult {
  /** Chosen client id, or null when no eligible client exists. */
  clientId: number | null;
  /** Per-client breakdown, useful for debugging and the distribution detail view. */
  evaluations: ClientEvaluation[];
}

/** Count leads already SENT to a client during "today" in the client's timezone. */
async function countSentToday(client: Client, now: DateTime): Promise<number> {
  return prisma.lead.count({
    where: {
      clientId: client.id,
      status: 'sent',
      createdAt: { gte: startOfClientDay(client, now) },
    },
  });
}

/**
 * Decide which client should receive the next lead for a distribution.
 *
 * Eligibility: client active + membership active + under daily cap + currently
 * open in its timezone (working day and open hours).
 *
 * Selection (per spec):
 *   targetAfterLead = (totalSentToday + 1) * percentage / 100
 *   deficit         = targetAfterLead - clientSentToday
 * The eligible client with the highest deficit wins; ties break toward the
 * client with fewer leads sent today. `totalSentToday` sums only eligible
 * clients, since only they take part in the calculation.
 */
export async function selectClientForLead(
  distributionId: number,
  now: DateTime = DateTime.utc(),
): Promise<SelectionResult> {
  const memberships = (await prisma.distributionClient.findMany({
    where: { distributionId },
    include: { client: true },
  })) as Membership[];

  const evaluations: ClientEvaluation[] = [];
  const eligible: { membership: Membership; sentToday: number }[] = [];

  for (const membership of memberships) {
    const { client } = membership;
    const sentToday = await countSentToday(client, now);

    let reason: string | null = null;
    if (!membership.active) reason = 'Inactive in distribution';
    else if (!client.active) reason = 'Client inactive';
    else if (client.dailyCap > 0 && sentToday >= client.dailyCap) reason = 'Daily cap reached';
    else if (!isClientOpen(client, now)) reason = 'Closed (timezone / hours / day)';

    const isEligible = reason === null;
    if (isEligible) eligible.push({ membership, sentToday });

    evaluations.push({
      clientId: client.id,
      clientName: client.name,
      percentage: membership.percentage,
      sentToday,
      eligible: isEligible,
      reason,
      targetAfterLead: null,
      deficit: null,
    });
  }

  if (eligible.length === 0) {
    return { clientId: null, evaluations };
  }

  const totalSentToday = eligible.reduce((sum, e) => sum + e.sentToday, 0);

  let best: { clientId: number; deficit: number; sentToday: number } | null = null;
  for (const { membership, sentToday } of eligible) {
    const targetAfterLead = ((totalSentToday + 1) * membership.percentage) / 100;
    const deficit = targetAfterLead - sentToday;

    const evaluation = evaluations.find((e) => e.clientId === membership.clientId)!;
    evaluation.targetAfterLead = targetAfterLead;
    evaluation.deficit = deficit;

    const better =
      best === null ||
      deficit > best.deficit ||
      (deficit === best.deficit && sentToday < best.sentToday);
    if (better) {
      best = { clientId: membership.clientId, deficit, sentToday };
    }
  }

  return { clientId: best!.clientId, evaluations };
}
