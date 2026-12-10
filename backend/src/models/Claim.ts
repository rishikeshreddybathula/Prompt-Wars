import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IClaimQuestion {
  id: string;
  question: string;
  expected_hint: string;
}

export interface IClaimAnswer {
  question_id: string;
  answer: string;
  score: number;
  feedback: string;
}

export interface IClaim extends Document {
  match_id: Types.ObjectId;
  claimant_id: Types.ObjectId;
  questions: IClaimQuestion[];
  answers: IClaimAnswer[];
  ai_recommendation: 'pending' | 'approve' | 'review' | 'reject';
  ai_confidence: number;
  admin_decision: 'pending' | 'approved' | 'rejected';
  admin_notes: string;
  status: 'pending_answers' | 'under_review' | 'approved' | 'rejected';
  created_at: Date;
}

const ClaimQuestionSchema = new Schema<IClaimQuestion>(
  {
    id: { type: String, required: true },
    question: { type: String, required: true },
    expected_hint: { type: String, default: '' },
  },
  { _id: false }
);

const ClaimAnswerSchema = new Schema<IClaimAnswer>(
  {
    question_id: { type: String, required: true },
    answer: { type: String, required: true },
    score: { type: Number, default: 0 },
    feedback: { type: String, default: '' },
  },
  { _id: false }
);

const ClaimSchema = new Schema<IClaim>(
  {
    match_id: { type: Schema.Types.ObjectId, ref: 'Match', required: true, index: true },
    claimant_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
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
  },
  { versionKey: false }
);

export const Claim = mongoose.model<IClaim>('Claim', ClaimSchema);
