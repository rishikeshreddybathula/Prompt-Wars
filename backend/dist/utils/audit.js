"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logAuditEvent = logAuditEvent;
const AuditEvent_1 = require("../models/AuditEvent");
async function logAuditEvent(params) {
    try {
        await AuditEvent_1.AuditEvent.create({
            actor_id: params.actor_id,
            actor_type: params.actor_type,
            action: params.action,
            entity_type: params.entity_type,
            entity_id: params.entity_id,
            details: params.details ?? {},
        });
    }
    catch (err) {
        console.error('[Audit] Failed to log audit event:', err);
    }
}
