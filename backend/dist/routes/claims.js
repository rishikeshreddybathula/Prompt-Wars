"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const Claim_1 = require("../models/Claim");
const Match_1 = require("../models/Match");
const Item_1 = require("../models/Item");
const Handover_1 = require("../models/Handover");
const Notification_1 = require("../models/Notification");
const auth_1 = require("../middleware/auth");
const rateLimit_1 = require("../middleware/rateLimit");
const workflow_1 = require("../agents/workflow");
const audit_1 = require("../utils/audit");
const redaction_1 = require("../utils/redaction");
const router = (0, express_1.Router)();
const createClaimSchema = zod_1.z.object({
    match_id: zod_1.z.string().min(1),
});
const submitAnswersSchema = zod_1.z.object({
    answers: zod_1.z
        .array(zod_1.z.object({
        question_id: zod_1.z.string().min(1),
        answer: zod_1.z.string().min(1).max(1000),
    }))
        .min(1),
});
const decisionSchema = zod_1.z.object({
    decision: zod_1.z.enum(['approved', 'rejected']),
    admin_notes: zod_1.z.string().max(1000).optional(),
    pickup_location: zod_1.z.string().max(200).optional(),
    pickup_time: zod_1.z.coerce.date().optional(),
});
router.post('/', auth_1.requireAuth, rateLimit_1.claimRateLimiter, async (req, res, next) => {
    try {
        const { match_id } = createClaimSchema.parse(req.body);
        const match = await Match_1.Match.findById(match_id);
        if (!match) {
            res.status(404).json({ error: 'Match not found' });
            return;
        }
        const existing = await Claim_1.Claim.findOne({
            match_id: match._id,
            claimant_id: req.user.id,
        });
        if (existing) {
            res.json({ claim: existing });
            return;
        }
        const claim = await (0, workflow_1.runVerificationQuestionAgent)(match, req.user.id);
        res.status(201).json({ claim });
    }
    catch (err) {
        next(err);
    }
});
router.get('/:id', auth_1.requireAuth, async (req, res, next) => {
    try {
        const claim = await Claim_1.Claim.findById(req.params.id);
        if (!claim) {
            res.status(404).json({ error: 'Claim not found' });
            return;
        }
        const isOwner = claim.claimant_id.toString() === req.user.id;
        const isAdmin = req.user.role === 'admin';
        if (!isOwner && !isAdmin) {
            res.status(403).json({ error: 'Not authorized to view this claim' });
            return;
        }
        const match = await Match_1.Match.findById(claim.match_id);
        const [lostItem, foundItem, handover] = await Promise.all([
            match ? Item_1.Item.findById(match.lost_item_id) : null,
            match ? Item_1.Item.findById(match.found_item_id) : null,
            Handover_1.Handover.findOne({ claim_id: claim._id }),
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
                ? (0, redaction_1.sanitizeItemForViewer)(lostItem, {
                    viewerId: req.user.id,
                    viewerRole: req.user.role,
                })
                : null,
            found_item: foundItem
                ? (0, redaction_1.sanitizeItemForViewer)(foundItem, {
                    viewerId: req.user.id,
                    viewerRole: req.user.role,
                    isApprovedOwner: claim.status === 'approved',
                })
                : null,
            handover,
        });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/answers', auth_1.requireAuth, rateLimit_1.claimRateLimiter, async (req, res, next) => {
    try {
        const { answers } = submitAnswersSchema.parse(req.body);
        const claim = await Claim_1.Claim.findById(req.params.id);
        if (!claim) {
            res.status(404).json({ error: 'Claim not found' });
            return;
        }
        if (claim.claimant_id.toString() !== req.user.id && req.user.role !== 'admin') {
            res.status(403).json({ error: 'Not authorized to answer this claim' });
            return;
        }
        const updated = await (0, workflow_1.runVerificationEvaluationAgent)(claim, answers);
        res.json({ claim: updated });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/decision', auth_1.requireAuth, auth_1.requireAdmin, async (req, res, next) => {
    try {
        const data = decisionSchema.parse(req.body);
        const claim = await Claim_1.Claim.findById(req.params.id);
        if (!claim) {
            res.status(404).json({ error: 'Claim not found' });
            return;
        }
        claim.admin_decision = data.decision;
        claim.admin_notes = data.admin_notes || '';
        claim.status = data.decision === 'approved' ? 'approved' : 'rejected';
        await claim.save();
        await (0, audit_1.logAuditEvent)({
            actor_id: req.user.id,
            actor_type: 'admin',
            action: `claim_${data.decision}`,
            entity_type: 'claim',
            entity_id: claim._id.toString(),
            details: { admin_notes: claim.admin_notes },
        });
        let handover = null;
        if (data.decision === 'approved') {
            handover = await (0, workflow_1.runHandoverAgent)({
                claimId: claim._id.toString(),
                pickupLocation: data.pickup_location,
                pickupTime: data.pickup_time,
            });
        }
        else {
            await Notification_1.Notification.create({
                user_id: claim.claimant_id,
                title: 'Claim Update',
                message: 'Your ownership verification claim was not approved. Please contact campus security if needed.',
                type: 'claim_update',
                claim_id: claim._id,
            });
        }
        res.json({ claim, handover });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
