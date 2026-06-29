import { Router } from 'express';
import { validate } from '../middleware/validate';
import { ModerationBodySchema } from '../schemas/upload.schema';
import { getFlaggedUploads, updateUploadResult, updateModerationAction } from '../../../lib/db';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const rows = await getFlaggedUploads();
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate(ModerationBodySchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action, reason } = req.body;

    await updateUploadResult(id, action);
    await updateModerationAction(id, action, reason);

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
