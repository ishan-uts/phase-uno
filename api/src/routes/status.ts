import { Router } from 'express';
import Redis from 'ioredis';
import { getUploadById } from '../../../lib/db';
import { logger } from '../../../lib/logger';

const router = Router();

const TERMINAL_STATUSES = new Set(['clean', 'flagged', 'approved', 'rejected', 'failed']);
const SAFETY_TIMEOUT_MS = 60_000;
const HEARTBEAT_INTERVAL_MS = 30_000;

router.get('/:id/stream', async (req, res, next) => {
  const { id } = req.params;

  let upload;
  try {
    upload = await getUploadById(id);
  } catch (err) {
    return next(err);
  }

  if (!upload) {
    return res.status(404).json({ error: 'Upload not found' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // Past this point headers are already sent, so failures can no longer be
  // forwarded via next(err) — they're logged and the stream is closed instead.

  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n');
  }, HEARTBEAT_INTERVAL_MS);

  if (TERMINAL_STATUSES.has(upload.status)) {
    clearInterval(heartbeat);
    res.write(
      `data: ${JSON.stringify({
        status: upload.status,
        phash: upload.phash,
        thumbPath: upload.thumb_path,
        flaggedReason: upload.flagged_reason,
      })}\n\n`
    );
    return res.end();
  }

  const subscriber = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: Number(process.env.REDIS_PORT) || 6379,
    maxRetriesPerRequest: null,
  });

  const channel = `upload:${id}`;

  subscriber.on('error', (err) => {
    logger.error({ uploadId: id, error: err.message }, 'SSE subscriber error');
  });

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    clearInterval(heartbeat);
    subscriber.unsubscribe(channel).catch(() => {});
    subscriber.quit().catch(() => {});
  };

  try {
    await subscriber.subscribe(channel);
  } catch (err) {
    logger.error({ uploadId: id, error: (err as Error).message }, 'Failed to subscribe to SSE channel');
    cleanup();
    return res.end();
  }

  const timeout = setTimeout(() => {
    res.end();
    cleanup();
  }, SAFETY_TIMEOUT_MS);

  subscriber.on('message', (_chan, message) => {
    clearTimeout(timeout);
    res.write(`data: ${message}\n\n`);
    res.end();
    cleanup();
  });

  req.on('close', () => {
    clearTimeout(timeout);
    cleanup();
  });
});

router.get('/:id/status', async (req, res, next) => {
  try {
    const { id } = req.params;
    const upload = await getUploadById(id);
    if (!upload) {
      return res.status(404).json({ error: 'Upload not found' });
    }

    res.json({
      id: upload.id,
      status: upload.status,
      flaggedReason: upload.flagged_reason,
      thumbPath: upload.thumb_path,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
