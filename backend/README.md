# Backend — Lead Distribution API

Express + TypeScript + Prisma (MySQL) API that powers the Lead Distribution
Platform: authentication, clients, the single form, the single distribution, and
the lead capture + distribution engine.

## Tech

- **Express** HTTP server (TypeScript)
- **Prisma ORM** with **MySQL**
- **JWT** admin authentication (`bcryptjs` password hashing)
- **Zod** for server-side input validation
- **Luxon** for timezone-aware open-hours / daily-cap logic

## Project structure

```
backend/
├── prisma/
│   ├── schema.prisma          # data model (MySQL)
│   ├── migrations/            # SQL migrations applied by `prisma migrate deploy`
│   └── seed.ts                # creates the first admin user
└── src/
    ├── config/env.ts          # typed environment variables
    ├── lib/prisma.ts          # shared Prisma client
    ├── middleware/            # auth guard + error handling
    ├── validators/            # zod schemas
    ├── services/
    │   ├── availability.ts    # timezone / open-hours / working-day checks
    │   ├── deficit.ts         # pure deficit selection algorithm
    │   ├── distribution.ts    # eligibility + client selection (DB-backed)
    │   └── leadService.ts     # submission workflow + manual assign
    ├── controllers/           # request handlers
    ├── routes/                # route definitions
    ├── app.ts                 # express app factory
    └── index.ts               # server entry point
```

## Environment variables

Copy `.env.example` to `.env` and fill in real values:

| Variable              | Purpose                                                            |
| --------------------- | ----------------------------------------------------------------- |
| `DATABASE_URL`        | MySQL connection string (`mysql://user:pass@host:3306/db`)        |
| `PORT`                | Port the API listens on (kept internal on the VPS)                |
| `JWT_SECRET`          | Secret used to sign admin JWTs                                     |
| `JWT_EXPIRES_IN`      | Token lifetime (e.g. `7d`)                                        |
| `CORS_ORIGIN`         | Allowed origin(s) for the API (the frontend URL), or `*`          |
| `TRUST_PROXY`         | `true` on the VPS so the real client IP is read behind a proxy    |
| `SEED_ADMIN_EMAIL`    | Email for the seeded admin user                                   |
| `SEED_ADMIN_PASSWORD` | Password for the seeded admin user                                |
| `SEED_ADMIN_NAME`     | Display name for the seeded admin user                            |

## Local development

```bash
npm install
cp .env.example .env          # edit DATABASE_URL, JWT_SECRET, seed admin creds
npx prisma migrate deploy     # create tables in MySQL
npm run seed                  # create the admin user
npm run dev                   # ts-node-dev on $PORT (default 4000)
```

## Production build

```bash
npm install
npm run build                 # prisma generate + tsc -> dist/
npx prisma migrate deploy     # apply migrations
npm run seed                  # first-time admin bootstrap
npm start                     # node dist/index.js
```

## Tests

Pure business-logic tests (deficit selection + availability) run without a
database:

```bash
npm test
```

## API overview

Public (no auth):

| Method | Path                      | Description                          |
| ------ | ------------------------- | ------------------------------------ |
| GET    | `/api/public/form/:slug`  | Fetch the public form by slug        |
| POST   | `/api/public/:slug`       | Submit a lead (captures IP)          |

Admin (require `Authorization: Bearer <token>`):

| Method | Path                          | Description                          |
| ------ | ----------------------------- | ------------------------------------ |
| POST   | `/api/auth/login`             | Login, returns a JWT                 |
| GET    | `/api/auth/me`                | Current admin                        |
| GET    | `/api/clients`                | List clients                         |
| POST   | `/api/clients`                | Create client                        |
| GET    | `/api/clients/:id`            | Get client                           |
| PUT    | `/api/clients/:id`            | Update client                        |
| DELETE | `/api/clients/:id`            | Delete client                        |
| GET    | `/api/clients/:id/leads`      | Leads received by a client           |
| GET    | `/api/form`                   | The single form (or null)            |
| POST   | `/api/form`                   | Create the single form               |
| GET    | `/api/distribution`           | The distribution + all clients       |
| POST   | `/api/distribution`           | Create the single distribution       |
| PUT    | `/api/distribution`           | Set included clients / percentages   |
| GET    | `/api/distribution/leads`     | All leads through the distribution   |
| GET    | `/api/leads`                  | All leads (`?status=` filter)        |
| GET    | `/api/leads/stats`            | Dashboard counts                     |
| POST   | `/api/leads/:id/assign`       | Manually assign an unsent lead       |
