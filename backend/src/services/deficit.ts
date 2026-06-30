/**
 * Pure, dependency-free implementation of the deficit selection rule. Kept
 * separate from the database layer so the core algorithm can be unit-tested.
 *
 *   targetAfterLead = (totalSentToday + 1) * percentage / 100
 *   deficit         = targetAfterLead - sentToday
 *
 * The client with the highest deficit wins; ties break toward fewer sentToday.
 */

export interface DeficitCandidate {
  clientId: number;
  percentage: number;
  sentToday: number;
}

export interface DeficitResult extends DeficitCandidate {
  targetAfterLead: number;
  deficit: number;
}

/** Compute target/deficit for every candidate (only eligible clients should be passed in). */
export function computeDeficits(candidates: DeficitCandidate[]): DeficitResult[] {
  const totalSentToday = candidates.reduce((sum, c) => sum + c.sentToday, 0);
  return candidates.map((c) => {
    const targetAfterLead = ((totalSentToday + 1) * c.percentage) / 100;
    return { ...c, targetAfterLead, deficit: targetAfterLead - c.sentToday };
  });
}

/** Choose the winning client id from a set of eligible candidates, or null if empty. */
export function chooseByDeficit(candidates: DeficitCandidate[]): number | null {
  if (candidates.length === 0) return null;

  const ranked = computeDeficits(candidates);
  let best = ranked[0];
  for (const candidate of ranked.slice(1)) {
    const better =
      candidate.deficit > best.deficit ||
      (candidate.deficit === best.deficit && candidate.sentToday < best.sentToday);
    if (better) best = candidate;
  }
  return best.clientId;
}
