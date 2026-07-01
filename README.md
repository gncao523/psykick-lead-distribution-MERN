# Lead Distribution Platform

Hey! This is a small full-stack app that does one job well: a visitor fills out a
public form, and the system figures out which client should get that lead —
based on percentage share, timezone, open hours, working days, and daily cap —
while capturing the visitor's IP and quietly rejecting duplicate emails along
the way.

It's a monorepo with two apps living side by side:

| App      | Stack                             | Folder      |
| -------- | ---------------------------------- | ----------- |
| Backend  | Express + TypeScript + Prisma ORM  | `backend/`  |
| Frontend | Next.js (App Router) + TypeScript  | `frontend/` |

Database is **MySQL**, managed through Prisma (schema + migrations, no hand-written SQL).

---

## What's in here

- Admin login (JWT-based) guarding the whole admin area — the public form itself needs no login.
- A dashboard with a quick read on how things are going.
- Full client management: name, active/inactive, daily cap, timezone, open/close time, working days.
- **Exactly one** lead form, with a public URL slug (e.g. `/lead-registration`) — the app won't let you create a second one.
- **Exactly one** distribution, automatically attached to that form the moment it's created.
- Per-client percentage share and an active/inactive toggle inside the distribution.
- A public submission flow that captures the visitor's IP, normalizes the email, blocks duplicates, and runs the distribution engine — all in one pass.
- A leads table with clear status tracking: `sent`, `unsent`, `duplicate`, `failed`.
- Manual assignment for any lead that came out `unsent`.
- A distribution detail page showing every lead that ever passed through it.
- A per-client view listing exactly what that client received.

## How a lead actually gets assigned

For every eligible client, the engine works out:

```
targetAfterLead = (totalSentToday + 1) * clientPercentage / 100
deficit         = targetAfterLead - clientSentToday
```

Whoever has the **highest deficit** gets the lead. If there's a tie, the client
with fewer leads sent today wins. A client only enters this calculation if it's
active, included in the distribution, still under its daily cap, and currently
open — working day and business hours — in its *own* timezone. Everything here
is timezone-aware, so a client in Manila and a client in New York are judged by
their own local clocks, not the server's.

---

## Repository layout

```
.
├── backend/    # Express + Prisma API — see backend/README.md
├── frontend/   # Next.js admin UI + public form — see frontend/README.md
├── scripts/    # smoke test + fake test data
├── ecosystem.config.js   # PM2 process definitions for the VPS
└── README.md   # you are here
```

For anything specific to one side of the stack, check
**[backend/README.md](backend/README.md)** and
**[frontend/README.md](frontend/README.md)**. Everything below is the
end-to-end picture: local setup, environment variables, the database, and how
this actually gets deployed with PM2.

---

## Running it locally

Clone the repo, then set up each app in its own terminal.

```bash
# 1. Clone
git clone git@github.com:gncao523/psykick-lead-distribution-MERN.git
cd psykick-lead-distribution-MERN
```

**Backend** (terminal 1):

```bash
cd backend
cp .env.example .env          # then fill in DATABASE_URL, JWT_SECRET, etc.
npm install
npx prisma migrate deploy     # creates all the tables
npm run seed                  # creates the first admin login
npm run dev                   # API on http://localhost:4000
```

**Frontend** (terminal 2):

```bash
cd frontend
cp .env.example .env.local    # set BACKEND_INTERNAL_URL
npm install
npm run dev                   # UI on http://localhost:3000
```

Open `http://localhost:3000`, log in with the admin credentials you just
seeded, and you're in.

---

## Environment variables

Nothing sensitive is ever committed — both apps ship a `.env.example` with
placeholder values only, and `.env*` is git-ignored across the repo.

**Backend** (`backend/.env`):

| Variable | What it's for |
| --- | --- |
| `DATABASE_URL` | MySQL connection string: `mysql://user:pass@host:3306/db` |
| `PORT` | Port the API listens on (kept internal, never exposed publicly) |
| `JWT_SECRET` | Signs the admin JWT — use something long and random in production |
| `JWT_EXPIRES_IN` | How long an admin session stays valid, e.g. `7d` |
| `CORS_ORIGIN` | Which origin(s) may call the API — the frontend URL, or `*` locally |
| `TRUST_PROXY` | Set `true` on the VPS so the real visitor IP is read from `X-Forwarded-For` |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME` | The admin account `npm run seed` creates |

**Frontend** (`frontend/.env`):

| Variable | What it's for |
| --- | --- |
| `BACKEND_INTERNAL_URL` | Where the Express API lives internally, e.g. `http://127.0.0.1:4000` (server-side only, never sent to the browser) |
| `PORT` | The public-facing port Next.js listens on |

The frontend never talks to the backend directly from the browser — every
request goes through a same-origin proxy route
(`frontend/app/api/proxy/[...path]/route.ts`) that forwards it internally.
That's what lets the backend stay off the public internet entirely while the
two still work together seamlessly.

---

## Database setup and migrations

MySQL, managed through Prisma. Once `DATABASE_URL` in `backend/.env` points at
a real database:

```bash
cd backend
npx prisma migrate deploy   # applies every migration in prisma/migrations
npm run seed                # creates the admin user — safe to re-run, it's idempotent
```

`migrate deploy` is what actually creates the tables: `User`, `Form`,
`Distribution`, `DistributionClient`, `Client`, and `Lead`. If your MySQL user
isn't allowed to create the database itself, just ask for an empty database up
front — `migrate deploy` only needs to create tables inside it. (If you'd
rather sync the schema without a migration history, `npx prisma db push` also
works, but `migrate deploy` is what we use for the real deployment.)

Want to poke around with realistic data instead of an empty dashboard?
`scripts/fake_data.sql` seeds a handful of clients, a form, a distribution, and
a spread of leads (sent/unsent/duplicate/failed) so you can see the
distribution logic in action right away:

```bash
mysql -u <user> -p -h 127.0.0.1 <database> < scripts/fake_data.sql
```

---

## Deploying with PM2 (the way this app actually runs on the VPS)

This is the real, tested deployment path — no `sudo` required anywhere. You'll
be given a **public** port for the frontend and an **internal** port for the
backend; only the frontend port is ever exposed.

**1. Node.js and PM2**, installed per-user if they aren't already there:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
# reload your shell, then:
nvm install   # picks up the version pinned in .nvmrc
npm install -g pm2
```

**2. Backend** — configure, install, build:

```bash
cd backend
cp .env.example .env
# edit .env: DATABASE_URL, PORT=<your backend port>, JWT_SECRET, CORS_ORIGIN,
# TRUST_PROXY=true, and the SEED_ADMIN_* values

npm install
npx prisma migrate deploy
npm run seed
npm run build          # prisma generate + tsc → dist/
```

**3. Frontend** — configure, install, build:

```bash
cd ../frontend
cp .env.example .env
# edit .env: BACKEND_INTERNAL_URL="http://127.0.0.1:<your backend port>"
#            PORT=<your public frontend port>

npm install
npm run build
```

**4. Start both under PM2** from the repo root, using `ecosystem.config.js`:

```bash
cd ..
FRONTEND_PORT=<your public frontend port> pm2 start ecosystem.config.js
pm2 save
```

That gives you two managed processes: `lead-backend` (reads its port straight
from `backend/.env`) and `lead-frontend` (listening on the public port you just
passed in). If you'd like PM2 to survive a server reboot, `pm2 startup` will
print the command to make that happen — run it, or hand it to whoever manages
the box if it needs elevated privileges.

**Restarting after you change something:**

```bash
git pull
npm --prefix backend install && npm --prefix backend run build && npx --prefix backend prisma migrate deploy
npm --prefix frontend install && npm --prefix frontend run build
pm2 restart all
```

Or restart one side only: `pm2 restart lead-backend` / `pm2 restart lead-frontend`.

**Checking on it:**

```bash
pm2 status                     # is everything online?
pm2 logs                       # tail both apps live
pm2 logs lead-backend          # just the API
pm2 logs lead-frontend         # just the UI
pm2 logs --lines 200           # more scrollback
```

A more detailed, step-by-step version of all of this (with a troubleshooting
section for the usual suspects — 502s, wrong IP capture, connection refused)
lives in **[DEPLOYMENT.md](DEPLOYMENT.md)**.

---

## Accessing the deployed app

- **Admin UI:** `http://<VPS_IP>:<FRONTEND_PORT>/` → sends you to the login page if you're not signed in.
- **Public form:** `http://<VPS_IP>:<FRONTEND_PORT>/<form-slug>` — e.g. `/lead-registration`.

## Admin credentials

These come from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `backend/.env`,
picked up the moment you run `npm run seed`. The `.env.example` ships with
`admin@example.com` / `ChangeMe123!` as placeholders — please change these
before deploying for real, and share the actual values separately in your
submission notes rather than committing them anywhere.

---

## Test notes

The pure business logic — deficit selection and timezone/open-hours checks —
has unit tests that run without touching a database:

```bash
cd backend && npm test
```

Beyond that, the whole flow has been exercised end-to-end against a real
database: login and route protection, the one-form/one-distribution limits,
the "Oops, please create a form first." message, IP capture, an exact
50/30/20-style distribution spread, duplicate-email prevention, daily-cap
skipping, closed-client (timezone/working-day) skipping, manual assignment,
and the leads / client / distribution-detail views.

### A manual checklist, if you want to walk through it yourself

1. Log in with the seeded admin — every admin page requires it.
2. Create a few clients with different caps, timezones, and hours.
3. Create the one lead form; confirm a second one is refused.
4. Try creating a distribution *before* a form exists → you should see "Oops, please create a form first."
5. Create the distribution, confirm a second is refused, and set each client's percentage.
6. Submit the public form at `/{formSlug}` and check that the lead's IP was captured and it got assigned.
7. Open that client's page and confirm the lead shows up there, IP included.
8. Check the Distribution Detail page — it should show sent, duplicate, and unsent leads.
9. Resubmit the same email again → it should come back as `duplicate`.
10. Lower a client's daily cap and confirm it gets skipped once it's hit.
11. Set a client's working hours so it's currently closed, and confirm it's skipped too.
12. Manually assign one of the unsent leads to a client.
13. `pm2 restart all` and confirm everything still works afterward.

---

## Final submission format

```
GitHub Repository (frontend + backend): https://github.com/gncao523/psykick-lead-distribution-MERN
Live App URL/IP: http://<VPS_IP>:<FRONTEND_PORT>
Admin Email: <your SEED_ADMIN_EMAIL>
Admin Password: <your SEED_ADMIN_PASSWORD>
Notes: Monorepo — frontend/ (Next.js) and backend/ (Express + Prisma + MySQL),
wired together internally via the frontend's proxy route so only the
frontend port is ever publicly exposed.
```
