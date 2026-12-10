import { Router } from 'express';
import { Item } from '../models/Item';
import { Match } from '../models/Match';
import { optionalAuth, requireAuth, AuthRequest } from '../middleware/auth';
import { runMatchingAndNotificationAgents } from '../agents/workflow';
import { sanitizeItemForViewer } from '../utils/redaction';

const router = Router();

router.post('/search/:item_id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const item = await Item.findById(req.params.item_id);
    if (!item) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }

    const matches = await runMatchingAndNotificationAgents(item);
    res.json({ item_id: item._id, matches });
  } catch (err) {
    next(err);
  }
});

router.get('/:item_id', optionalAuth, async (req: AuthRequest, res, next) => {
  try {
    const item = await Item.findById(req.params.item_id);
    if (!item) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }

    const matches = await Match.find({
      $or: [{ lost_item_id: item._id }, { found_item_id: item._id }],
    }).sort({ final_score: -1 });

    const enriched = await Promise.all(
      matches.map(async (m) => {
        const [lostItem, foundItem] = await Promise.all([
          Item.findById(m.lost_item_id),
          Item.findById(m.found_item_id),
        ]);
        return {
          ...m.toObject(),
          lost_item: lostItem
            ? sanitizeItemForViewer(lostItem, {
                viewerId: req.user?.id,
                viewerRole: req.user?.role,
              })
            : null,
          found_item: foundItem
            ? sanitizeItemForViewer(foundItem, {
                viewerId: req.user?.id,
                viewerRole: req.user?.role,
              })
            : null,
        };
      })
    );

    res.json({
      source_item: sanitizeItemForViewer(item, {
        viewerId: req.user?.id,
        viewerRole: req.user?.role,
      }),
      matches: enriched,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
