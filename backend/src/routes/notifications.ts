import { Router } from 'express';
import { Notification } from '../models/Notification';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const notifications = await Notification.find({ user_id: req.user!.id })
      .sort({ created_at: -1 })
      .limit(30);
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/read', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user_id: req.user!.id },
      { read: true },
      { new: true }
    );
    res.json({ notification });
  } catch (err) {
    next(err);
  }
});

export default router;
