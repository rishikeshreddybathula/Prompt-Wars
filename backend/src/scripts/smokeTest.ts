import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { createApp } from '../app';
import { seedDatabase } from './seed';
import http from 'http';

async function run() {
  await connectDatabase();
  await seedDatabase(true);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address() as { port: number };
  const baseUrl = `http://localhost:${address.port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    const health = await healthRes.json();
    console.log('Health:', health);

    const itemsRes = await fetch(`${baseUrl}/api/items`);
    const itemsData = (await itemsRes.json()) as { items: Array<{ _id: string; title: string; status: string }> };
    console.log('Seeded items count:', itemsData.items.length);

    const demoRes = await fetch(`${baseUrl}/api/demo/simulate`, { method: 'POST' });
    const demoData = (await demoRes.json()) as {
      message: string;
      match: { final_score: number };
      claim: { ai_recommendation: string; ai_confidence: number };
      handover: { collection_code: string; status: string };
    };
    console.log('Demo simulate:', {
      message: demoData.message,
      match_score: demoData.match?.final_score,
      claim_rec: demoData.claim?.ai_recommendation,
      claim_conf: demoData.claim?.ai_confidence,
      handover_code: demoData.handover?.collection_code,
      handover_status: demoData.handover?.status,
    });
  } finally {
    server.close();
    await disconnectDatabase();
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
