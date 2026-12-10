import mongoose, { Schema, Document, Types } from 'mongoose';

export interface INotification extends Document {
  user_id: Types.ObjectId;
  title: string;
  message: string;
  type: 'match_found' | 'claim_update' | 'handover_ready';
  match_id?: Types.ObjectId;
  claim_id?: Types.ObjectId;
  read: boolean;
  created_at: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['match_found', 'claim_update', 'handover_ready'],
      default: 'match_found',
    },
    match_id: { type: Schema.Types.ObjectId, ref: 'Match' },
    claim_id: { type: Schema.Types.ObjectId, ref: 'Claim' },
    read: { type: Boolean, default: false },
    created_at: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
