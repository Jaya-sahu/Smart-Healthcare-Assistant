import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import {
  submitScreeningQuestionnaire,
  getMyLatestScreening,
  getAppointmentScreeningHistory
} from '../controllers/bloodDonorEligibility.controller.js';

const router = Router();

/**
 * Guard to ensure Doctor and Admin tokens cannot submit patient questionnaires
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
          message: 'Access denied. Doctor and Admin accounts cannot submit patient donor questionnaires.'
        });
      }
    } catch (_) {
      // Caught downstream by requireAuth
    }
  }
  next();
};

const patientAuth = [preventDoctorAdminAccess, requireAuth, requireRole('patient')];

// Patient screening collection routes
router.post('/', patientAuth, submitScreeningQuestionnaire);
router.get('/my-latest', patientAuth, getMyLatestScreening);
router.get('/by-appointment/:appointmentId', patientAuth, getAppointmentScreeningHistory);

export default router;
