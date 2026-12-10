import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/auth';
import firebaseAuthRoutes from './routes/firebaseAuth';
import itemRoutes from './routes/items';
import matchRoutes from './routes/matches';
import claimRoutes from './routes/claims';
import handoverRoutes from './routes/handovers';
import adminRoutes from './routes/admin';
import notificationRoutes from './routes/notifications';
import demoRoutes from './routes/demo';
import { UPLOAD_DIR } from './middleware/upload';
import { apiRateLimiter } from './middleware/rateLimit';
import { errorHandler } from './middleware/errorHandler';
import { getDbMode } from './config/db';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  // Allowed frontend origins: standard Vite dev ports plus any configured URLs.
  // Set FRONTEND_URL to a single URL, or FRONTEND_URLS to a comma-separated list.
  const configuredUrls = (process.env.FRONTEND_URLS || process.env.FRONTEND_URL || '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);
  const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    ...configuredUrls,
  ];

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow non-browser tools (curl, Postman) and whitelisted origins
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`Origin ${origin} not allowed by CORS`));
        }
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use('/api', apiRateLimiter);

  // Serve uploaded images statically
  app.use('/uploads', express.static(UPLOAD_DIR));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'ReUnite AI Backend (Express + MongoDB)',
      db_mode: getDbMode(),
      gemini_configured: Boolean(process.env.GEMINI_API_KEY),
      firebase_configured: Boolean(process.env.FIREBASE_PROJECT_ID),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/auth', firebaseAuthRoutes);
  app.use('/api/items', itemRoutes);
  app.use('/api/matches', matchRoutes);
  app.use('/api/claims', claimRoutes);
  app.use('/api/handovers', handoverRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/demo', demoRoutes);

  app.use(errorHandler);

  return app;
}
