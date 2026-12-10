"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UPLOAD_DIR = exports.uploadImage = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const multer_1 = __importDefault(require("multer"));
const UPLOAD_DIR = path_1.default.resolve(process.cwd(), 'uploads');
exports.UPLOAD_DIR = UPLOAD_DIR;
if (!fs_1.default.existsSync(UPLOAD_DIR)) {
    fs_1.default.mkdirSync(UPLOAD_DIR, { recursive: true });
}
const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/svg+xml',
]);
const maxMb = Number(process.env.MAX_UPLOAD_SIZE_MB || '5');
const storage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, UPLOAD_DIR);
    },
    filename: (_req, file, cb) => {
        const safeExt = path_1.default.extname(file.originalname).toLowerCase() || '.jpg';
        const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        cb(null, `item-${unique}${safeExt}`);
    },
});
exports.uploadImage = (0, multer_1.default)({
    storage,
    limits: {
        fileSize: maxMb * 1024 * 1024,
    },
    fileFilter: (_req, file, cb) => {
        if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
            cb(new Error('Invalid image type. Allowed: JPEG, PNG, WEBP, GIF, SVG.'));
            return;
        }
        cb(null, true);
    },
});
