"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeItemForViewer = sanitizeItemForViewer;
/**
 * Security rule:
 * - Never reveal the full found-item description or hidden distinguishing details before ownership approval.
 * - Redact private details in public listings.
 */
function sanitizeItemForViewer(item, options) {
    const isOwner = options.viewerId && item.user_id.toString() === options.viewerId;
    const isAdmin = options.viewerRole === 'admin';
    const canSeeFull = Boolean(isOwner || isAdmin || options.isApprovedOwner || item.status === 'lost');
    const baseDescription = canSeeFull
        ? item.description
        : redactFoundDescription(item.description, item.attributes?.visible_marks);
    return {
        _id: item._id.toString(),
        user_id: item.user_id.toString(),
        status: item.status,
        category: item.category,
        title: item.title,
        description: baseDescription,
        ...(canSeeFull && item.distinguishing_details
            ? { distinguishing_details: item.distinguishing_details }
            : {}),
        image_url: item.image_url,
        location_name: item.location_name,
        latitude: item.latitude,
        longitude: item.longitude,
        occurred_at: item.occurred_at,
        attributes: {
            colour: item.attributes?.colour || 'unknown',
            brand: canSeeFull ? item.attributes?.brand || 'unknown' : 'verified-on-claim',
            object_type: item.attributes?.object_type || 'unknown',
            material: item.attributes?.material || 'unknown',
            visible_marks: canSeeFull ? item.attributes?.visible_marks || 'none' : 'protected-for-verification',
        },
        is_public: item.is_public,
        is_redacted: !canSeeFull,
        created_at: item.created_at,
    };
}
function redactFoundDescription(description, visibleMarks) {
    // Mask phone numbers, emails, ID numbers, and specific hidden mark phrases
    let redacted = description
        .replace(/\b\d{4,}\b/g, '[REDACTED-ID]')
        .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED-EMAIL]');
    if (visibleMarks && visibleMarks !== 'none' && visibleMarks !== 'unknown') {
        const tokens = visibleMarks
            .split(/[\s,.;]+/)
            .filter((t) => t.length > 3);
        for (const token of tokens) {
            const regex = new RegExp(`\\b${escapeRegExp(token)}\\b`, 'gi');
            redacted = redacted.replace(regex, '[PROTECTED]');
        }
    }
    if (redacted.length > 110) {
        return `${redacted.slice(0, 107).trim()}... (full details protected until ownership verification)`;
    }
    return `${redacted} (identifying details protected until ownership verification)`;
}
function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
