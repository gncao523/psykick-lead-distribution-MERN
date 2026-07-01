#!/usr/bin/env node
/**
 * Post-deploy smoke test. Run against the LIVE frontend URL to confirm the app
 * is up and the frontend↔backend proxy is wired correctly.
 *
 *   BASE_URL=http://<vps-ip>:<frontend-port> node scripts/smoke.mjs
 *   # optionally verify a known form slug renders and the API answers:
 *   BASE_URL=... FORM_SLUG=lead-registration node scripts/smoke.mjs
 */
const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const SLUG = process.env.FORM_SLUG || '';

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
  if (cond) {
    pass++;
    console.log(`  PASS  ${name}`);
  } else {
    fail++;
    console.log(`  FAIL  ${name}  ${extra}`);
  }
}

async function main() {
  console.log(`Smoke testing ${BASE}\n`);

  // 1. Backend health via the frontend proxy (proves both are up and wired).
  try {
    const res = await fetch(`${BASE}/api/proxy/health`);
    const body = await res.json().catch(() => ({}));
    check('proxy → backend /health returns ok', res.status === 200 && body.status === 'ok', `status=${res.status}`);
  } catch (e) {
    check('proxy → backend /health reachable', false, e.message);
  }

  // 2. Login endpoint rejects bad credentials (proves auth path works).
  try {
    const res = await fetch(`${BASE}/api/proxy/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@example.com', password: 'x' }),
    });
    check('login rejects bad credentials (401)', res.status === 401, `status=${res.status}`);
  } catch (e) {
    check('login endpoint reachable', false, e.message);
  }

  // 3. Optional: public form lookup for a known slug.
  if (SLUG) {
    try {
      const res = await fetch(`${BASE}/api/proxy/public/form/${SLUG}`);
      check(`public form "${SLUG}" is available`, res.status === 200, `status=${res.status}`);
    } catch (e) {
      check(`public form "${SLUG}" reachable`, false, e.message);
    }
  }

  console.log(`\n==== ${pass} passed, ${fail} failed ====`);
  process.exit(fail === 0 ? 0 : 1);
}

main();
