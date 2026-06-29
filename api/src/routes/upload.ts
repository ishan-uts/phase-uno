import { Router } from 'express';
import multer from 'multer';
import multerS3 from 'multer-s3';
import { S3Client, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import type { Readable } from 'stream';
import sanitize from 'sanitize-filename';
import { validate } from '../middleware/validate';
import { rateLimit } from '../middleware/rateLimit';
import { authenticate } from '../middleware/auth';
import { UploadBodySchema } from '../schemas/upload.schema';
import { insertUpload } from '../../../lib/db';
import { queue } from '../../../lib/queue';

const router = Router();

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAGIC_BYTE_READ_LENGTH = 4100;
const S3_BUCKET = process.env.S3_BUCKET!;

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
});

const upload = multer({
  storage: multerS3({
    s3,
    bucket: S3_BUCKET,
    key: (_req, _file, cb) => cb(null, `uploads/${randomUUID()}`),
  }),
  limits: { fileSize: Number(process.env.MAX_FILE_SIZE_MB || 10) * 1024 * 1024 },
});

function sanitizeOriginalName(originalname: string): string {
  const sanitized = sanitize(originalname).replace(/[^a-zA-Z0-9.\-_]/g, '');
  return sanitized.slice(0, 255) || 'upload';
}

async function readMagicBytesFromS3(key: string): Promise<Buffer> {
  const result = await s3.send(
    new GetObjectCommand({ Bucket: S3_BUCKET, Key: key, Range: `bytes=0-${MAGIC_BYTE_READ_LENGTH - 1}` })
  );
  const stream = result.Body as Readable;
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function deleteFromS3(key: string): Promise<void> {
  await s3.send(new DeleteObjectCommand({ Bucket: S3_BUCKET, Key: key })).catch(() => {});
}

router.post(
  '/',
  upload.single('file'),
  authenticate,
  rateLimit,
  validate(UploadBodySchema),
  async (req, res, next) => {
    try {
      const file = req.file as Express.MulterS3.File | undefined;
      if (!file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { fileTypeFromBuffer } = await import('file-type');
      const magicBytes = await readMagicBytesFromS3(file.key);
      const detected = await fileTypeFromBuffer(magicBytes);

      if (!detected || !ALLOWED_MIME_TYPES.has(detected.mime)) {
        await deleteFromS3(file.key);
        return res.status(400).json({ error: 'File content does not match an allowed image type' });
      }

      const userId = req.user!.userId;
      const safeFilename = sanitizeOriginalName(file.originalname);
      const id = await insertUpload(userId, safeFilename, file.location);

      await queue.add('process', {
        uploadId: id,
        filePath: file.location,
        userId,
      });

      res.status(202).json({ id });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
