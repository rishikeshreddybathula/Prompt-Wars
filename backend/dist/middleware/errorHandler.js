"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
const zod_1 = require("zod");
const multer_1 = __importDefault(require("multer"));
function errorHandler(err, _req, res, _next) {
    if (err instanceof zod_1.ZodError) {
        res.status(400).json({
            error: 'Validation error',
            details: err.errors.map((e) => ({
                path: e.path.join('.'),
                message: e.message,
            })),
        });
        return;
    }
    if (err instanceof multer_1.default.MulterError) {
        res.status(400).json({
            error: `Upload error: ${err.message}`,
        });
        return;
    }
    if (err instanceof Error) {
        const status = err.status || 500;
        res.status(status).json({
            error: err.message || 'Internal server error',
        });
        return;
    }
    res.status(500).json({ error: 'Unknown server error' });
}
