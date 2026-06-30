import dotenv from 'dotenv';

dotenv.config();

/**
 * Centralised, typed access to environment variables. Reading them in one place
 * makes it obvious what the app needs and lets us fail fast when something is
 * missing in production.
 */
function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET', 'dev-only-insecure-secret'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
  trustProxy: (process.env.TRUST_PROXY ?? 'false').toLowerCase() === 'true',
};

export const isProduction = env.nodeEnv === 'production';
