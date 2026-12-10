import mongoose, { Schema, Document } from 'mongoose';

export interface IAuditEvent extends Document {
  actor_id: string;
  actor_type: 'user' | 'agent' | 'admin';
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: Date;
}

const AuditEventSchema = new Schema<IAuditEvent>(
  {
    actor_id: { type: String, required: true },
    actor_type: { type: String, enum: ['user', 'agent', 'admin'], default: 'user' },
    action: { type: String, required: true, index: true },
    entity_type: { type: String, required: true },
    entity_id: { type: String, required: true, index: true },
    details: { type: Schema.Types.Mixed, default: {} },
    created_at: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false }
);

export const AuditEvent = mongoose.model<IAuditEvent>('AuditEvent', AuditEventSchema);
