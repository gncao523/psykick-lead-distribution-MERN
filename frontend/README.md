# Frontend — Lead Distribution UI

Next.js (App Router, TypeScript) application providing the admin dashboard and
the public lead form.

## Key design point: the backend stays internal

On the VPS the Express backend is **not** publicly exposed. The browser therefore
never calls it directly. Instead, every browser request goes to a same-origin
proxy route handler (`app/api/proxy/[...path]/route.ts`) running on the public
Next.js server, which forwards it to the internal backend and preserves the
visitor's real IP via `X-Forwarded-For`.

```
Browser ──▶ Next.js (public port) ──▶ /api/proxy ──▶ Express (internal port)
```

## Structure

```
frontend/
├── app/
│   ├── layout.tsx                 # root layout + AuthProvider
│   ├── page.tsx                   # redirect to /dashboard or /login
│   ├── login/page.tsx             # admin login
│   ├── [slug]/page.tsx            # PUBLIC lead form (e.g. /lead-registration)
│   ├── api/proxy/[...path]/route.ts  # proxy to internal backend
│   └── (admin)/                   # authenticated admin area
│       ├── layout.tsx             # sidebar + auth guard
│       ├── dashboard/page.tsx
│       ├── clients/page.tsx
│       ├── clients/[id]/page.tsx  # client detail + received leads
│       ├── form/page.tsx
│       ├── distribution/page.tsx
│       ├── distribution/detail/page.tsx
│       └── leads/page.tsx
├── components/                    # reusable UI (tables, modals, forms, states)
└── lib/                           # api client, auth context, types, constants
```

## Environment variables

Copy `.env.example` to `.env.local` (dev) or `.env` (prod):

| Variable               | Purpose                                                        |
| ---------------------- | -------------------------------------------------------------- |
| `BACKEND_INTERNAL_URL` | Internal URL of the Express backend, e.g. `http://127.0.0.1:4000` |
| `PORT`                 | Port the Next.js server listens on (public-facing port)        |

`BACKEND_INTERNAL_URL` is only read on the server (never shipped to the browser),
so the backend address is never exposed.

## Local development

```bash
npm install
cp .env.example .env.local     # set BACKEND_INTERNAL_URL to your backend
npm run dev                    # http://localhost:3000
```

## Production build

```bash
npm install
npm run build
npm start                      # or run via PM2 (see repo root README)
```
