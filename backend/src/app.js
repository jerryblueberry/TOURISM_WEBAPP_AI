import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import fs from 'fs';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { withRequestContext } from './lib/requestContext.js';
import routes from './routes/index.js';
import healthRoutes from './modules/health/health.routes.js';
import { initSentry } from './lib/sentry.js';
import { ensureCsrfCookie, validateCsrf } from './middleware/csrf.js';
import { installBigIntJson } from './lib/json.js';

installBigIntJson();
initSentry().catch(() => {});

export function createApp() {
  const app = express();

  fs.mkdirSync(env.uploadDir, { recursive: true });

  app.set('trust proxy', 1);
  app.use(withRequestContext);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.corsOrigins.includes(origin) || env.nodeEnv !== 'production') {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(ensureCsrfCookie);
  app.use(validateCsrf);

  // File names are UUIDs and never change, so they can be cached forever. In production Caddy serves
  // /uploads straight from the volume (see docker/Caddyfile.prod); this is the dev / fallback path.
  app.use(
    '/uploads',
    express.static(env.uploadDir, {
      maxAge: '365d',
      immutable: true,
      index: false,
      dotfiles: 'deny',
      fallthrough: true,
      setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
    })
  );

  app.use(healthRoutes);
  app.get('/', (req, res) => {
    res.json({ success: true, name: 'tourism-api', version: '2.0.0' });
  });

  app.use('/api', routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
