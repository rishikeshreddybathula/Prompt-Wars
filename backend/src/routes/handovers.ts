import { Router } from 'express';
import { z } from 'zod';
import { Handover } from '../models/Handover';
import { Claim } from '../models/Claim';
import { Match } from '../models/Match';
import { Item } from '../models/Item';
import { requireAuth, requireAdmin, AuthRequest } from '../middleware/auth';
import { runHandoverAgent } from '../agents/workflow';
import { logAuditEvent } from '../utils/audit';

const router = Router();

const createHandoverSchema = z.object({
  claim_id: z.string().min(1),
  pickup_location: z.string().min(2).max(200).optional(),
  pickup_time: z.coerce.date().optional(),
});

const completeHandoverSchema = z.object({
  collection_code: z.string().min(3).max(20),
});

router.post('/', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const data = createHandoverSchema.parse(req.body);
    const handover = await runHandoverAgent({
      claimId: data.claim_id,
      pickupLocation: data.pickup_location,
      pickupTime: data.pickup_time,
    });
    res.status(201).json({ handover });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/complete', requireAuth, requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const { collection_code } = completeHandoverSchema.parse(req.body);
    const handover = await Handover.findById(req.params.id);
    if (!handover) {
      res.status(404).json({ error: 'Handover not found' });
      return;
    }

    if (handover.collection_code.toUpperCase() !== collection_code.trim().toUpperCase()) {
      res.status(400).json({ error: 'Invalid one-time collection code' });
      return;
    }

    handover.status = 'completed';
    handover.completed_at = new Date();
    handover.verified_by = req.user!.id as unknown as typeof handover.verified_by;
    await handover.save();

    const claim = await Claim.findById(handover.claim_id);
    if (claim) {
      const match = await Match.findById(claim.match_id);
      if (match) {
        await Item.updateMany(
          { _id: { $in: [match.lost_item_id, match.found_item_id] } },
          { status: 'returned' }
        );
      }
    }

    await logAuditEvent({
      actor_id: req.user!.id,
      actor_type: 'admin',
      action: 'handover_completed',
      entity_type: 'handover',
      entity_id: handover._id.toString(),
      details: { collection_code: handover.collection_code },
    });

    res.json({ handover });
  } catch (err) {
    next(err);
  }
});

export default router;
