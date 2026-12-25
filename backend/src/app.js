import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import metaRoutes from './routes/meta.routes.js';
import catalogRoutes from './routes/catalog.routes.js';
import cmsRoutes from './routes/cms.routes.js';
import authRoutes from './routes/auth.routes.js';
import accountRoutes from './routes/account.routes.js';
import cartRoutes from './routes/cart.routes.js';
import checkoutRoutes from './routes/checkout.routes.js';
import webhooksRoutes from './routes/webhooks.routes.js';
import ordersRoutes from './routes/orders.routes.js';
import phase2Routes from './routes/phase2.routes.js';
import adminAuthRoutes from './routes/admin/adminAuth.routes.js';
import adminCatalogRoutes from './routes/admin/adminCatalog.routes.js';
import adminOpsRoutes from './routes/admin/adminOps.routes.js';
import adminPhase2Routes from './routes/admin/adminPhase2.routes.js';
import adminMediaRoutes, { UPLOADS_ROOT } from './routes/admin/adminMedia.routes.js';
import adminCmsSuiteRoutes from './routes/admin/adminCmsSuite.routes.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  const allowedOrigins = env.frontendOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (env.nodeEnv !== 'production') {
    if (!allowedOrigins.includes('http://localhost:3000')) allowedOrigins.push('http://localhost:3000');
    if (!allowedOrigins.includes('http://127.0.0.1:3000')) allowedOrigins.push('http://127.0.0.1:3000');
  }

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
        return cb(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  // Capture raw body for exact Razorpay webhook HMAC-SHA256 signature verification
  app.use(
    express.json({
      limit: '16mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use('/uploads', express.static(UPLOADS_ROOT, { fallthrough: true }));
  app.use('/api', apiLimiter);

  app.use('/api/v1', metaRoutes);
  app.use('/api/v1', catalogRoutes);
  app.use('/api/v1', cmsRoutes);
  app.use('/api/v1', authRoutes);
  app.use('/api/v1', accountRoutes);
  app.use('/api/v1', cartRoutes);
  app.use('/api/v1', checkoutRoutes);
  app.use('/api/v1', webhooksRoutes);
  app.use('/api/v1', ordersRoutes);
  app.use('/api/v1', phase2Routes);
  app.use('/api/v1', adminAuthRoutes);
  app.use('/api/v1', adminCatalogRoutes);
  app.use('/api/v1', adminOpsRoutes);
  app.use('/api/v1', adminPhase2Routes);
  app.use('/api/v1', adminMediaRoutes);
  app.use('/api/v1', adminCmsSuiteRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
