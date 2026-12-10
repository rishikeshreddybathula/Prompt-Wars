"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const Item_1 = require("../models/Item");
const Claim_1 = require("../models/Claim");
const Match_1 = require("../models/Match");
const auth_1 = require("../middleware/auth");
const upload_1 = require("../middleware/upload");
const redaction_1 = require("../utils/redaction");
const workflow_1 = require("../agents/workflow");
const router = (0, express_1.Router)();
const reportItemSchema = zod_1.z.object({
    title: zod_1.z.string().min(3).max(140),
    description: zod_1.z.string().min(5).max(2000),
    category: zod_1.z.string().min(2).max(60),
    location_name: zod_1.z.string().min(2).max(140),
    latitude: zod_1.z.coerce.number().min(-90).max(90).default(37.4275),
    longitude: zod_1.z.coerce.number().min(-180).max(180).default(-122.1697),
    occurred_at: zod_1.z.coerce.date(),
    distinguishing_details: zod_1.z.string().max(1000).optional(),
    image_url: zod_1.z.string().optional(),
});
async function handleCreateReport(req, status) {
    const parsed = reportItemSchema.parse(req.body);
    const uploadedPath = req.file ? `/uploads/${req.file.filename}` : parsed.image_url || '';
    const { item, intakeNotes, potentialDuplicateId } = await (0, workflow_1.runIntakeAgent)({
        userId: req.user.id,
        status,
        category: parsed.category.toLowerCase(),
        title: parsed.title,
        description: parsed.description,
        distinguishing_details: parsed.distinguishing_details,
        image_url: uploadedPath,
        location_name: parsed.location_name,
        latitude: parsed.latitude,
        longitude: parsed.longitude,
        occurred_at: parsed.occurred_at,
    });
    const matches = await (0, workflow_1.runMatchingAndNotificationAgents)(item);
    return {
        item: (0, redaction_1.sanitizeItemForViewer)(item, {
            viewerId: req.user.id,
            viewerRole: req.user.role,
        }),
        intake_notes: intakeNotes,
        potential_duplicate_id: potentialDuplicateId,
        matches_count: matches.length,
        top_matches: matches,
    };
}
router.post('/lost', auth_1.requireAuth, upload_1.uploadImage.single('image'), async (req, res, next) => {
    try {
        const result = await handleCreateReport(req, 'lost');
        res.status(201).json(result);
    }
    catch (err) {
        next(err);
    }
});
router.post('/found', auth_1.requireAuth, upload_1.uploadImage.single('image'), async (req, res, next) => {
    try {
        const result = await handleCreateReport(req, 'found');
        res.status(201).json(result);
    }
    catch (err) {
        next(err);
    }
});
router.get('/', auth_1.optionalAuth, async (req, res, next) => {
    try {
        const { status, category, q } = req.query;
        const filter = { is_public: true };
        if (status && typeof status === 'string' && ['lost', 'found', 'returned'].includes(status)) {
            filter.status = status;
        }
        if (category && typeof category === 'string' && category !== 'all') {
            filter.category = category.toLowerCase();
        }
        if (q && typeof q === 'string' && q.trim()) {
            const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            filter.$or = [{ title: regex }, { location_name: regex }, { category: regex }];
        }
        const items = await Item_1.Item.find(filter).sort({ created_at: -1 }).limit(100);
        const sanitized = items.map((item) => (0, redaction_1.sanitizeItemForViewer)(item, {
            viewerId: req.user?.id,
            viewerRole: req.user?.role,
        }));
        res.json({ items: sanitized });
    }
    catch (err) {
        next(err);
    }
});
router.get('/:id', auth_1.optionalAuth, async (req, res, next) => {
    try {
        const item = await Item_1.Item.findById(req.params.id);
        if (!item) {
            res.status(404).json({ error: 'Item not found' });
            return;
        }
        let isApprovedOwner = false;
        if (req.user && item.status === 'found') {
            const relatedMatches = await Match_1.Match.find({ found_item_id: item._id }, { _id: 1 });
            const matchIds = relatedMatches.map((m) => m._id);
            if (matchIds.length > 0) {
                const approvedClaim = await Claim_1.Claim.findOne({
                    match_id: { $in: matchIds },
                    claimant_id: req.user.id,
                    status: 'approved',
                });
                isApprovedOwner = Boolean(approvedClaim);
            }
        }
        res.json({
            item: (0, redaction_1.sanitizeItemForViewer)(item, {
                viewerId: req.user?.id,
                viewerRole: req.user?.role,
                isApprovedOwner,
            }),
        });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
