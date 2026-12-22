import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  getMedications,
  getMedicationById,
  createMedication,
  updateMedication,
  updateMedicationStatus,
  deleteMedication
} from '../controllers/medication.controller.js';

const router = express.Router();

// All medication routes require JWT authentication
router.use(requireAuth);

router.get('/', getMedications);
router.get('/:id', getMedicationById);
router.post('/', createMedication);
router.put('/:id', updateMedication);
router.patch('/:id/status', updateMedicationStatus);
router.delete('/:id', deleteMedication);

export default router;
