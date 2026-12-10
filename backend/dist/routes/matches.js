"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Item_1 = require("../models/Item");
const Match_1 = require("../models/Match");
const auth_1 = require("../middleware/auth");
const workflow_1 = require("../agents/workflow");
const redaction_1 = require("../utils/redaction");
const router = (0, express_1.Router)();
router.post('/search/:item_id', auth_1.requireAuth, async (req, res, next) => {
    try {
        const item = await Item_1.Item.findById(req.params.item_id);
        if (!item) {
            res.status(404).json({ error: 'Item not found' });
            return;
        }
        const matches = await (0, workflow_1.runMatchingAndNotificationAgents)(item);
        res.json({ item_id: item._id, matches });
    }
    catch (err) {
        next(err);
    }
});
router.get('/:item_id', auth_1.optionalAuth, async (req, res, next) => {
    try {
        const item = await Item_1.Item.findById(req.params.item_id);
        if (!item) {
            res.status(404).json({ error: 'Item not found' });
            return;
        }
        const matches = await Match_1.Match.find({
            $or: [{ lost_item_id: item._id }, { found_item_id: item._id }],
        }).sort({ final_score: -1 });
        const enriched = await Promise.all(matches.map(async (m) => {
            const [lostItem, foundItem] = await Promise.all([
                Item_1.Item.findById(m.lost_item_id),
                Item_1.Item.findById(m.found_item_id),
            ]);
            return {
                ...m.toObject(),
                lost_item: lostItem
                    ? (0, redaction_1.sanitizeItemForViewer)(lostItem, {
                        viewerId: req.user?.id,
                        viewerRole: req.user?.role,
                    })
                    : null,
                found_item: foundItem
                    ? (0, redaction_1.sanitizeItemForViewer)(foundItem, {
                        viewerId: req.user?.id,
                        viewerRole: req.user?.role,
                    })
                    : null,
            };
        }));
        res.json({
            source_item: (0, redaction_1.sanitizeItemForViewer)(item, {
                viewerId: req.user?.id,
                viewerRole: req.user?.role,
            }),
            matches: enriched,
        });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
