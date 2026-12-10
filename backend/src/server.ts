import 'dotenv/config';
import { connectDatabase } from './config/db';
import { initializeFirebase } from './config/firebase';
import { createApp } from './app';
import { seedDatabase } from './scripts/seed';

const PORT = Number(process.env.PORT || 5000);

async function main() {
  // Initialize Firebase Admin SDK
  initializeFirebase();
  
  // Connect to MongoDB
  await connectDatabase();
  
  // Seed database with initial data (if needed)
  await seedDatabase(false);

  // Create and start Express server
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`[Server] ReUnite AI backend running on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
