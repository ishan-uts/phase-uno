import { Queue } from 'bullmq';
import { redis } from './redis';

export interface JobData {
  uploadId: string;
  filePath: string;
  userId: string;
}

export const queue = new Queue<JobData>('image-moderation', {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
  },
});
