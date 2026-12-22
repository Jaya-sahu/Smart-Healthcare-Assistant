import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import appointmentRoutes from './routes/appointment.routes.js';
import recordRoutes from './routes/record.routes.js';
import aiRoutes from './routes/ai.routes.js';
import vitalRoutes from './routes/vital.routes.js';
import doctorRoutes from './routes/doctor.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import medicationRoutes from './routes/medication.routes.js';
import bloodAuthRoutes from './routes/bloodAuth.routes.js';
import bloodDonorProfileRoutes from './routes/bloodDonorProfile.routes.js';
import bloodDonorAppointmentRoutes from './routes/bloodDonorAppointment.routes.js';
import bloodDonorManagementRoutes from './routes/bloodDonorManagement.routes.js';
import bloodDonationRecordRoutes from './routes/bloodDonationRecord.routes.js';
import bloodDonorEligibilityRoutes from './routes/bloodDonorEligibility.routes.js';
import bloodDonorEligibilityManageRoutes from './routes/bloodDonorEligibilityManage.routes.js';

const app = express();

// Configure allowed development and production origins
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://localhost:4173',
  'http://127.0.0.1:4173'
];

if (process.env.CLIENT_URL) {
  process.env.CLIENT_URL.split(',').forEach((url) => {
    const trimmed = url.trim();
    if (trimmed && !allowedOrigins.includes(trimmed)) {
      allowedOrigins.push(trimmed);
    }
  });
}

// Regex to safely allow local development Vite ports (5170-5179) and preview ports (4170-4179)
const isAllowedOrigin = (origin) => {
  if (allowedOrigins.includes(origin)) return true;
  return /^http:\/\/(localhost|127\.0\.0\.1):(517\d|417\d|3000)$/.test(origin);
};

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (such as mobile apps, curl, or Postman)
      if (!origin || isAllowedOrigin(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked access from origin: ${origin}`));
    },
    credentials: true
  })
);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root welcome route
app.get('/', (req, res) => {
  res.status(200).json({
    name: 'Smart-Hospital Backend API',
    status: 'online',
    phase: 'Phase 7B-1 - Secure AI Backend Foundation',
    endpoints: {
      health: '/api/health',
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        me: 'GET /api/auth/me',
        profile: 'PUT /api/auth/profile',
        changePassword: 'PUT /api/auth/change-password'
      },
      appointments: {
        create: 'POST /api/appointments',
        list: 'GET /api/appointments',
        getById: 'GET /api/appointments/:id',
        update: 'PUT /api/appointments/:id',
        delete: 'DELETE /api/appointments/:id'
      },
      records: {
        create: 'POST /api/records',
        list: 'GET /api/records',
        getById: 'GET /api/records/:id',
        update: 'PUT /api/records/:id',
        delete: 'DELETE /api/records/:id'
      },
      ai: {
        chat: 'POST /api/ai/chat'
      }
    }
  });
});

// Mount API routes
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/vitals', vitalRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/medications', medicationRoutes);
app.use('/api/blood-donor/auth', bloodAuthRoutes);
app.use('/api/blood-donor', bloodDonorProfileRoutes);
app.use('/api/blood-donor', bloodDonorAppointmentRoutes);
app.use('/api/blood-donor/screening', bloodDonorEligibilityRoutes);
app.use('/api/blood-donor/manage/screening', bloodDonorEligibilityManageRoutes);
app.use('/api/blood-donor/manage', bloodDonorManagementRoutes);
app.use('/api/blood-donor/records', bloodDonationRecordRoutes);

// Catch-all 404 handler for undefined API routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Centralized error handling middleware
app.use((err, req, res, _next) => {
  // Handle CORS policy rejection with 403 Forbidden
  if (err.message && err.message.startsWith('CORS policy blocked')) {
    return res.status(403).json({
      error: 'Forbidden',
      message: err.message
    });
  }

  // Handle Mongoose duplicate key error (code 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      error: 'Conflict',
      message: `An account with this ${field} already exists.`
    });
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      error: 'Validation Error',
      message: messages.join(', ')
    });
  }

  console.error('[Server Error]', err.message);
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: err.message || 'An unexpected error occurred on the server.'
  });
});

export default app;
