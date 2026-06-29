import sharp from 'sharp';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
});

export async function generatePhash(imageBuffer: Buffer): Promise<string> {
  const { data } = await sharp(imageBuffer)
    .rotate()
    .resize(8, 8, { fit: 'fill' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = Array.from(data);
  const mean = pixels.reduce((sum, p) => sum + p, 0) / pixels.length;

  let hash = 0n;
  for (let i = 0; i < pixels.length; i++) {
    hash <<= 1n;
    if (pixels[i] >= mean) {
      hash |= 1n;
    }
  }

  return hash.toString(16).padStart(16, '0');
}

export async function generateThumb(imageBuffer: Buffer, uploadId: string): Promise<string> {
  const thumbBuffer = await sharp(imageBuffer)
    .rotate()
    .resize(200, 200, { fit: 'inside' })
    .jpeg({ quality: 80 })
    .toBuffer();

  const bucket = process.env.S3_BUCKET!;
  const key = `thumbs/${uploadId}.jpg`;

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: thumbBuffer,
      ContentType: 'image/jpeg',
    })
  );

  if (process.env.S3_FORCE_PATH_STYLE === 'true' && process.env.AWS_ENDPOINT_URL) {
    return `${process.env.AWS_ENDPOINT_URL}/${bucket}/${key}`;
  }
  return `https://${bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
}
