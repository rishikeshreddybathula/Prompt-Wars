"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDbMode = getDbMode;
exports.connectDatabase = connectDatabase;
exports.disconnectDatabase = disconnectDatabase;
const mongoose_1 = __importDefault(require("mongoose"));
const mongodb_memory_server_1 = require("mongodb-memory-server");
let memoryServer = null;
let dbMode = 'mongodb';
function getDbMode() {
    return dbMode;
}
async function connectDatabase() {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/reunite_ai';
    const useInMemory = process.env.USE_IN_MEMORY_DB || 'auto';
    if (useInMemory === 'true') {
        await startMemoryDb();
        return;
    }
    try {
        await mongoose_1.default.connect(uri, { serverSelectionTimeoutMS: 2500 });
        dbMode = 'mongodb';
        console.log(`[DB] Connected to MongoDB at ${uri}`);
    }
    catch (err) {
        if (useInMemory === 'false') {
            throw err;
        }
        console.warn('[DB] Local MongoDB unavailable, starting mongodb-memory-server fallback...');
        await startMemoryDb();
    }
}
async function startMemoryDb() {
    memoryServer = await mongodb_memory_server_1.MongoMemoryServer.create();
    const memUri = memoryServer.getUri('reunite_ai');
    await mongoose_1.default.connect(memUri);
    dbMode = 'memory';
    console.log(`[DB] Connected to in-memory MongoDB at ${memUri}`);
}
async function disconnectDatabase() {
    await mongoose_1.default.disconnect();
    if (memoryServer) {
        await memoryServer.stop();
        memoryServer = null;
    }
}
