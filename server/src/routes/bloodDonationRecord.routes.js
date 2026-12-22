import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireBloodDonorAuth } from '../middleware/bloodDonorAuth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import {
  createDonationRecord,
  getAllDonationRecords,
  getDonationRecordById,
  getMyDonationHistory
} from '../controllers/bloodDonationRecord.controller.js';

const router = Router();

/**
 * Guard to ensure Doctor and Admin tokens cannot access Patient donation history.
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
          message: 'Access denied. Doctor and Admin accounts cannot access patient donation history.'
        });
      }
    } catch (_) {
      // Token parsing errors will be properly caught and rejected by requireAuth
    }
  }
  next();
};

// Staff authorization chain: Clinical Doctor or System Admin
const staffAuth = [requireBloodDonorAuth, requireRole('doctor', 'admin')];

// Patient authorization chain: Voluntary Blood Donor (Patient)
const patientAuth = [preventDoctorAdminAccess, requireAuth, requireRole('patient')];

// Step 3.6.1: Create donation record (Staff)
router.post('/', staffAuth, createDonationRecord);

// Phase D.12A: Patient's own completed donation records
router.get('/my-history', patientAuth, getMyDonationHistory);

// Step 3.6.2: List and Detail endpoints (Staff)
router.get('/', staffAuth, getAllDonationRecords);
router.get('/:id', staffAuth, getDonationRecordById);

export default router;
