"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const Handover_1 = require("../models/Handover");
const Claim_1 = require("../models/Claim");
const Match_1 = require("../models/Match");
const Item_1 = require("../models/Item");
const auth_1 = require("../middleware/auth");
const workflow_1 = require("../agents/workflow");
const audit_1 = require("../utils/audit");
const router = (0, express_1.Router)();
const createHandoverSchema = zod_1.z.object({
    claim_id: zod_1.z.string().min(1),
    pickup_location: zod_1.z.string().min(2).max(200).optional(),
    pickup_time: zod_1.z.coerce.date().optional(),
});
const completeHandoverSchema = zod_1.z.object({
    collection_code: zod_1.z.string().min(3).max(20),
});
router.post('/', auth_1.requireAuth, async (req, res, next) => {
    try {
        const data = createHandoverSchema.parse(req.body);
        const handover = await (0, workflow_1.runHandoverAgent)({
            claimId: data.claim_id,
            pickupLocation: data.pickup_location,
            pickupTime: data.pickup_time,
        });
        res.status(201).json({ handover });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/complete', auth_1.requireAuth, auth_1.requireAdmin, async (req, res, next) => {
    try {
        const { collection_code } = completeHandoverSchema.parse(req.body);
        const handover = await Handover_1.Handover.findById(req.params.id);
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
        handover.verified_by = req.user.id;
        await handover.save();
        const claim = await Claim_1.Claim.findById(handover.claim_id);
        if (claim) {
            const match = await Match_1.Match.findById(claim.match_id);
            if (match) {
                await Item_1.Item.updateMany({ _id: { $in: [match.lost_item_id, match.found_item_id] } }, { status: 'returned' });
            }
        }
        await (0, audit_1.logAuditEvent)({
            actor_id: req.user.id,
            actor_type: 'admin',
            action: 'handover_completed',
            entity_type: 'handover',
            entity_id: handover._id.toString(),
            details: { collection_code: handover.collection_code },
        });
        res.json({ handover });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
