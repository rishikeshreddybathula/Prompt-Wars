"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Claim_1 = require("../models/Claim");
const Match_1 = require("../models/Match");
const Item_1 = require("../models/Item");
const Handover_1 = require("../models/Handover");
const AuditEvent_1 = require("../models/AuditEvent");
const User_1 = require("../models/User");
const auth_1 = require("../middleware/auth");
const workflow_1 = require("../agents/workflow");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth, auth_1.requireAdmin);
router.get('/analytics', async (_req, res, next) => {
    try {
        const analytics = await (0, workflow_1.runInsightsAgent)();
        res.json(analytics);
    }
    catch (err) {
        next(err);
    }
});
router.get('/claims', async (_req, res, next) => {
    try {
        const claims = await Claim_1.Claim.find().sort({ created_at: -1 }).limit(50);
        const enriched = await Promise.all(claims.map(async (c) => {
            const [claimant, match, handover] = await Promise.all([
                User_1.User.findById(c.claimant_id, { email: 1, full_name: 1 }),
                Match_1.Match.findById(c.match_id),
                Handover_1.Handover.findOne({ claim_id: c._id }),
            ]);
            const [lostItem, foundItem] = match
                ? await Promise.all([
                    Item_1.Item.findById(match.lost_item_id, { title: 1, category: 1, status: 1, image_url: 1 }),
                    Item_1.Item.findById(match.found_item_id, { title: 1, category: 1, status: 1, image_url: 1 }),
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
        }));
        res.json({ claims: enriched });
    }
    catch (err) {
        next(err);
    }
});
router.get('/audit', async (_req, res, next) => {
    try {
        const events = await AuditEvent_1.AuditEvent.find().sort({ created_at: -1 }).limit(60);
        res.json({ events });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
