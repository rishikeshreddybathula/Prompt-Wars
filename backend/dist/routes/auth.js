"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const zod_1 = require("zod");
const User_1 = require("../models/User");
const auth_1 = require("../middleware/auth");
const audit_1 = require("../utils/audit");
const router = (0, express_1.Router)();
const registerSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
    full_name: zod_1.z.string().min(2).max(100),
    phone: zod_1.z.string().min(7, 'Please enter a valid phone number').max(20),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(1),
});
router.post('/register', async (req, res, next) => {
    try {
        const data = registerSchema.parse(req.body);
        const existing = await User_1.User.findOne({ email: data.email.toLowerCase() });
        if (existing) {
            res.status(409).json({ error: 'An account with this email already exists' });
            return;
        }
        const password_hash = await bcryptjs_1.default.hash(data.password, 10);
        const user = await User_1.User.create({
            email: data.email.toLowerCase(),
            password_hash,
            full_name: data.full_name,
            phone: data.phone.trim(),
            role: 'student',
        });
        const authUser = {
            id: user._id.toString(),
            email: user.email,
            full_name: user.full_name,
            phone: user.phone || '',
            role: user.role,
        };
        await (0, audit_1.logAuditEvent)({
            actor_id: authUser.id,
            actor_type: 'user',
            action: 'user_registered',
            entity_type: 'user',
            entity_id: authUser.id,
            details: { email: authUser.email },
        });
        res.status(201).json({
            token: (0, auth_1.signToken)(authUser),
            user: authUser,
        });
    }
    catch (err) {
        next(err);
    }
});
router.post('/login', async (req, res, next) => {
    try {
        const data = loginSchema.parse(req.body);
        const user = await User_1.User.findOne({ email: data.email.toLowerCase() });
        if (!user) {
            res.status(401).json({ error: 'Invalid email or password' });
            return;
        }
        const valid = await bcryptjs_1.default.compare(data.password, user.password_hash);
        if (!valid) {
            res.status(401).json({ error: 'Invalid email or password' });
            return;
        }
        const authUser = {
            id: user._id.toString(),
            email: user.email,
            full_name: user.full_name,
            phone: user.phone || '',
            role: user.role,
        };
        res.json({
            token: (0, auth_1.signToken)(authUser),
            user: authUser,
        });
    }
    catch (err) {
        next(err);
    }
});
router.get('/me', auth_1.requireAuth, (req, res) => {
    res.json({ user: req.user });
});
exports.default = router;
