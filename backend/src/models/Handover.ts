import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IHandover extends Document {
  claim_id: Types.ObjectId;
  pickup_location: string;
  pickup_time: Date;
  collection_code: string;
  status: 'scheduled' | 'completed';
  completed_at?: Date;
  verified_by?: Types.ObjectId;
  created_at: Date;
}

const HandoverSchema = new Schema<IHandover>(
  {
    claim_id: { type: Schema.Types.ObjectId, ref: 'Claim', required: true, unique: true },
    pickup_location: { type: String, required: true },
    pickup_time: { type: Date, required: true },
    collection_code: { type: String, required: true },
    status: { type: String, enum: ['scheduled', 'completed'], default: 'scheduled' },
    completed_at: { type: Date },
    verified_by: { type: Schema.Types.ObjectId, ref: 'User' },
    created_at: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

export const Handover = mongoose.model<IHandover>('Handover', HandoverSchema);
