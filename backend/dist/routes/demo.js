"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Item_1 = require("../models/Item");
const User_1 = require("../models/User");
const Claim_1 = require("../models/Claim");
const Handover_1 = require("../models/Handover");
const workflow_1 = require("../agents/workflow");
const audit_1 = require("../utils/audit");
const router = (0, express_1.Router)();
/**
 * Demo Mode endpoint:
 * Simulates the full end-to-end journey from match -> claim -> hidden-detail verification
 * -> admin approval -> one-time handover code -> completed return!
 */
router.post('/simulate', async (_req, res, next) => {
    try {
        const student = await User_1.User.findOne({ email: 'student@campus.edu' });
        const admin = await User_1.User.findOne({ email: 'admin@campus.edu' });
        if (!student || !admin) {
            res.status(400).json({ error: 'Demo seed data not found. Run seed first.' });
            return;
        }
        const lostBag = await Item_1.Item.findOne({
            title: /black backpack/i,
            status: { $in: ['lost', 'returned'] },
        });
        const foundBag = await Item_1.Item.findOne({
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
        const matches = await (0, workflow_1.runMatchingAndNotificationAgents)(lostBag);
        const topMatch = matches[0];
        if (!topMatch) {
            res.status(500).json({ error: 'Matching pipeline did not produce a match.' });
            return;
        }
        // Remove previous demo claims for this match so demo is idempotent
        const oldClaims = await Claim_1.Claim.find({ match_id: topMatch._id });
        if (oldClaims.length > 0) {
            await Handover_1.Handover.deleteMany({ claim_id: { $in: oldClaims.map((c) => c._id) } });
            await Claim_1.Claim.deleteMany({ match_id: topMatch._id });
        }
        // 2. Verification Agent generates 3 hidden-detail questions
        const claim = await (0, workflow_1.runVerificationQuestionAgent)(topMatch, student._id.toString());
        // 3. Student answers hidden-detail questions & Verification Agent evaluates
        const demoAnswers = claim.questions.map((q, idx) => ({
            question_id: q.id,
            answer: idx === 0
                ? 'It has a bright red luggage tag on the top handle with initials A.M.'
                : idx === 1
                    ? 'Black North Face nylon backpack.'
                    : 'Lost near Main Science Library around yesterday afternoon; has a silver USB-C charger inside.',
        }));
        const evaluatedClaim = await (0, workflow_1.runVerificationEvaluationAgent)(claim, demoAnswers);
        // 4. Admin approves claim -> Handover Agent issues collection code
        evaluatedClaim.admin_decision = 'approved';
        evaluatedClaim.admin_notes = 'Demo Mode auto-approved based on high Verification Agent confidence.';
        evaluatedClaim.status = 'approved';
        await evaluatedClaim.save();
        await (0, audit_1.logAuditEvent)({
            actor_id: admin._id.toString(),
            actor_type: 'admin',
            action: 'claim_approved_demo',
            entity_type: 'claim',
            entity_id: evaluatedClaim._id.toString(),
            details: { ai_confidence: evaluatedClaim.ai_confidence },
        });
        const handover = await (0, workflow_1.runHandoverAgent)({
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
        await (0, audit_1.logAuditEvent)({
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
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
