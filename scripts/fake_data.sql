-- ---------------------------------------------------------------------------
-- Fake test data for the Lead Distribution Platform.
-- Safe to run on an EMPTY database (Form/Distribution/Client/Lead tables).
-- Does NOT touch `User` — create the admin login via `npm run seed` in backend/
-- (it reads SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD from your .env).
--
-- Usage:
--   mysql -u lead_user -p -h 127.0.0.1 lead_distribution < scripts/fake_data.sql
--
-- All timestamps below are anchored to 2026-07-01 (UTC). If you run this long
-- after that date, "sent today" counts (used for daily-cap / deficit demos)
-- will simply read as history instead of "today" — everything still loads,
-- it just won't demonstrate a live cap/deficit split until you submit new
-- leads through the public form.
-- ---------------------------------------------------------------------------

START TRANSACTION;

-- Wipe any previous fake data (leaves `User` alone).
DELETE FROM `Lead`;
DELETE FROM `DistributionClient`;
DELETE FROM `Distribution`;
DELETE FROM `Client`;
DELETE FROM `Form`;
ALTER TABLE `Lead` AUTO_INCREMENT = 1;
ALTER TABLE `DistributionClient` AUTO_INCREMENT = 1;
ALTER TABLE `Distribution` AUTO_INCREMENT = 1;
ALTER TABLE `Client` AUTO_INCREMENT = 1;
ALTER TABLE `Form` AUTO_INCREMENT = 1;

-- ---------------------------------------------------------------------------
-- Form (only one allowed) + Distribution (only one allowed, tied to the form)
-- ---------------------------------------------------------------------------
INSERT INTO `Form` (`id`, `name`, `slug`, `createdAt`) VALUES
  (1, 'Lead Registration', 'lead-registration', '2026-06-28 09:00:00');

INSERT INTO `Distribution` (`id`, `name`, `formId`, `createdAt`) VALUES
  (1, 'Main Distribution', 1, '2026-06-28 09:15:00');

-- ---------------------------------------------------------------------------
-- Clients — deliberately varied so every eligibility rule can be exercised:
--   1 Acme Corp        Asia/Manila      09-18 Mon-Fri  cap 10  (closed right now)
--   2 Globex LLC       America/New_York 09-18 Mon-Fri  cap 5   (open right now)
--   3 Initech Ltd      Europe/Berlin    09-18 Mon-Fri  cap 8   (closed right now)
--   4 Umbrella Inc     UTC              24h, all days  cap 3   (at cap today)
--   5 Stark Industries Asia/Manila      09-18 Mon-Fri  cap 20  (in distro but INACTIVE membership)
--   6 Hooli LLC        America/New_York 09-18 Mon-Fri  cap 15  (client itself INACTIVE)
--   7 Wayne Enterprises Asia/Manila     09-18 Mon-Fri  cap 10  (exists, NOT in the distribution)
-- ---------------------------------------------------------------------------
INSERT INTO `Client`
  (`id`, `name`, `active`, `dailyCap`, `timezone`, `openTime`, `closeTime`, `workingDays`, `createdAt`, `updatedAt`)
VALUES
  (1, 'Acme Corp',         1, 10, 'Asia/Manila',      '09:00', '18:00', '1,2,3,4,5',   '2026-06-28 09:20:00', '2026-06-28 09:20:00'),
  (2, 'Globex LLC',        1, 5,  'America/New_York',  '09:00', '18:00', '1,2,3,4,5',   '2026-06-28 09:21:00', '2026-06-28 09:21:00'),
  (3, 'Initech Ltd',       1, 8,  'Europe/Berlin',     '09:00', '18:00', '1,2,3,4,5',   '2026-06-28 09:22:00', '2026-06-28 09:22:00'),
  (4, 'Umbrella Inc',      1, 3,  'UTC',               '00:00', '00:00', '1,2,3,4,5,6,7', '2026-06-28 09:23:00', '2026-06-28 09:23:00'),
  (5, 'Stark Industries',  1, 20, 'Asia/Manila',       '09:00', '18:00', '1,2,3,4,5',   '2026-06-28 09:24:00', '2026-06-28 09:24:00'),
  (6, 'Hooli LLC',         0, 15, 'America/New_York',  '09:00', '18:00', '1,2,3,4,5',   '2026-06-28 09:25:00', '2026-06-28 09:25:00'),
  (7, 'Wayne Enterprises', 1, 10, 'Asia/Manila',       '09:00', '18:00', '1,2,3,4,5',   '2026-06-28 09:26:00', '2026-06-28 09:26:00');

-- ---------------------------------------------------------------------------
-- Distribution membership. Percentages for the four "normal" clients sum to
-- 100. Wayne Enterprises (id 7) is intentionally left out of the distribution.
-- ---------------------------------------------------------------------------
INSERT INTO `DistributionClient` (`id`, `distributionId`, `clientId`, `percentage`, `active`) VALUES
  (1, 1, 1, 40, 1), -- Acme Corp
  (2, 1, 2, 30, 1), -- Globex LLC
  (3, 1, 3, 20, 1), -- Initech Ltd
  (4, 1, 4, 10, 1), -- Umbrella Inc
  (5, 1, 5, 0,  0), -- Stark Industries: membership inactive -> "Inactive in distribution"
  (6, 1, 6, 0,  1); -- Hooli LLC: client itself inactive -> "Client inactive"

-- ---------------------------------------------------------------------------
-- Leads
-- ---------------------------------------------------------------------------
INSERT INTO `Lead`
  (`id`, `name`, `email`, `phone`, `ipAddress`, `formName`, `status`, `formId`, `distributionId`, `clientId`, `createdAt`)
VALUES
  -- Acme Corp (id 1) history — all before Manila's "today" boundary, so sentToday = 0 right now
  (1,  'Maria Santos', 'maria.santos@example.com', '+63 917 000 0001', '203.0.113.10', 'Lead Registration', 'sent', 1, 1, 1, '2026-06-29 06:00:00'),
  (2,  'Jose Rizal',    'jose.rizal@example.com',   '+63 917 000 0002', '203.0.113.11', 'Lead Registration', 'sent', 1, 1, 1, '2026-06-30 07:30:00'),
  (3,  'Ana Cruz',      'ana.cruz@example.com',     '+63 917 000 0003', '203.0.113.12', 'Lead Registration', 'sent', 1, 1, 1, '2026-07-01 08:00:00'),

  -- Globex LLC (id 2) — 1 historical + 2 sent "today" (sentToday = 2 of cap 5)
  (4,  'Sarah Connor',  'sarah.connor@example.com', '+1 212 555 0101', '198.51.100.20', 'Lead Registration', 'sent', 1, 1, 2, '2026-06-30 15:00:00'),
  (5,  'Michael Scott', 'michael.scott@example.com','+1 212 555 0102', '198.51.100.21', 'Lead Registration', 'sent', 1, 1, 2, '2026-07-01 13:30:00'),
  (6,  'Pam Beesly',    'pam.beesly@example.com',   '+1 212 555 0103', '198.51.100.22', 'Lead Registration', 'sent', 1, 1, 2, '2026-07-01 16:00:00'),

  -- Initech Ltd (id 3) — 1 historical + 1 sent "today" (sentToday = 1 of cap 8)
  (7,  'Peter Gibbons', 'peter.gibbons@example.com','+49 30 5550101',  '192.0.2.30', 'Lead Registration', 'sent', 1, 1, 3, '2026-06-29 10:00:00'),
  (8,  'Michael Bolton','michael.bolton@example.com','+49 30 5550102', '192.0.2.31', 'Lead Registration', 'sent', 1, 1, 3, '2026-07-01 10:00:00'),

  -- Umbrella Inc (id 4) — 3 sent "today" hits its daily cap of 3
  (9,  'Alice Abernathy','alice.abernathy@example.com','+1 415 555 0201','192.0.2.40', 'Lead Registration', 'sent', 1, 1, 4, '2026-07-01 02:00:00'),
  (10, 'William Birkin', 'william.birkin@example.com', '+1 415 555 0202','192.0.2.41', 'Lead Registration', 'sent', 1, 1, 4, '2026-07-01 07:00:00'),
  (11, 'Chris Redfield',  'chris.redfield@example.com', '+1 415 555 0203','192.0.2.42', 'Lead Registration', 'sent', 1, 1, 4, '2026-07-01 15:00:00'),

  -- Duplicate-email demo: first submission was assigned; a second submission
  -- with the same normalized email must land as `duplicate`. Submit this same
  -- email again through the public form to see it happen live.
  (12, 'Duplicate Test',  'duplicate.test@example.com', '+1 212 555 0199', '198.51.100.99', 'Lead Registration', 'sent',      1, 1, 2,    '2026-06-30 12:00:00'),
  (13, 'Duplicate Test',  'duplicate.test@example.com', '+1 212 555 0199', '198.51.100.98', 'Lead Registration', 'duplicate', 1, 1, NULL, '2026-07-01 09:00:00'),

  -- Unsent leads, ready for the manual-assign flow on the Leads / Distribution Detail page
  (14, 'Diana Prince',    'diana.prince@example.com', '+1 202 555 0301', '203.0.113.50', 'Lead Registration', 'unsent', 1, 1, NULL, '2026-06-29 03:00:00'),
  (15, 'Bruce Waynetest', 'bruce.wtest@example.com',  '+1 202 555 0302', '203.0.113.51', 'Lead Registration', 'unsent', 1, 1, NULL, '2026-06-29 04:00:00'),

  -- One `failed` lead, seeded directly (this status is normally only set on an
  -- unexpected server error) so the status filter/UI has something to show.
  (16, 'Edge Case', 'edge.case@example.com', '+1 202 555 0399', '203.0.113.60', 'Lead Registration', 'failed', 1, 1, NULL, '2026-06-29 05:00:00');

COMMIT;
