import { AuditEvent } from '../models/AuditEvent';

export async function logAuditEvent(params: {
  actor_id: string;
  actor_type: 'user' | 'agent' | 'admin';
  action: string;
  entity_type: string;
  entity_id: string;
  details?: Record<string, unknown>;
}): Promise<void> {
  try {
    await AuditEvent.create({
      actor_id: params.actor_id,
      actor_type: params.actor_type,
      action: params.action,
      entity_type: params.entity_type,
      entity_id: params.entity_id,
      details: params.details ?? {},
    });
  } catch (err) {
    console.error('[Audit] Failed to log audit event:', err);
  }
}
