import { Router } from 'express';
import { Item } from '../models/Item';
import { User } from '../models/User';
import { Claim } from '../models/Claim';
import { Handover } from '../models/Handover';
import {
  runMatchingAndNotificationAgents,
  runVerificationQuestionAgent,
  runVerificationEvaluationAgent,
  runHandoverAgent,
} from '../agents/workflow';
import { logAuditEvent } from '../utils/audit';

const router = Router();

/**
 * Demo Mode endpoint:
 * Simulates the full end-to-end journey from match -> claim -> hidden-detail verification
 * -> admin approval -> one-time handover code -> completed return!
 */
router.post('/simulate', async (_req, res, next) => {
  try {
    const student = await User.findOne({ email: 'student@campus.edu' });
    const admin = await User.findOne({ email: 'admin@campus.edu' });
    if (!student || !admin) {
      res.status(400).json({ error: 'Demo seed data not found. Run seed first.' });
      return;
    }

    const lostBag = await Item.findOne({
      title: /black backpack/i,
      status: { $in: ['lost', 'returned'] },
    });
    const foundBag = await Item.findOne({
      title: /black backpack/i,
      status: { $in: ['found', 'returned'] },
    });

    if (!lostBag || !foundBag) {
      res.status(400).json({ error: 'Seeded backpack pair not found.' });
      return;
    }

    // Reset statuses for repeatable demo runs
    lostBag.status = 'lost';
    foundBag.status = 'found';
    await Promise.all([lostBag.save(), foundBag.save()]);

    // 1. Matching + Notification Agents
    const matches = await runMatchingAndNotificationAgents(lostBag);
    const topMatch = matches[0];
    if (!topMatch) {
      res.status(500).json({ error: 'Matching pipeline did not produce a match.' });
      return;
    }

    // Remove previous demo claims for this match so demo is idempotent
    const oldClaims = await Claim.find({ match_id: topMatch._id });
    if (oldClaims.length > 0) {
      await Handover.deleteMany({ claim_id: { $in: oldClaims.map((c) => c._id) } });
      await Claim.deleteMany({ match_id: topMatch._id });
    }

    // 2. Verification Agent generates 3 hidden-detail questions
    const claim = await runVerificationQuestionAgent(topMatch, student._id.toString());

    // 3. Student answers hidden-detail questions & Verification Agent evaluates
    const demoAnswers = claim.questions.map((q, idx) => ({
      question_id: q.id,
      answer:
        idx === 0
          ? 'It has a bright red luggage tag on the top handle with initials A.M.'
          : idx === 1
            ? 'Black North Face nylon backpack.'
            : 'Lost near Main Science Library around yesterday afternoon; has a silver USB-C charger inside.',
    }));
    const evaluatedClaim = await runVerificationEvaluationAgent(claim, demoAnswers);

    // 4. Admin approves claim -> Handover Agent issues collection code
    evaluatedClaim.admin_decision = 'approved';
    evaluatedClaim.admin_notes = 'Demo Mode auto-approved based on high Verification Agent confidence.';
    evaluatedClaim.status = 'approved';
    await evaluatedClaim.save();

    await logAuditEvent({
      actor_id: admin._id.toString(),
      actor_type: 'admin',
      action: 'claim_approved_demo',
      entity_type: 'claim',
      entity_id: evaluatedClaim._id.toString(),
      details: { ai_confidence: evaluatedClaim.ai_confidence },
    });

    const handover = await runHandoverAgent({
      claimId: evaluatedClaim._id.toString(),
      pickupLocation: 'Student Union Security Desk, Room 104',
    });

    // 5. Complete handover with one-time collection code
    handover.status = 'completed';
    handover.completed_at = new Date();
    handover.verified_by = admin._id;
    await handover.save();

    lostBag.status = 'returned';
    foundBag.status = 'returned';
    await Promise.all([lostBag.save(), foundBag.save()]);

    await logAuditEvent({
      actor_id: admin._id.toString(),
      actor_type: 'admin',
      action: 'handover_completed_demo',
      entity_type: 'handover',
      entity_id: handover._id.toString(),
      details: { collection_code: handover.collection_code },
    });

    res.json({
      message: 'Full ReUnite AI Demo Journey completed: Match -> Verify -> Approve -> Handover!',
      lost_item_id: lostBag._id,
      found_item_id: foundBag._id,
      match: topMatch,
      claim: evaluatedClaim,
      handover,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
