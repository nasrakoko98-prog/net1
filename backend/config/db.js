const path = require('path');
const mongoose = require('mongoose');

let memoryServer = null;

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/nms_db';
  const allowFallback = process.env.USE_MEMORY_DB_FALLBACK !== 'false';

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host} (${conn.connection.name})`);
    return { mode: 'mongodb', uri: mongoUri };
  } catch (err) {
    if (!allowFallback) {
      console.error(`MongoDB connection error: ${err.message}`);
      process.exit(1);
    }

    console.warn(`Local MongoDB unavailable (${err.message}). Starting embedded MongoMemoryServer...`);
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create({
        instance: { dbName: 'nms_db' },
        binary: {
          downloadDir: path.join(__dirname, '../.cache/mongodb-binaries'),
        },
      });
      const memUri = memoryServer.getUri();
      const conn = await mongoose.connect(memUri);
      console.log(`MongoMemoryServer Connected: ${conn.connection.host} (${conn.connection.name})`);
      return { mode: 'memory', uri: memUri };
    } catch (memErr) {
      console.error(`Failed to start MongoMemoryServer: ${memErr.message}`);
      process.exit(1);
    }
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

module.exports = { connectDB, disconnectDB };
