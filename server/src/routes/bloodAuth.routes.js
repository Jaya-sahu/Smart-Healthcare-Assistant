import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  doctorLogin,
  adminLogin,
  getBloodAuthSession
} from '../controllers/bloodAuth.controller.js';
import { requireBloodDonorAuth } from '../middleware/bloodDonorAuth.middleware.js';

const router = Router();

// Rate limiter for doctor/admin login attempts: 50 requests per 15 minutes per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too Many Requests',
    message: 'Too many authentication attempts from this IP address. Please try again after 15 minutes.'
  }
});

// Public authentication endpoints
router.post('/doctor/login', authLimiter, doctorLogin);
router.post('/admin/login', authLimiter, adminLogin);

// Protected session verification endpoint
router.get('/me', requireBloodDonorAuth, getBloodAuthSession);

export default router;
