import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer: MongoMemoryServer | null = null;
let dbMode: 'mongodb' | 'memory' = 'mongodb';

export function getDbMode(): 'mongodb' | 'memory' {
  return dbMode;
}

export async function connectDatabase(): Promise<void> {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/reunite_ai';
  const useInMemory = process.env.USE_IN_MEMORY_DB || 'auto';

  if (useInMemory === 'true') {
    await startMemoryDb();
    return;
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
    dbMode = 'mongodb';
    console.log(`[DB] Connected to MongoDB at ${uri}`);
  } catch (err) {
    if (useInMemory === 'false') {
      throw err;
    }
    console.warn('[DB] Local MongoDB unavailable, starting mongodb-memory-server fallback...');
    await startMemoryDb();
  }
}

async function startMemoryDb(): Promise<void> {
  memoryServer = await MongoMemoryServer.create();
  const memUri = memoryServer.getUri('reunite_ai');
  await mongoose.connect(memUri);
  dbMode = 'memory';
  console.log(`[DB] Connected to in-memory MongoDB at ${memUri}`);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
