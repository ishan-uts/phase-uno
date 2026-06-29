import type { Request, Response, NextFunction } from 'express';
import { redis } from '../../../lib/redis';

const WINDOW_SECONDS = 60;
const MAX_REQUESTS_PER_USER = 20;
const MAX_REQUESTS_PER_IP = 50;

async function isOverLimit(key: string, maxRequests: number): Promise<boolean> {
  const now = Date.now();
  const windowStart = now - WINDOW_SECONDS * 1000;

  await redis.zremrangebyscore(key, 0, windowStart);
  const count = await redis.zcard(key);

  if (count >= maxRequests) {
    return true;
  }

  await redis.zadd(key, now, `${now}-${Math.random()}`);
  await redis.expire(key, WINDOW_SECONDS);
  return false;
}

export async function rateLimit(req: Request, res: Response, next: NextFunction) {
  try {
    const ipOverLimit = await isOverLimit(`rl:ip:${req.ip}`, MAX_REQUESTS_PER_IP);
    if (ipOverLimit) {
      return res.status(429).json({ error: 'Too many requests' });
    }

    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const userOverLimit = await isOverLimit(`rl:upload:${userId}`, MAX_REQUESTS_PER_USER);
    if (userOverLimit) {
      return res.status(429).json({ error: 'Too many requests' });
    }

    next();
  } catch (err) {
    next(err);
  }
}
