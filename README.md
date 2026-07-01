# Lead Distribution Platform

A full-stack lead distribution platform. Visitors submit a single public form; the
system captures their IP, prevents duplicate client assignments, and distributes each
lead to an eligible client based on percentage share, timezone, open hours, working
days, and daily cap.

This is a **monorepo** with two applications:

| App        | Stack                              | Folder      |
| ---------- | ---------------------------------- | ----------- |
| Backend    | Express + TypeScript + Prisma ORM  | `backend/`  |
| Frontend   | Next.js (App Router) + TypeScript  | `frontend/` |

Database: **MySQL** (managed through Prisma ORM and migrations).

---

## Features

- Admin login (JWT) protecting the entire admin area; public form is open.
- Admin dashboard with platform stats.
- Clients CRUD (name, active status, daily cap, timezone, open/close time, working days).
- Exactly **one** lead form (public URL slug, e.g. `/lead-registration`).
- Exactly **one** distribution, auto-attached to the form.
- Per-client percentage and active/inactive settings inside the distribution.
- Public form submission that captures visitor IP, normalizes email, prevents
  duplicates, and runs the distribution engine.
- Leads page with statuses: `sent`, `unsent`, `duplicate`, `failed`.
- Manual assignment of unsent leads.
- Distribution detail page showing the full lead history through the distribution.
- Client detail view listing every lead a client received.

## Distribution logic

For each eligible client:

```
targetAfterLead = (totalSentToday + 1) * clientPercentage / 100
deficit         = targetAfterLead - clientSentToday
```

The eligible client with the **highest deficit** receives the next lead. Ties are
broken by fewest leads sent today. A client is eligible only when it is active,
included in the distribution, under its daily cap, currently open in its timezone, and
within its working days — all evaluated in the client's own timezone.

---

## Repository layout

```
.
├── backend/    # Express + Prisma API (see backend/README.md)
├── frontend/   # Next.js admin UI + public form (see frontend/README.md)
└── README.md   # this file
```

See **[backend/README.md](backend/README.md)** and
**[frontend/README.md](frontend/README.md)** for app-specific details, and the
**Deployment** section below for the full VPS setup.

---

## Quick start (local)

> Detailed steps, environment variables, migrations, and VPS deployment instructions
> are documented further down and in each app's README. This section is the short path.

```bash
# 1. Clone
git clone https://github.com/gncao523/psykick-lead-distribution-MERN.git
cd psykick-lead-distribution-MERN

# 2. Backend
cd backend
cp .env.example .env          # then edit DATABASE_URL, JWT_SECRET, etc.
npm install
npx prisma migrate deploy     # create tables
npm run seed                  # create the admin user
npm run dev                   # starts API on http://localhost:4000

# 3. Frontend (new terminal)
cd ../frontend
cp .env.example .env.local    # set NEXT_PUBLIC_API_URL / API_URL
npm install
npm run dev                   # starts UI on http://localhost:3000
```

---

## Environment variables

Never commit real secrets. Each app ships a `.env.example` with sample keys.

**Backend** (`backend/.env`):

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | MySQL connection string `mysql://user:pass@host:3306/db` |
| `PORT` | Internal API port (not publicly exposed) |
| `JWT_SECRET` | Secret for signing admin JWTs |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CORS_ORIGIN` | Allowed frontend origin(s), or `*` |
| `TRUST_PROXY` | `true` on the VPS to read the real client IP |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME` | Seeded admin login |

**Frontend** (`frontend/.env`):

| Variable | Description |
| --- | --- |
| `BACKEND_INTERNAL_URL` | Internal backend URL, e.g. `http://127.0.0.1:4000` (server-only) |
| `PORT` | Public Next.js port |

## Database setup and migrations

Uses **MySQL** via Prisma. With `DATABASE_URL` pointing at your MySQL database:

```bash
cd backend
npx prisma migrate deploy   # create/update all tables from prisma/migrations
npm run seed                # create the admin user (idempotent)
```

`prisma migrate deploy` initializes the tables: `User`, `Client`, `Form`,
`Distribution`, `DistributionClient`, and `Lead`. (Alternatively
`npx prisma db push` syncs the schema without migration history.)

## Running, restarting, and logs (PM2 on the VPS)

```bash
# build both apps first
npm --prefix backend run build
npm --prefix frontend run build

# start under PM2 (use your assigned public port)
FRONTEND_PORT=<public-port> pm2 start ecosystem.config.js
pm2 save

pm2 status            # view processes
pm2 restart all       # restart after changes
pm2 logs              # tail logs for both apps
pm2 logs lead-backend # backend logs only
```

Full step-by-step instructions (clone → install → env → DB → migrate → start →
restart → logs → access) are in **[DEPLOYMENT.md](DEPLOYMENT.md)**.

## Accessing the deployed app

- **Admin UI:** `http://<VPS_IP>:<FRONTEND_PORT>/` → redirects to the login page.
- **Public form:** `http://<VPS_IP>:<FRONTEND_PORT>/<form-slug>`, e.g.
  `/lead-registration`.

## Admin credentials

Set via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `backend/.env` before
running `npm run seed`. The `.env.example` sample is
`admin@example.com` / `ChangeMe123!` — **change these** for the real deployment
and record the actual values in your submission (do not commit them).

## Test notes

Pure business-logic unit tests (deficit selection + timezone/open-hours) run
without a database:

```bash
cd backend && npm test
```

The distribution engine and full request flow were additionally validated
end-to-end against a real database (24 automated checks, all passing), covering:
login + auth protection, the "one form / one distribution" limits, the
`Oops, please create a form first.` message, IP capture, the exact 50/30/20
distribution spread, duplicate-email prevention, daily-cap skipping, closed-client
(timezone/working-day) skipping, manual assignment, and the leads / client /
distribution-detail views.

### Manual test checklist (maps to the exam's suggested cases)

1. Log in with the seeded admin. ✔ auth required on all admin pages.
2. Create multiple clients (name, cap, timezone, hours, working days).
3. Create one lead form; confirm a second form is rejected.
4. Try to create a distribution **before** a form → `Oops, please create a form first.`
5. Create the distribution; confirm a second one is rejected; set client %.
6. Submit `/{formSlug}`; confirm the lead's IP is saved and it is assigned.
7. Confirm the lead appears in the client's leads view (with IP).
8. Confirm the Distribution Detail page shows sent/duplicate/unsent leads.
9. Resubmit the same email → becomes `duplicate`.
10. Lower a client's daily cap → client is skipped once capped.
11. Set working hours/days so a client is closed → it is skipped.
12. Manually assign an unsent lead to a client.
13. `pm2 restart all` → confirm the app still works after restart.

## Final submission format

```
GitHub Repository (frontend + backend): https://github.com/gncao523/psykick-lead-distribution-MERN
Live App URL/IP: http://<VPS_IP>:<FRONTEND_PORT>
Admin Email: <your SEED_ADMIN_EMAIL>
Admin Password: <your SEED_ADMIN_PASSWORD>
Notes: Monorepo — frontend/ (Next.js) and backend/ (Express + Prisma + MySQL).
```
