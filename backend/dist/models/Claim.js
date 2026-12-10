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
exports.Claim = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const ClaimQuestionSchema = new mongoose_1.Schema({
    id: { type: String, required: true },
    question: { type: String, required: true },
    expected_hint: { type: String, default: '' },
}, { _id: false });
const ClaimAnswerSchema = new mongoose_1.Schema({
    question_id: { type: String, required: true },
    answer: { type: String, required: true },
    score: { type: Number, default: 0 },
    feedback: { type: String, default: '' },
}, { _id: false });
const ClaimSchema = new mongoose_1.Schema({
    match_id: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Match', required: true, index: true },
    claimant_id: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    questions: { type: [ClaimQuestionSchema], default: [] },
    answers: { type: [ClaimAnswerSchema], default: [] },
    ai_recommendation: {
        type: String,
        enum: ['pending', 'approve', 'review', 'reject'],
        default: 'pending',
    },
    ai_confidence: { type: Number, default: 0 },
    admin_decision: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
    },
    admin_notes: { type: String, default: '' },
    status: {
        type: String,
        enum: ['pending_answers', 'under_review', 'approved', 'rejected'],
        default: 'pending_answers',
    },
    created_at: { type: Date, default: Date.now },
}, { versionKey: false });
exports.Claim = mongoose_1.default.model('Claim', ClaimSchema);
