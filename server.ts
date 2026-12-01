import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import { authRouter } from './src/routes/auth.ts';
import { studentsRouter } from './src/routes/students.ts';
import { teacherRouter } from './src/routes/teacher.ts';
import { adminRouter } from './src/routes/admin.ts';
import { notificationsRouter } from './src/routes/notifications.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);

const allowedCorsOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use((req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  const requestOrigin = `${req.protocol}://${req.get('host')}`;
  const isSameOrigin = !!origin && origin === requestOrigin;
  const isAllowedOrigin =
    !origin ||
    allowedCorsOrigins.length === 0 ||
    allowedCorsOrigins.includes(origin) ||
    isSameOrigin;

  const allowOrigin = !origin ? '*' : isAllowedOrigin ? origin : '';

  if (allowOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(isAllowedOrigin ? 204 : 403);
  }

  if (origin && !isAllowedOrigin) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }

  next();
});

const LARGE_UPLOAD_PATHS = new Set([
  '/api/teacher/questions',
  '/api/ai/convert-homework',
]);

const defaultJsonParser = express.json({ limit: '256kb' });
const largeJsonParser = express.json({ limit: '6mb' });

app.use((req: Request, res: Response, next: NextFunction) => {
  const isLargePatch =
    req.method === 'PATCH' &&
    (req.path.startsWith('/api/teacher/mission-attempts/') ||
      req.path.startsWith('/api/teacher/submissions/') ||
      req.path.startsWith('/api/teacher/questions/'));
  if ((req.method === 'POST' && LARGE_UPLOAD_PATHS.has(req.path)) || isLargePatch) {
    return largeJsonParser(req, res, next);
  }
  return defaultJsonParser(req, res, next);
});

app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (err && typeof err === 'object' && 'type' in err) {
    const errType = (err as { type?: string }).type;
    if (errType === 'entity.too.large') {
      return res.status(413).json({
        error: 'حجم داده‌های ارسالی بیش از حد مجاز است.',
      });
    }
    if (errType === 'entity.parse.failed') {
      return res.status(400).json({
        error: 'فرمت داده‌های ارسالی نامعتبر است.',
      });
    }
  }
  return next(err);
});

app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    await db.execute(sql`SELECT 1`);
    res.json({
      ok: true,
      status: 'healthy',
      db: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('GET /api/health failed:', error);
    res.status(503).json({
      ok: false,
      status: 'degraded',
      db: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

app.use('/api', authRouter);
app.use('/api', studentsRouter);
app.use('/api', teacherRouter);
app.use('/api', adminRouter);
app.use('/api', notificationsRouter);

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distPath, 'index.html');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        if (fs.existsSync(indexPath)) {
          return res.sendFile(indexPath);
        }
        return res.status(404).json({ error: 'Frontend build not found.' });
      });
    } else {
      console.warn(`dist folder not found at ${distPath}; serving API only.`);
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hero Students Land server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
