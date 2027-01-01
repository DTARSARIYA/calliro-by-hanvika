import zlib from 'node:zlib';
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
import conciergeRoutes from './routes/concierge.routes.js';

export function createApp() {
  const app = express();

  // Trust Render / reverse-proxy X-Forwarded-For headers for rate-limiting & client IP
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  const normalizeOrigin = (value) => value.trim().replace(/\/+$/, '');
  const allowedOrigins = Array.from(
    new Set(
      [
        'https://calliro-by-hanvika.vercel.app',
        'https://calliro-ind.vercel.app',
        ...env.frontendOrigin.split(','),
        ...(env.nodeEnv !== 'production'
          ? ['http://localhost:3000', 'http://127.0.0.1:3000']
          : []),
      ]
        .map(normalizeOrigin)
        .filter(Boolean)
    )
  );

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (allowedOrigins.includes(normalizeOrigin(origin))) return cb(null, true);
        return cb(new Error(`Not allowed by CORS: ${origin}`));
      },
      credentials: true,
      methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-cart-token', 'x-concierge-session-id'],
    })
  );

  // Lightweight unthrottled health endpoints for Render health checks
  const simpleHealthHandler = (_req, res) =>
    res.status(200).json({ ok: true, status: 'healthy', service: 'calliro-india-backend' });
  app.get('/health', simpleHealthHandler);
  app.get('/api/health', simpleHealthHandler);

  // Larger JSON body limit strictly scoped to admin media upload endpoints
  app.use(
    '/api/v1/admin/media',
    express.json({ limit: '72mb' })
  );

  // Capture raw body for exact Razorpay webhook HMAC-SHA256 signature verification
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  // Lightweight zero-dependency gzip compression for JSON API responses (leaves /uploads untouched)
  app.use('/api', (req, res, next) => {
    const accept = String(req.headers['accept-encoding'] || '');
    if (!accept.includes('gzip')) return next();
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.headersSent) return originalJson(body);
      try {
        const jsonStr = JSON.stringify(body);
        if (jsonStr.length < 1024) return originalJson(body);
        const compressed = zlib.gzipSync(Buffer.from(jsonStr, 'utf8'));
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Content-Length', String(compressed.length));
        return res.send(compressed);
      } catch {
        return originalJson(body);
      }
    };
    return next();
  });

  app.use(
    '/uploads',
    express.static(UPLOADS_ROOT, {
      fallthrough: true,
      acceptRanges: true,
      maxAge: '7d',
      setHeaders: (res) => {
        const reqOrigin = res.req?.headers?.origin;
        if (reqOrigin && allowedOrigins.includes(normalizeOrigin(reqOrigin))) {
          res.setHeader('Access-Control-Allow-Origin', reqOrigin);
          res.setHeader('Vary', 'Origin');
        }
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      },
    })
  );
  app.use('/api', apiLimiter);

  app.use('/api', conciergeRoutes);
  app.use('/api/v1', conciergeRoutes);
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
