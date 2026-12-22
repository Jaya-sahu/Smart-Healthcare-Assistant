import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import {
  createAppointment,
  getMyAppointments,
  getAppointmentById,
  cancelAppointment
} from '../controllers/bloodDonorAppointment.controller.js';

const router = Router();

/**
 * Guard to ensure Doctor and Admin tokens cannot access or manage Patient appointments.
 * Preserves legacy Patient tokens (which contain { id } and no role field).
 */
const preventDoctorAdminAccess = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    try {
      const decoded = jwt.decode(token);
      if (decoded && (decoded.role === 'doctor' || decoded.role === 'admin')) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Access denied. Doctor and Admin accounts cannot manage Patient donor appointments.'
        });
      }
    } catch (_) {
      // Caught downstream by requireAuth
    }
  }
  next();
};

const patientAuth = [preventDoctorAdminAccess, requireAuth, requireRole('patient')];

// Appointment collection routes
router.post('/appointments', patientAuth, createAppointment);
router.get('/appointments', patientAuth, getMyAppointments);

// Individual appointment routes
router.get('/appointments/:id', patientAuth, getAppointmentById);
router.patch('/appointments/:id/cancel', patientAuth, cancelAppointment);

export default router;
