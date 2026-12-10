"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const db_1 = require("./config/db");
const firebase_1 = require("./config/firebase");
const app_1 = require("./app");
const seed_1 = require("./scripts/seed");
const PORT = Number(process.env.PORT || 5000);
async function main() {
    // Initialize Firebase Admin SDK
    (0, firebase_1.initializeFirebase)();
    // Connect to MongoDB
    await (0, db_1.connectDatabase)();
    // Seed database with initial data (if needed)
    await (0, seed_1.seedDatabase)(false);
    // Create and start Express server
    const app = (0, app_1.createApp)();
    app.listen(PORT, () => {
        console.log(`[Server] ReUnite AI backend running on http://localhost:${PORT}`);
    });
}
main().catch((err) => {
    console.error('[Server] Fatal startup error:', err);
    process.exit(1);
});
