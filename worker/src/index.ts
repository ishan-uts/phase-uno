import { Worker } from 'bullmq';
import { redis } from '../../lib/redis';
import { logger } from '../../lib/logger';
import { processJob } from './processor';
import { updateUploadResult } from '../../lib/db';
import type { JobData } from '../../lib/queue';

const worker = new Worker<JobData>('image-moderation', processJob, {
  connection: redis,
  concurrency: 4,
});

worker.on('completed', (job) => {
  const durationMs = job.finishedOn && job.processedOn ? job.finishedOn - job.processedOn : undefined;
  logger.info(
    { uploadId: job.data.uploadId, status: job.returnvalue, durationMs },
    'Job completed'
  );
});

worker.on('failed', async (job, err) => {
  logger.error(
    { uploadId: job?.data.uploadId, error: err.message },
    'Job failed'
  );
  if (!job) return;

  const isFinalAttempt = job.attemptsMade >= (job.opts.attempts ?? 1);
  if (!isFinalAttempt) return;

  const { uploadId } = job.data;
  await updateUploadResult(uploadId, 'failed', undefined, undefined, err.message.slice(0, 255));
  await redis.publish(
    `upload:${uploadId}`,
    JSON.stringify({ status: 'failed', flaggedReason: err.message.slice(0, 255) })
  );
});

async function shutdown(signal: string) {
  logger.info({ signal }, 'Received shutdown signal, shutting down gracefully');
  await worker.close();
  await redis.quit();
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
