"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.Item = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const ItemAttributesSchema = new mongoose_1.Schema({
    colour: { type: String, default: 'unknown' },
    brand: { type: String, default: 'unknown' },
    object_type: { type: String, default: 'unknown' },
    material: { type: String, default: 'unknown' },
    visible_marks: { type: String, default: 'none' },
}, { _id: false });
const ItemSchema = new mongoose_1.Schema({
    user_id: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ['lost', 'found', 'returned'], required: true, index: true },
    category: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    distinguishing_details: { type: String, default: '' },
    image_url: { type: String, default: '' },
    location_name: { type: String, required: true, trim: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    occurred_at: { type: Date, required: true, index: true },
    attributes: { type: ItemAttributesSchema, default: () => ({}) },
    image_embedding: { type: [Number], default: [] },
    text_embedding: { type: [Number], default: [] },
    embedding: { type: [Number], default: [] },
    is_public: { type: Boolean, default: true },
    intake_notes: { type: [String], default: [] },
    created_at: { type: Date, default: Date.now },
}, { versionKey: false });
ItemSchema.index({ status: 1, category: 1, occurred_at: -1 });
exports.Item = mongoose_1.default.model('Item', ItemSchema);
