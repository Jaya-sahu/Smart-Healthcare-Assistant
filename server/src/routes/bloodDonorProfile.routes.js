import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import {
  createDonorProfile,
  getMyDonorProfile,
  updateMyDonorProfile
} from '../controllers/bloodDonorProfile.controller.js';
import { searchDonors } from '../controllers/bloodDonorSearch.controller.js';

const router = Router();

/**
 * Guard to ensure Doctor and Admin tokens cannot access or manage Patient donor profiles.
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
          message: 'Access denied. Doctor and Admin accounts cannot manage Patient donor profiles.'
        });
      }
    } catch (_) {
      // Token parsing errors will be properly caught and rejected by requireAuth
    }
  }
  next();
};

// Patient-only authorization chain
const patientAuth = [preventDoctorAdminAccess, requireAuth, requireRole('patient')];

// Blood Donor Profile endpoints
router.post('/profile', patientAuth, createDonorProfile);
router.get('/profile/me', patientAuth, getMyDonorProfile);
router.put('/profile/me', patientAuth, updateMyDonorProfile);

// Blood Donor Search endpoint
router.get('/search', patientAuth, searchDonors);

export default router;
