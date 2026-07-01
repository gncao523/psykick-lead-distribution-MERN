# VPS Deployment Guide

This guide deploys the Lead Distribution Platform on an Ubuntu VPS using **PM2**,
without requiring `sudo`. MySQL is assumed to be already installed on the server,
with credentials provided to you.

> **Ports.** You are given two ports:
> - a **public** port for the frontend (Next.js) — the app is reached here;
> - an **internal** port for the backend (Express) — not publicly exposed.
>
> Replace `<FRONTEND_PORT>` and `<BACKEND_PORT>` below with the values you were
> given. The frontend talks to the backend internally over `127.0.0.1:<BACKEND_PORT>`.

---

## 1. Clone the repository

```bash
git clone https://github.com/gncao523/psykick-lead-distribution-MERN.git
cd psykick-lead-distribution-MERN
```

## 2. Install Node.js and PM2 (no sudo)

If Node.js is not already available, install it per-user with `nvm`:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
# reload your shell, then:
nvm install 20
npm install -g pm2
```

## 3. Configure and set up the backend

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```dotenv
DATABASE_URL="mysql://<DB_USER>:<DB_PASSWORD>@127.0.0.1:3306/<DB_NAME>"
PORT=<BACKEND_PORT>
JWT_SECRET="<a-long-random-string>"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="*"
TRUST_PROXY=true
SEED_ADMIN_EMAIL="admin@yourdomain.com"
SEED_ADMIN_PASSWORD="<choose-a-strong-password>"
SEED_ADMIN_NAME="Administrator"
```

Install, create the schema, seed the admin, and build:

```bash
npm install
npx prisma migrate deploy     # creates all tables in MySQL
npm run seed                  # creates the admin login
npm run build                 # compiles to dist/
```

> If your MySQL user cannot create databases, ask for the database to be created
> first, then `migrate deploy` only creates tables inside it. As an alternative to
> migrations you can run `npx prisma db push` to sync the schema directly.

## 4. Configure and build the frontend

```bash
cd ../frontend
cp .env.example .env
```

Edit `frontend/.env`:

```dotenv
BACKEND_INTERNAL_URL="http://127.0.0.1:<BACKEND_PORT>"
PORT=<FRONTEND_PORT>
```

Install and build:

```bash
npm install
npm run build
```

## 5. Start both apps with PM2

From the repository root:

```bash
cd ..
FRONTEND_PORT=<FRONTEND_PORT> pm2 start ecosystem.config.js
pm2 save
```

- `lead-backend` reads its port from `backend/.env` (`PORT=<BACKEND_PORT>`).
- `lead-frontend` listens on `<FRONTEND_PORT>`.

Optional: make PM2 restart on server reboot (prints a command you may run, or ask
the admin if it needs elevated privileges):

```bash
pm2 startup
```

## 6. Managing the apps

```bash
pm2 status                    # see both processes
pm2 restart lead-backend      # restart backend
pm2 restart lead-frontend     # restart frontend
pm2 restart all               # restart everything
pm2 stop all                  # stop
pm2 reload ecosystem.config.js # reload after code/config changes
```

## 7. Checking logs

```bash
pm2 logs                      # tail both apps
pm2 logs lead-backend         # backend only
pm2 logs lead-frontend        # frontend only
pm2 logs --lines 200          # more history
```

## 8. Accessing the deployed app

- Admin UI: `http://<VPS_IP>:<FRONTEND_PORT>/`
- Public form: `http://<VPS_IP>:<FRONTEND_PORT>/<form-slug>` (e.g. `/lead-registration`)

Log in with the seeded admin credentials, then create clients → create the form →
create the distribution → share the public form URL.

## 9. Updating after new commits

```bash
git pull
npm --prefix backend install && npm --prefix backend run build && npx --prefix backend prisma migrate deploy
npm --prefix frontend install && npm --prefix frontend run build
pm2 restart all
```

## Troubleshooting

- **Frontend loads but API calls fail / 502** — confirm the backend is running
  (`pm2 status`) and that `BACKEND_INTERNAL_URL` in `frontend/.env` matches
  `PORT` in `backend/.env`.
- **Lead IP shows the proxy address** — ensure `TRUST_PROXY=true` in
  `backend/.env` and that the public reverse proxy forwards `X-Forwarded-For`.
- **`prisma migrate deploy` fails to connect** — verify `DATABASE_URL` and that
  the MySQL user has access to the target database.
