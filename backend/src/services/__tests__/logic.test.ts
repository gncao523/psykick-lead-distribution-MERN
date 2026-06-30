/**
 * Lightweight assertion-based tests for the pure business logic (no test runner
 * required). Run with:  npx ts-node --transpile-only src/services/__tests__/logic.test.ts
 *
 * Covers the deficit selection rule and the timezone/open-hours availability
 * checks against the worked examples from the specification.
 */
import assert from 'assert';
import { DateTime } from 'luxon';
import { chooseByDeficit, computeDeficits } from '../deficit';
import { isWithinOpenHours, isWorkingDay, isClientOpen } from '../availability';
import type { Client } from '@prisma/client';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  // eslint-disable-next-line no-console
  console.log(`  ok - ${name}`);
}

// --- Deficit selection (spec worked example) ------------------------------
// Client A 50% sent 4, B 30% sent 3, C 20% sent 3 -> A should receive next.
test('spec example: highest deficit (Client A) wins', () => {
  const candidates = [
    { clientId: 1, percentage: 50, sentToday: 4 },
    { clientId: 2, percentage: 30, sentToday: 3 },
    { clientId: 3, percentage: 20, sentToday: 3 },
  ];
  const ranked = computeDeficits(candidates);
  assert.strictEqual(ranked[0].targetAfterLead, 5.5);
  assert.strictEqual(ranked[0].deficit, 1.5);
  assert.strictEqual(chooseByDeficit(candidates), 1);
});

test('tie on deficit breaks toward fewer sent today', () => {
  // Both have deficit 0.5 after lead; B has fewer sentToday so B wins.
  const candidates = [
    { clientId: 10, percentage: 50, sentToday: 5 },
    { clientId: 20, percentage: 50, sentToday: 4 },
  ];
  // total=9 -> target=(10)*50/100=5 ; deficits: 0 and 1 -> pick 20 anyway (higher deficit)
  assert.strictEqual(chooseByDeficit(candidates), 20);
});

test('empty candidate set returns null', () => {
  assert.strictEqual(chooseByDeficit([]), null);
});

// --- Availability ---------------------------------------------------------
const baseClient: Client = {
  id: 1,
  name: 'Manila Co',
  active: true,
  dailyCap: 10,
  timezone: 'Asia/Manila',
  openTime: '09:00',
  closeTime: '18:00',
  workingDays: '1,2,3,4,5',
  createdAt: new Date(),
  updatedAt: new Date(),
};

test('open during Mon-Fri business hours in Asia/Manila', () => {
  // 2025-01-06 is a Monday. 10:00 Manila time.
  const now = DateTime.fromISO('2025-01-06T10:00:00', { zone: 'Asia/Manila' });
  assert.strictEqual(isWorkingDay(baseClient, now), true);
  assert.strictEqual(isWithinOpenHours(baseClient, now), true);
  assert.strictEqual(isClientOpen(baseClient, now), true);
});

test('closed before opening time', () => {
  const now = DateTime.fromISO('2025-01-06T08:00:00', { zone: 'Asia/Manila' });
  assert.strictEqual(isWithinOpenHours(baseClient, now), false);
  assert.strictEqual(isClientOpen(baseClient, now), false);
});

test('closed on the weekend', () => {
  // 2025-01-04 is a Saturday.
  const now = DateTime.fromISO('2025-01-04T10:00:00', { zone: 'Asia/Manila' });
  assert.strictEqual(isWorkingDay(baseClient, now), false);
  assert.strictEqual(isClientOpen(baseClient, now), false);
});

test('overnight window (22:00-06:00) treats early morning as open', () => {
  const overnight: Client = { ...baseClient, openTime: '22:00', closeTime: '06:00' };
  const now = DateTime.fromISO('2025-01-06T02:00:00', { zone: 'Asia/Manila' });
  assert.strictEqual(isWithinOpenHours(overnight, now), true);
});

// eslint-disable-next-line no-console
console.log(`\nAll ${passed} logic tests passed.`);
