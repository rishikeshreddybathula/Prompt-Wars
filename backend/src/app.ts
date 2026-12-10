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
  app.use(
    cors({
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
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
