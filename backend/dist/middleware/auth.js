"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.signToken = signToken;
exports.optionalAuth = optionalAuth;
exports.requireAuth = requireAuth;
exports.requireAdmin = requireAdmin;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = require("../models/User");
function getJwtSecret() {
    return process.env.JWT_SECRET || 'reunite-ai-local-dev-jwt-secret-2026';
}
function signToken(user) {
    return jsonwebtoken_1.default.sign(user, getJwtSecret(), { expiresIn: '7d' });
}
async function optionalAuth(req, _res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        next();
        return;
    }
    const token = header.slice(7);
    try {
        const decoded = jsonwebtoken_1.default.verify(token, getJwtSecret());
        const dbUser = await User_1.User.findById(decoded.id).lean();
        if (dbUser) {
            req.user = {
                id: dbUser._id.toString(),
                email: dbUser.email,
                full_name: dbUser.full_name,
                phone: dbUser.phone || '',
                role: dbUser.role,
            };
        }
    }
    catch {
        // Ignore invalid optional token
    }
    next();
}
async function requireAuth(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Authentication required' });
        return;
    }
    const token = header.slice(7);
    try {
        const decoded = jsonwebtoken_1.default.verify(token, getJwtSecret());
        const dbUser = await User_1.User.findById(decoded.id).lean();
        if (!dbUser) {
            res.status(401).json({ error: 'User account not found' });
            return;
        }
        req.user = {
            id: dbUser._id.toString(),
            email: dbUser.email,
            full_name: dbUser.full_name,
            role: dbUser.role,
        };
        next();
    }
    catch {
        res.status(401).json({ error: 'Invalid or expired authentication token' });
    }
}
function requireAdmin(req, res, next) {
    if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
    }
    if (req.user.role !== 'admin') {
        res.status(403).json({ error: 'Admin role required for this endpoint' });
        return;
    }
    next();
}
