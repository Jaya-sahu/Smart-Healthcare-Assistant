import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  createAppointment,
  getAppointments,
  getAppointmentById,
  updateAppointment,
  deleteAppointment
} from '../controllers/appointment.controller.js';

const router = Router();

// Enforce requireAuth on every appointment endpoint
router.use(requireAuth);

router
  .route('/')
  .post(createAppointment)
  .get(getAppointments);

router
  .route('/:id')
  .get(getAppointmentById)
  .put(updateAppointment)
  .delete(deleteAppointment);

export default router;
