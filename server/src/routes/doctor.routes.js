import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { getDoctors, getDoctorById } from '../controllers/doctor.controller.js';

const router = express.Router();

// Enforce JWT authentication on all doctor endpoints
router.use(requireAuth);

router.get('/', getDoctors);
router.get('/:id', getDoctorById);

export default router;
