import { Router } from 'express';
import { requireBloodDonorAuth } from '../middleware/bloodDonorAuth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import {
  getAllScreeningSubmissions,
  getScreeningDetails,
  submitEligibilityDecision,
  getDonorScreeningHistory
} from '../controllers/bloodDonorEligibility.controller.js';

const router = Router();

// Staff authorization chain: Clinical Doctor or System Admin (Read-Only reviews)
const staffAuth = [requireBloodDonorAuth, requireRole('doctor', 'admin')];

// Doctor-only authorization chain: Clinical Eligibility Decision sign-off
const doctorOnlyAuth = [requireBloodDonorAuth, requireRole('doctor')];

// ==========================================
// Clinical Eligibility Staff Management Routes
// Mounted at: /api/blood-donor/manage/screening
// ==========================================

// Staff list & details
router.get('/', staffAuth, getAllScreeningSubmissions);
router.get('/:id', staffAuth, getScreeningDetails);

// Doctor decision sign-off
router.patch('/:id/decision', doctorOnlyAuth, submitEligibilityDecision);

// Donor eligibility history
router.get('/donors/:donorId/history', staffAuth, getDonorScreeningHistory);

export default router;
