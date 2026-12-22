import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  chatHandler,
  getConversations,
  getConversationById,
  createConversation,
  deleteConversation,
  clearConversations
} from '../controllers/ai.controller.js';

const router = Router();

// Dedicated rate limiter: 20 requests per 15 minutes per authenticated user
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || 'anonymous',
  message: {
    error: 'Too Many Requests',
    message: 'AI chat request limit exceeded (maximum 20 requests per 15 minutes). Please try again later.'
  }
});

// All AI assistant routes require JWT authentication
router.use(requireAuth);

// Conversation management routes
router
  .route('/conversations')
  .get(getConversations)
  .post(createConversation)
  .delete(clearConversations);

router
  .route('/conversations/:id')
  .get(getConversationById)
  .delete(deleteConversation);

// POST /api/ai/chat — Chat with Gemini / educational fallback engine & optional persistence
router.post('/chat', aiLimiter, chatHandler);

export default router;

