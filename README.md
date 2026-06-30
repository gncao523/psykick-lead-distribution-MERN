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

Deployment, environment variables, and test notes are documented below as the project
is built out.
