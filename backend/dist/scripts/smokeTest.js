"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const db_1 = require("../config/db");
const app_1 = require("../app");
const seed_1 = require("./seed");
const http_1 = __importDefault(require("http"));
async function run() {
    await (0, db_1.connectDatabase)();
    await (0, seed_1.seedDatabase)(true);
    const app = (0, app_1.createApp)();
    const server = http_1.default.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const address = server.address();
    const baseUrl = `http://localhost:${address.port}`;
    try {
        const healthRes = await fetch(`${baseUrl}/api/health`);
        const health = await healthRes.json();
        console.log('Health:', health);
        const itemsRes = await fetch(`${baseUrl}/api/items`);
        const itemsData = (await itemsRes.json());
        console.log('Seeded items count:', itemsData.items.length);
        const demoRes = await fetch(`${baseUrl}/api/demo/simulate`, { method: 'POST' });
        const demoData = (await demoRes.json());
        console.log('Demo simulate:', {
            message: demoData.message,
            match_score: demoData.match?.final_score,
            claim_rec: demoData.claim?.ai_recommendation,
            claim_conf: demoData.claim?.ai_confidence,
            handover_code: demoData.handover?.collection_code,
            handover_status: demoData.handover?.status,
        });
    }
    finally {
        server.close();
        await (0, db_1.disconnectDatabase)();
    }
}
run()
    .then(() => {
    console.log('Smoke test PASSED!');
    process.exit(0);
})
    .catch((err) => {
    console.error('Smoke test FAILED:', err);
    process.exit(1);
});
