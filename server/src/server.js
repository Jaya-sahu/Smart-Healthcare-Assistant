import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

import app from './app.js';
import connectDB from './config/db.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect to MongoDB before accepting incoming HTTP requests
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`===============================================`);
      console.log(`🏥 Smart-Hospital Backend API Server`);
      console.log(`📡 Status: Running on port ${PORT}`);
      console.log(`🔗 Base URL: http://localhost:${PORT}`);
      console.log(`🩺 Health Check: http://localhost:${PORT}/api/health`);
      console.log(`===============================================`);
    });

    // Handle graceful shutdown
    process.on('SIGTERM', () => {
      console.log('SIGTERM signal received: closing HTTP server');
      server.close(() => {
        console.log('HTTP server closed');
      });
    });

    process.on('SIGINT', () => {
      console.log('SIGINT signal received: closing HTTP server');
      server.close(() => {
        console.log('HTTP server closed');
        process.exit(0);
      });
    });
  } catch (error) {
    console.error('===============================================');
    console.error('❌ Server startup aborted: Database connection failed.');
    console.error(`Error details: ${error.message}`);
    console.error('Please configure a valid MONGODB_URI in server/.env and verify MongoDB is reachable.');
    console.error('===============================================');
    process.exit(1);
  }
};

startServer();
