import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { env, isProduction } from './config/env';
import routes from './routes';
import { notFoundHandler, errorHandler } from './middleware/errorHandler';
import { securityHeaders } from './middleware/securityHeaders';

export function createApp() {
  const app = express();

  // Behind a reverse proxy on the VPS we must trust it to read the real client IP.
  if (env.trustProxy) {
    app.set('trust proxy', true);
  }

  app.use(securityHeaders);
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(morgan(isProduction ? 'combined' : 'dev'));

  const origins = env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((o) => o.trim());
  app.use(cors({ origin: origins, credentials: true }));

  app.get('/', (_req, res) => res.json({ name: 'Lead Distribution API', status: 'ok' }));
  app.use('/api', routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
