"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Notification_1 = require("../models/Notification");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/', auth_1.requireAuth, async (req, res, next) => {
    try {
        const notifications = await Notification_1.Notification.find({ user_id: req.user.id })
            .sort({ created_at: -1 })
            .limit(30);
        res.json({ notifications });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/read', auth_1.requireAuth, async (req, res, next) => {
    try {
        const notification = await Notification_1.Notification.findOneAndUpdate({ _id: req.params.id, user_id: req.user.id }, { read: true }, { new: true });
        res.json({ notification });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
