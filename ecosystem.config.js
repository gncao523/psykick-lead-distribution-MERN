// PM2 process configuration for the VPS (no sudo required).
//
// Ports:
//   - The BACKEND reads its own PORT from backend/.env (via dotenv).
//   - The FRONTEND port is set here from the FRONTEND_PORT environment variable
//     (falls back to 3000). Use the public port you were assigned.
//
// Usage:
//   npm --prefix backend run build
//   npm --prefix frontend run build
//   FRONTEND_PORT=<public-port> pm2 start ecosystem.config.js
//   pm2 save
//
module.exports = {
  apps: [
    {
      name: 'lead-backend',
      cwd: './backend',
      script: 'dist/index.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
      },
    },
    {
      name: 'lead-frontend',
      cwd: './frontend',
      // Run the Next.js production server directly so PM2 owns the process.
      script: 'node_modules/next/dist/bin/next',
      args: 'start',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '400M',
      env: {
        NODE_ENV: 'production',
        PORT: process.env.FRONTEND_PORT || '3000',
      },
    },
  ],
};
