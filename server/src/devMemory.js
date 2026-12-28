/**
 * Convenience launcher for local testing/demos without an external MongoDB server.
 * IMPORTANT: Uses mongodb-memory-server (a real MongoDB engine in RAM).
 * Data is cleared when this process stops. For persistent data, set MONGO_URI in server/.env
 * and run `npm run dev` instead.
 */
const { MongoMemoryServer } = require('mongodb-memory-server');
const connectDB = require('./config/db');
const createApp = require('./app');

const PORT = Number(process.env.PORT) || 5000;

async function startDemoServer() {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'local-demo-secret-change-in-env-file-123456';
  process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

  console.warn('===============================================================');
  console.warn('[TEMP IN-MEMORY MONGODB] Starting temporary MongoDB for testing.');
  console.warn('Data is NOT saved after you stop this server.');
  console.warn('For persistent data, configure server/.env and run: npm run dev');
  console.warn('===============================================================');

  const mongod = await MongoMemoryServer.create();
  await connectDB(mongod.getUri());

  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`API server running on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    server.close();
    await mongod.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startDemoServer().catch((err) => {
  console.error('Failed to start demo server:', err);
  process.exit(1);
});
