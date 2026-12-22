import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  createVital,
  getVitals,
  getLatestVitals,
  deleteVital
} from '../controllers/vital.controller.js';

const router = express.Router();

// Enforce JWT authentication on all vital endpoints
router.use(requireAuth);

router.route('/')
  .post(createVital)
  .get(getVitals);

router.get('/latest', getLatestVitals);

router.delete('/:id', deleteVital);

export default router;
