"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const auth_1 = __importDefault(require("./routes/auth"));
const items_1 = __importDefault(require("./routes/items"));
const matches_1 = __importDefault(require("./routes/matches"));
const claims_1 = __importDefault(require("./routes/claims"));
const handovers_1 = __importDefault(require("./routes/handovers"));
const admin_1 = __importDefault(require("./routes/admin"));
const notifications_1 = __importDefault(require("./routes/notifications"));
const demo_1 = __importDefault(require("./routes/demo"));
const upload_1 = require("./middleware/upload");
const rateLimit_1 = require("./middleware/rateLimit");
const errorHandler_1 = require("./middleware/errorHandler");
const db_1 = require("./config/db");
function createApp() {
    const app = (0, express_1.default)();
    app.use((0, helmet_1.default)({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
    }));
    app.use((0, cors_1.default)({
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        credentials: true,
    }));
    app.use(express_1.default.json({ limit: '2mb' }));
    app.use(express_1.default.urlencoded({ extended: true }));
    app.use('/api', rateLimit_1.apiRateLimiter);
    // Serve uploaded images statically
    app.use('/uploads', express_1.default.static(upload_1.UPLOAD_DIR));
    app.get('/api/health', (_req, res) => {
        res.json({
            status: 'ok',
            service: 'ReUnite AI Backend (Express + MongoDB)',
            db_mode: (0, db_1.getDbMode)(),
            gemini_configured: Boolean(process.env.GEMINI_API_KEY),
        });
    });
    app.use('/api/auth', auth_1.default);
    app.use('/api/items', items_1.default);
    app.use('/api/matches', matches_1.default);
    app.use('/api/claims', claims_1.default);
    app.use('/api/handovers', handovers_1.default);
    app.use('/api/admin', admin_1.default);
    app.use('/api/notifications', notifications_1.default);
    app.use('/api/demo', demo_1.default);
    app.use(errorHandler_1.errorHandler);
    return app;
}
