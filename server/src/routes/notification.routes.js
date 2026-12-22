import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllNotifications
} from '../controllers/notification.controller.js';

const router = express.Router();

// All notification routes require JWT authentication
router.use(requireAuth);

// Read / listing routes
router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);

// Status update routes (Note: specific /read-all must precede parameterized /:id/read)
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', markAsRead);

// Deletion routes (Note: root DELETE clears all, /:id deletes specific notification)
router.delete('/', deleteAllNotifications);
router.delete('/:id', deleteNotification);

export default router;
