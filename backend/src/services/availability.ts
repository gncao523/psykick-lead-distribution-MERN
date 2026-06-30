import { DateTime } from 'luxon';
import type { Client } from '@prisma/client';

/**
 * Helpers that decide whether a client is currently reachable, evaluated in the
 * client's own timezone (working day + open hours). All of these take an
 * explicit `now` so the distribution engine and tests can reason deterministically.
 */

/** Convert "HH:mm" to minutes since midnight. Returns null if malformed. */
function timeToMinutes(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Parse a "1,2,5" working-days string into a set of ISO weekday numbers. */
function parseWorkingDays(value: string): Set<number> {
  return new Set(
    value
      .split(',')
      .map((part) => Number(part.trim()))
      .filter((n) => n >= 1 && n <= 7),
  );
}

/** Is `now` (in the client's timezone) one of the client's working days? */
export function isWorkingDay(client: Client, now: DateTime): boolean {
  const local = now.setZone(client.timezone);
  if (!local.isValid) return false;
  return parseWorkingDays(client.workingDays).has(local.weekday); // luxon weekday: 1=Mon..7=Sun
}

/**
 * Is the client currently within its open hours (in its timezone)? Supports
 * overnight windows where closeTime is earlier than openTime (e.g. 22:00–06:00).
 * When openTime === closeTime the client is treated as open 24h.
 */
export function isWithinOpenHours(client: Client, now: DateTime): boolean {
  const local = now.setZone(client.timezone);
  if (!local.isValid) return false;

  const open = timeToMinutes(client.openTime);
  const close = timeToMinutes(client.closeTime);
  if (open === null || close === null) return false;

  const minutes = local.hour * 60 + local.minute;

  if (open === close) return true; // open all day
  if (open < close) return minutes >= open && minutes < close; // same-day window
  return minutes >= open || minutes < close; // overnight window
}

/** Combined open check: a working day AND inside open hours. */
export function isClientOpen(client: Client, now: DateTime): boolean {
  return isWorkingDay(client, now) && isWithinOpenHours(client, now);
}

/**
 * The UTC instant marking the start of "today" in the client's timezone. Used to
 * count leads sent today (for daily cap and deficit) relative to the client's
 * local calendar day rather than the server's.
 */
export function startOfClientDay(client: Client, now: DateTime): Date {
  return now.setZone(client.timezone).startOf('day').toUTC().toJSDate();
}
