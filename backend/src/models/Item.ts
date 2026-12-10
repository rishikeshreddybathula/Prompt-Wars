import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IItemAttributes {
  colour: string;
  brand: string;
  object_type: string;
  material: string;
  visible_marks: string;
}

export interface IItem extends Document {
  user_id: Types.ObjectId;
  status: 'lost' | 'found' | 'returned';
  category: string;
  title: string;
  description: string;
  distinguishing_details?: string;
  image_url: string;
  location_name: string;
  latitude: number;
  longitude: number;
  occurred_at: Date;
  attributes: IItemAttributes;
  image_embedding: number[];
  text_embedding: number[];
  embedding: number[];
  is_public: boolean;
  intake_notes?: string[];
  created_at: Date;
}

const ItemAttributesSchema = new Schema<IItemAttributes>(
  {
    colour: { type: String, default: 'unknown' },
    brand: { type: String, default: 'unknown' },
    object_type: { type: String, default: 'unknown' },
    material: { type: String, default: 'unknown' },
    visible_marks: { type: String, default: 'none' },
  },
  { _id: false }
);

const ItemSchema = new Schema<IItem>(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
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
  },
  { versionKey: false }
);

ItemSchema.index({ status: 1, category: 1, occurred_at: -1 });

export const Item = mongoose.model<IItem>('Item', ItemSchema);
