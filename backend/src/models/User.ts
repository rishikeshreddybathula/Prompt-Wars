import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  email: string;
  password_hash: string;
  full_name: string;
  phone?: string;
  role: 'student' | 'admin';
  created_at: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true },
    full_name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    role: { type: String, enum: ['student', 'admin'], default: 'student' },
    created_at: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

export const User = mongoose.model<IUser>('User', UserSchema);
