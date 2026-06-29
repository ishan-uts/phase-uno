import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import path from 'path';
import { randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { logger } from '../../lib/logger';
import { pool } from '../../lib/db';
import { redis } from '../../lib/redis';
import { queue } from '../../lib/queue';
import { basicAuth } from './middleware/basicAuth';
import uploadRouter from './routes/upload';
import statusRouter from './routes/status';
import flaggedRouter from './routes/flagged';

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN,
    methods: ['GET', 'POST', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);
app.use(express.json());

const HEALTH_CHECK_TIMEOUT_MS = 3000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Health check timed out')), ms)),
  ]);
}

app.get('/health', async (_req, res) => {
  try {
    await withTimeout(Promise.all([pool.query('SELECT 1'), redis.ping()]), HEALTH_CHECK_TIMEOUT_MS);
    res.status(200).json({ status: 'ok', ts: Date.now() });
  } catch (err) {
    res.status(503).json({ status: 'degraded', error: (err as Error).message });
  }
});

// Demo-only: issues a short-lived JWT for the bundled web UI so it has something to
// authenticate with. A host app integrating this module replaces this with its own
// login flow and never exposes a free-issuing token endpoint like this.
app.post('/auth/demo-token', (req, res) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({ error: 'JWT_SECRET is not configured' });
  }
  const userId = typeof req.body?.userId === 'string' ? req.body.userId : 'demo-user';
  const token = jwt.sign({ sub: userId }, secret, { expiresIn: '1h' });
  res.json({ token });
});

app.use('/upload', uploadRouter);
app.use('/upload', statusRouter);
app.use('/flagged', flaggedRouter);

app.use('/thumbs', express.static(path.join(UPLOAD_DIR, 'thumbs')));

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');
createBullBoard({
  queues: [new BullMQAdapter(queue)],
  serverAdapter,
});
app.use('/admin/queues', basicAuth, serverAdapter.getRouter());

app.use((err: Error & { errors?: Error[] }, _req: Request, res: Response, _next: NextFunction) => {
  const correlationId = randomUUID();
  const message = err.message || err.errors?.map((e) => e.message).join('; ') || String(err);
  logger.error({ correlationId, error: message }, 'Unhandled request error');
  res.status(500).json({ error: 'Internal server error', correlationId });
});

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'image-dedup API listening');
});
