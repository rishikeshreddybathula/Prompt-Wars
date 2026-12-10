// MongoDB Index Initialization Script for ReUnite AI
// Run with: mongosh reunite_ai database/init-indexes.js

db.users.createIndex({ email: 1 }, { unique: true });
db.items.createIndex({ status: 1, category: 1, occurred_at: -1 });
db.items.createIndex({ user_id: 1 });
db.matches.createIndex({ lost_item_id: 1, found_item_id: 1 }, { unique: true });
db.matches.createIndex({ final_score: -1 });
db.claims.createIndex({ match_id: 1 });
db.claims.createIndex({ claimant_id: 1 });
db.handovers.createIndex({ claim_id: 1 }, { unique: true });
db.audit_events.createIndex({ entity_id: 1, created_at: -1 });
print('ReUnite AI MongoDB indexes created.');
