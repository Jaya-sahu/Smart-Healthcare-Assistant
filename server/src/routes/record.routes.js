import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { handleRecordUpload } from '../middleware/upload.middleware.js';
import {
  createRecord,
  getRecords,
  getRecordById,
  downloadRecordFile,
  updateRecord,
  deleteRecord
} from '../controllers/record.controller.js';

const router = Router();

// Enforce requireAuth on every health record endpoint
router.use(requireAuth);

router
  .route('/')
  .post(handleRecordUpload, createRecord)
  .get(getRecords);

router
  .route('/:id/download')
  .get(downloadRecordFile);

router
  .route('/:id')
  .get(getRecordById)
  .put(updateRecord)
  .delete(deleteRecord);

export default router;
