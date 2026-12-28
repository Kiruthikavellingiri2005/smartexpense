require('dotenv').config();
const connectDB = require('./config/db');
const createApp = require('./app');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  if (!process.env.JWT_SECRET) {
    console.error(
      'ERROR: JWT_SECRET is missing. Copy server/.env.example to server/.env and set JWT_SECRET.'
    );
    process.exit(1);
  }

  try {
    await connectDB(process.env.MONGO_URI);
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    console.error(
      'Tip: Make sure MongoDB is running locally OR update MONGO_URI in server/.env with your MongoDB Atlas connection string.'
    );
    process.exit(1);
  }

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
