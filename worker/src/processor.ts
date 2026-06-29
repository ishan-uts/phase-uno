import type { Job } from 'bullmq';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import type { Readable } from 'stream';
import fs from 'fs';
import { generatePhash, generateThumb } from '../../lib/phash';
import { hammingDistance } from '../../lib/hamming';
import { redis } from '../../lib/redis';
import { updateUploadResult, getRecentPhashes } from '../../lib/db';
import { onUploadComplete } from '../../hooks/onUploadComplete';
import type { JobData } from '../../lib/queue';

const THRESHOLD = Number(process.env.PHASH_HAMMING_THRESHOLD) || 10;
const CACHE_TTL = Number(process.env.PHASH_CACHE_TTL_SECONDS) || 86400;

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
});

async function publish(uploadId: string, payload: Record<string, unknown>) {
  await redis.publish(`upload:${uploadId}`, JSON.stringify(payload));
}

function parseS3Url(url: string): { bucket: string; key: string } {
  const parsed = new URL(url);
  const hostParts = parsed.hostname.split('.');

  // Virtual-hosted-style: https://<bucket>.s3.<region>.amazonaws.com/<key>
  if (hostParts.length >= 3 && hostParts[1] === 's3') {
    return {
      bucket: hostParts[0],
      key: decodeURIComponent(parsed.pathname.replace(/^\//, '')),
    };
  }

  // Path-style: http://<host>:<port>/<bucket>/<key> (MinIO/LocalStack with forcePathStyle)
  const segments = parsed.pathname.replace(/^\//, '').split('/');
  const bucket = segments.shift() ?? '';
  const key = decodeURIComponent(segments.join('/'));
  return { bucket, key };
}

async function downloadFromS3(url: string): Promise<Buffer> {
  const { bucket, key } = parseS3Url(url);
  const result = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  const stream = result.Body as Readable;
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export async function processJob(job: Job<JobData>): Promise<string> {
  const { uploadId, filePath, userId } = job.data;

  try {
    await updateUploadResult(uploadId, 'processing');

    const imageBuffer = await downloadFromS3(filePath);

    const [phash, thumbPath] = await Promise.all([
      generatePhash(imageBuffer),
      generateThumb(imageBuffer, uploadId),
    ]);

    const exactMatch = await redis.get(`phash:${phash}`);
    if (exactMatch) {
      const flaggedReason = `Duplicate of upload ${exactMatch} (distance: 0)`;
      await updateUploadResult(uploadId, 'flagged', phash, thumbPath, flaggedReason);
      await publish(uploadId, { status: 'flagged', phash, thumbPath, flaggedReason });
      await onUploadComplete({ uploadId, userId, status: 'flagged', phash, thumbPath });
      return 'flagged';
    }

    const recent = await getRecentPhashes(1000);
    let nearMatch: { id: string; distance: number } | null = null;
    for (const row of recent) {
      if (row.id === uploadId) continue;
      const distance = hammingDistance(phash, row.phash);
      if (distance <= THRESHOLD) {
        nearMatch = { id: row.id, distance };
        break;
      }
    }

    if (nearMatch) {
      const flaggedReason = `Near-duplicate of upload ${nearMatch.id} (distance: ${nearMatch.distance})`;
      await updateUploadResult(uploadId, 'flagged', phash, thumbPath, flaggedReason);
      await publish(uploadId, { status: 'flagged', phash, thumbPath, flaggedReason });
      await onUploadComplete({ uploadId, userId, status: 'flagged', phash, thumbPath });
      return 'flagged';
    }

    await redis.set(`phash:${phash}`, uploadId, 'EX', CACHE_TTL);
    await updateUploadResult(uploadId, 'clean', phash, thumbPath);
    await publish(uploadId, { status: 'clean', phash, thumbPath });
    await onUploadComplete({ uploadId, userId, status: 'clean', phash, thumbPath });
    return 'clean';
  } finally {
    await fs.promises.unlink(filePath).catch(() => {});
  }
}
