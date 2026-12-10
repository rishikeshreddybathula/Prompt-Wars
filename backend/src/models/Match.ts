import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IMatch extends Document {
  lost_item_id: Types.ObjectId;
  found_item_id: Types.ObjectId;
  image_score: number;
  text_score: number;
  location_score: number;
  time_score: number;
  attribute_score: number;
  metadata_score: number;
  final_score: number;
  explanation: string;
  status: 'pending' | 'notified' | 'claimed' | 'dismissed';
  created_at: Date;
}

const MatchSchema = new Schema<IMatch>(
  {
    lost_item_id: { type: Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    found_item_id: { type: Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    image_score: { type: Number, required: true },
    text_score: { type: Number, required: true },
    location_score: { type: Number, required: true },
    time_score: { type: Number, required: true },
    attribute_score: { type: Number, required: true },
    metadata_score: { type: Number, required: true },
    final_score: { type: Number, required: true, index: true },
    explanation: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'notified', 'claimed', 'dismissed'],
      default: 'pending',
    },
    created_at: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

MatchSchema.index({ lost_item_id: 1, found_item_id: 1 }, { unique: true });

export const Match = mongoose.model<IMatch>('Match', MatchSchema);
