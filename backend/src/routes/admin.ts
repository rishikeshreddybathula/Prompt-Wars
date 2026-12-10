import { Router } from 'express';
import { Claim } from '../models/Claim';
import { Match } from '../models/Match';
import { Item } from '../models/Item';
import { Handover } from '../models/Handover';
import { AuditEvent } from '../models/AuditEvent';
import { User } from '../models/User';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { runInsightsAgent } from '../agents/workflow';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/analytics', async (_req, res, next) => {
  try {
    const analytics = await runInsightsAgent();
    res.json(analytics);
  } catch (err) {
    next(err);
  }
});

router.get('/claims', async (_req, res, next) => {
  try {
    const claims = await Claim.find().sort({ created_at: -1 }).limit(50);
    const enriched = await Promise.all(
      claims.map(async (c) => {
        const [claimant, match, handover] = await Promise.all([
          User.findById(c.claimant_id, { email: 1, full_name: 1 }),
          Match.findById(c.match_id),
          Handover.findOne({ claim_id: c._id }),
        ]);
        const [lostItem, foundItem] = match
          ? await Promise.all([
              Item.findById(match.lost_item_id, { title: 1, category: 1, status: 1, image_url: 1 }),
              Item.findById(match.found_item_id, { title: 1, category: 1, status: 1, image_url: 1 }),
            ])
          : [null, null];

        return {
          ...c.toObject(),
          claimant,
          match,
          lost_item: lostItem,
          found_item: foundItem,
          handover,
        };
      })
    );

    res.json({ claims: enriched });
  } catch (err) {
    next(err);
  }
});

router.get('/audit', async (_req, res, next) => {
  try {
    const events = await AuditEvent.find().sort({ created_at: -1 }).limit(60);
    res.json({ events });
  } catch (err) {
    next(err);
  }
});

export default router;
