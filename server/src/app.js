import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import briefRoutes from './routes/briefs.js';
import shareRoutes from './routes/share.js';
import { geminiEnabled } from './agent/gemini.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const origins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  app.use(
    cors((req, cb) => {
      const origin = req.headers.origin;
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      // Allowed: no origin, same origin (frontend + API on one domain), or a listed origin
      const sameOrigin = origin && host && origin.replace(/^https?:\/\//, '') === host;
      if (!origin || sameOrigin || origins.includes('*') || origins.includes(origin)) return cb(null, { origin: true });
      cb(new Error(`Origin ${origin} not allowed`));
    })
  );
  app.use(express.json({ limit: '200kb' }));

  app.get('/api/health', (req, res) =>
    res.json({ ok: true, service: 'briefready-api', engine: geminiEnabled() ? 'gemini' : 'demo' })
  );

  // AI routes are rate limited to protect the API key
  app.use('/api/briefs', rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }));
  app.use('/api/auth', rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: true, legacyHeaders: false }));

  app.use('/api/share', rateLimit({ windowMs: 60_000, limit: 40, standardHeaders: true, legacyHeaders: false }));

  app.use('/api/auth', authRoutes);
  app.use('/api/share', shareRoutes);
  app.use('/api/briefs', briefRoutes);

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error('[error]', err.message);
    const status = err.status || (err.message?.startsWith('Origin') ? 403 : 500);
    res.status(status).json({ error: status === 500 ? 'Something went wrong. Please try again.' : err.message });
  });

  return app;
}
