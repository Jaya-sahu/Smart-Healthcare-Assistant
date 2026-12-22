import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();

// Mongoose connection state dictionary
const DB_STATE_MAP = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

/**
 * @route   GET /api/health
 * @desc    Health check endpoint to verify backend server and database availability
 * @access  Public
 */
router.get('/health', (req, res) => {
  const dbStateCode = mongoose.connection.readyState;
  const isDbConnected = dbStateCode === 1;

  res.status(200).json({
    status: 'OK',
    message: 'Smart-Hospital Backend API is running successfully.',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'development',
    services: {
      api: {
        status: 'online',
        uptimeSeconds: Math.floor(process.uptime())
      },
      database: {
        status: DB_STATE_MAP[dbStateCode] || 'unknown',
        connected: isDbConnected,
        databaseName: isDbConnected ? mongoose.connection.name : null
      }
    }
  });
});

export default router;
