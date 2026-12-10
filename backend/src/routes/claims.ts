import { Router } from 'express';
import { z } from 'zod';
import { Claim } from '../models/Claim';
import { Match } from '../models/Match';
import { Item } from '../models/Item';
import { Handover } from '../models/Handover';
import { Notification } from '../models/Notification';
import { requireAuth, requireAdmin, AuthRequest } from '../middleware/auth';
import { claimRateLimiter } from '../middleware/rateLimit';
import {
  runVerificationQuestionAgent,
  runVerificationEvaluationAgent,
  runHandoverAgent,
} from '../agents/workflow';
import { logAuditEvent } from '../utils/audit';
import { sanitizeItemForViewer } from '../utils/redaction';

const router = Router();

const createClaimSchema = z.object({
  match_id: z.string().min(1),
});

const submitAnswersSchema = z.object({
  answers: z
    .array(
      z.object({
        question_id: z.string().min(1),
        answer: z.string().min(1).max(1000),
      })
    )
    .min(1),
});

const decisionSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  admin_notes: z.string().max(1000).optional(),
  pickup_location: z.string().max(200).optional(),
  pickup_time: z.coerce.date().optional(),
});

router.post('/', requireAuth, claimRateLimiter, async (req: AuthRequest, res, next) => {
  try {
    const { match_id } = createClaimSchema.parse(req.body);
    const match = await Match.findById(match_id);
    if (!match) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }

    const existing = await Claim.findOne({
      match_id: match._id,
      claimant_id: req.user!.id,
    });
    if (existing) {
      res.json({ claim: existing });
      return;
    }

    const claim = await runVerificationQuestionAgent(match, req.user!.id);
    res.status(201).json({ claim });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) {
      res.status(404).json({ error: 'Claim not found' });
      return;
    }

    const isOwner = claim.claimant_id.toString() === req.user!.id;
    const isAdmin = req.user!.role === 'admin';
    if (!isOwner && !isAdmin) {
      res.status(403).json({ error: 'Not authorized to view this claim' });
      return;
    }

    const match = await Match.findById(claim.match_id);
    const [lostItem, foundItem, handover] = await Promise.all([
      match ? Item.findById(match.lost_item_id) : null,
      match ? Item.findById(match.found_item_id) : null,
      Handover.findOne({ claim_id: claim._id }),
    ]);

    // Redact expected_hint from questions for non-admins!
    const safeClaim = claim.toObject();
    if (!isAdmin) {
      safeClaim.questions = safeClaim.questions.map((q) => ({
        id: q.id,
        question: q.question,
        expected_hint: '',
      }));
    }

    res.json({
      claim: safeClaim,
      match,
      lost_item: lostItem
        ? sanitizeItemForViewer(lostItem, {
            viewerId: req.user!.id,
            viewerRole: req.user!.role,
          })
        : null,
      found_item: foundItem
        ? sanitizeItemForViewer(foundItem, {
            viewerId: req.user!.id,
            viewerRole: req.user!.role,
            isApprovedOwner: claim.status === 'approved',
          })
        : null,
      handover,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/answers', requireAuth, claimRateLimiter, async (req: AuthRequest, res, next) => {
  try {
    const { answers } = submitAnswersSchema.parse(req.body);
    const claim = await Claim.findById(req.params.id);
    if (!claim) {
      res.status(404).json({ error: 'Claim not found' });
      return;
    }
    if (claim.claimant_id.toString() !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to answer this claim' });
      return;
    }

    const updated = await runVerificationEvaluationAgent(claim, answers);
    res.json({ claim: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/decision', requireAuth, requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const data = decisionSchema.parse(req.body);
    const claim = await Claim.findById(req.params.id);
    if (!claim) {
      res.status(404).json({ error: 'Claim not found' });
      return;
    }

    claim.admin_decision = data.decision;
    claim.admin_notes = data.admin_notes || '';
    claim.status = data.decision === 'approved' ? 'approved' : 'rejected';
    await claim.save();

    await logAuditEvent({
      actor_id: req.user!.id,
      actor_type: 'admin',
      action: `claim_${data.decision}`,
      entity_type: 'claim',
      entity_id: claim._id.toString(),
      details: { admin_notes: claim.admin_notes },
    });

    let handover = null;
    if (data.decision === 'approved') {
      handover = await runHandoverAgent({
        claimId: claim._id.toString(),
        pickupLocation: data.pickup_location,
        pickupTime: data.pickup_time,
      });
    } else {
      await Notification.create({
        user_id: claim.claimant_id,
        title: 'Claim Update',
        message: 'Your ownership verification claim was not approved. Please contact campus security if needed.',
        type: 'claim_update',
        claim_id: claim._id,
      });
    }

    res.json({ claim, handover });
  } catch (err) {
    next(err);
  }
});

export default router;
