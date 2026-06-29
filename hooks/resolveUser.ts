import type { Request } from 'express';
import jwt from 'jsonwebtoken';

export async function resolveUser(req: Request): Promise<{ userId: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice('Bearer '.length);
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return null;
  }

  try {
    const payload = jwt.verify(token, secret);
    if (typeof payload === 'string' || !payload.sub) {
      return null;
    }
    return { userId: String(payload.sub) };
  } catch {
    return null;
  }
}
