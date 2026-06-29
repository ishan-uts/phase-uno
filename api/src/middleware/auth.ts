import type { Request, Response, NextFunction } from 'express';
import { resolveUser } from '../../../hooks/resolveUser';

declare global {
  namespace Express {
    interface Request {
      user?: { userId: string };
    }
  }
}

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  const user = await resolveUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  req.user = user;
  next();
}
