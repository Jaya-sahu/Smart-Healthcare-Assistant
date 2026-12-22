import { Router } from 'express';
import { requireBloodDonorAuth } from '../middleware/bloodDonorAuth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import {
  getAllAppointments,
  getAppointmentDetails,
  markUnderReview,
  approveAppointment,
  rejectAppointment,
  recommendDonationCenter,
  confirmAppointment,
  getAllDonors,
  getAllDoctors,
  verifyDoctorCredentials,
  rejectDoctorCredentials,
  resetDoctorToPending,
  getAdminOverviewStats
} from '../controllers/bloodDonorManagement.controller.js';
import {
  createDonationCenter,
  getAllDonationCenters,
  getDonationCenterById,
  updateDonationCenter,
  verifyDonationCenter,
  rejectDonationCenter
} from '../controllers/bloodDonationCenter.controller.js';
import {
  createDonationRecord,
  getAllDonationRecords,
  getDonationRecordById
} from '../controllers/bloodDonationRecord.controller.js';

const router = Router();

// Staff authorization chain: Clinical Doctor or System Admin (for Appointment Triage)
const staffAuth = [requireBloodDonorAuth, requireRole('doctor', 'admin')];

// Admin-only authorization chain (for Regional Donation Center Governance)
const adminAuth = [requireBloodDonorAuth, requireRole('admin')];

// ==========================================
// Blood Donor Appointment Management Routes
// ==========================================
router.get('/appointments', staffAuth, getAllAppointments);
router.get('/appointments/:id', staffAuth, getAppointmentDetails);
router.patch('/appointments/:id/review', staffAuth, markUnderReview);
router.patch('/appointments/:id/approve', staffAuth, approveAppointment);
router.patch('/appointments/:id/reject', staffAuth, rejectAppointment);
router.patch('/appointments/:id/recommend-center', staffAuth, recommendDonationCenter);
router.patch('/appointments/:id/confirm', staffAuth, confirmAppointment);

// ==========================================
// Admin Overview Aggregate Statistics (Phase D.14B)
// ==========================================
router.get('/overview-stats', adminAuth, getAdminOverviewStats);

// ==========================================
// Admin Donor Registry Route (Phase D.13B)
// ==========================================
router.get('/donors', adminAuth, getAllDonors);

// ==========================================
// Admin Doctor Registry Routes (Phase D.13C-1)
// ==========================================
router.get('/doctors', adminAuth, getAllDoctors);
router.patch('/doctors/:id/verify', adminAuth, verifyDoctorCredentials);
router.patch('/doctors/:id/reject', adminAuth, rejectDoctorCredentials);
router.patch('/doctors/:id/pending', adminAuth, resetDoctorToPending);

// ==========================================
// Regional Blood Donation Center Routes
// ==========================================
router.post('/centers', adminAuth, createDonationCenter);
router.get('/centers', staffAuth, getAllDonationCenters);
router.get('/centers/:id', adminAuth, getDonationCenterById);
router.put('/centers/:id', adminAuth, updateDonationCenter);
router.patch('/centers/:id/verify', adminAuth, verifyDonationCenter);
router.patch('/centers/:id/reject', adminAuth, rejectDonationCenter);

// ==========================================
// Blood Donation Record Staff Routes (Step 3.6.1 & 3.6.2)
// ==========================================
router.post('/records', staffAuth, createDonationRecord);
router.get('/records', staffAuth, getAllDonationRecords);
router.get('/records/:id', staffAuth, getDonationRecordById);

export default router;
