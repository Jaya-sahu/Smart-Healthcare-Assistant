import mongoose from 'mongoose';
import { generateAIResponse } from '../services/ai.service.js';
import Conversation from '../models/Conversation.model.js';

const ALLOWED_SENDERS = ['user', 'ai', 'assistant', 'system'];

/**
 * Validates a single history item
 * @param {object} item
 * @returns {{ valid: boolean, error?: string }}
 */
const validateHistoryItem = (item) => {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    return { valid: false, error: 'Each history entry must be an object.' };
  }

  const { sender, text } = item;

  if (typeof sender !== 'string' || !sender.trim()) {
    return { valid: false, error: 'Each history entry must have a valid sender string.' };
  }

  const normalizedSender = sender.trim().toLowerCase();
  if (!ALLOWED_SENDERS.includes(normalizedSender)) {
    return {
      valid: false,
      error: `History sender must be one of: ${ALLOWED_SENDERS.join(', ')}`
    };
  }

  if (typeof text !== 'string' || !text.trim()) {
    return { valid: false, error: 'Each history entry must have a non-empty text string.' };
  }

  if (text.length > 1000) {
    return { valid: false, error: 'History message text cannot exceed 1000 characters.' };
  }

  return { valid: true };
};

/**
 * @route   POST /api/ai/chat
 * @desc    Simulated/Gemini AI health assistant chat endpoint with optional conversation persistence
 * @access  Private (Requires JWT via requireAuth)
 */
export const chatHandler = async (req, res, next) => {
  try {
    const { message, history, conversationId, persist } = req.body || {};

    // 1. Validate required message
    if (message === undefined || message === null) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'The "message" field is required.'
      });
    }

    if (typeof message !== 'string') {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'The "message" field must be a string.'
      });
    }

    const trimmedMessage = message.trim();

    if (trimmedMessage.length === 0) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'The "message" field cannot be empty.'
      });
    }

    if (trimmedMessage.length > 1000) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'The "message" field cannot exceed 1000 characters.'
      });
    }

    const userId = req.user?.id || req.user?._id;

    // 2. Validate optional conversationId if provided
    let existingConversation = null;
    if (conversationId) {
      if (!mongoose.Types.ObjectId.isValid(conversationId)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'Invalid conversation ID format.'
        });
      }
      existingConversation = await Conversation.findOne({
        _id: conversationId,
        userId
      });
      if (!existingConversation) {
        return res.status(404).json({
          error: 'Not Found',
          message: 'Conversation not found or access denied.'
        });
      }
    }

    // 3. Validate optional history
    let validatedHistory = [];
    if (history !== undefined && history !== null) {
      if (!Array.isArray(history)) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'The "history" field must be an array.'
        });
      }

      if (history.length > 10) {
        return res.status(400).json({
          error: 'Validation Error',
          message: 'The "history" array cannot exceed 10 entries.'
        });
      }

      for (let i = 0; i < history.length; i++) {
        const validation = validateHistoryItem(history[i]);
        if (!validation.valid) {
          return res.status(400).json({
            error: 'Validation Error',
            message: `Invalid history at index ${i}: ${validation.error}`
          });
        }
      }

      validatedHistory = history.map((h) => ({
        sender: h.sender.trim().toLowerCase(),
        text: h.text.trim()
      }));
    }

    // 4. Generate response via Gemini or deterministic educational fallback
    // Notice: We strictly avoid logging patient query content, tokens, or credentials
    const result = await generateAIResponse(trimmedMessage, validatedHistory);

    // 5. Persist to MongoDB if conversationId or persist flag was supplied
    let savedConversationId = null;
    const userMessageDoc = {
      sender: 'user',
      text: trimmedMessage,
      createdAt: new Date()
    };
    const aiMessageDoc = {
      sender: 'ai',
      text: result.data?.summary || '',
      provider: result.provider,
      tag: result.data?.tag || 'Clinical Guidance',
      points: result.data?.points || [],
      lifestyleTips: result.data?.lifestyleTips || [],
      redFlags: result.data?.redFlags || null,
      isEmergency: Boolean(result.data?.isEmergency),
      createdAt: new Date()
    };

    if (existingConversation) {
      existingConversation.messages.push(userMessageDoc, aiMessageDoc);
      existingConversation.lastMessageAt = new Date();
      if (existingConversation.title === 'Health Consultation' && result.data?.tag) {
        existingConversation.title = result.data.tag;
      }
      await existingConversation.save();
      savedConversationId = existingConversation._id;
    } else if (persist) {
      const derivedTitle = result.data?.tag || (trimmedMessage.length > 50 ? `${trimmedMessage.slice(0, 47)}...` : trimmedMessage);
      const newConversation = new Conversation({
        userId,
        title: derivedTitle,
        messages: [userMessageDoc, aiMessageDoc],
        lastMessageAt: new Date()
      });
      await newConversation.save();
      savedConversationId = newConversation._id;
    }

    const responsePayload = {
      success: true,
      provider: result.provider,
      data: result.data
    };
    if (savedConversationId) {
      responsePayload.conversationId = savedConversationId;
    }

    return res.status(200).json(responsePayload);
  } catch (error) {
    // Forward to central error handler without logging patient messages
    next(error);
  }
};

/**
 * @route   GET /api/ai/conversations
 * @desc    Retrieve patient's previous AI health assistant conversations
 * @access  Private (Requires JWT)
 */
export const getConversations = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const conversations = await Conversation.find({ userId })
      .select('title lastMessageAt createdAt updatedAt messages')
      .sort({ lastMessageAt: -1 })
      .lean();

    const summaryList = conversations.map((c) => ({
      id: c._id,
      title: c.title || 'Health Consultation',
      lastMessageAt: c.lastMessageAt || c.updatedAt,
      createdAt: c.createdAt,
      messageCount: Array.isArray(c.messages) ? c.messages.length : 0,
      snippet: Array.isArray(c.messages) && c.messages.length > 0 ? c.messages[c.messages.length - 1].text.slice(0, 100) : ''
    }));

    return res.status(200).json({
      success: true,
      conversations: summaryList
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/ai/conversations/:id
 * @desc    Retrieve messages for a specific conversation
 * @access  Private (Requires JWT)
 */
export const getConversationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid conversation ID format.'
      });
    }

    const userId = req.user?.id || req.user?._id;
    const conversation = await Conversation.findOne({
      _id: id,
      userId
    });

    if (!conversation) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Conversation not found or access denied.'
      });
    }

    return res.status(200).json({
      success: true,
      conversation
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/ai/conversations
 * @desc    Create a new conversation session
 * @access  Private (Requires JWT)
 */
export const createConversation = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { title, messages } = req.body || {};
    const conversation = new Conversation({
      userId,
      title: typeof title === 'string' && title.trim() ? title.trim().slice(0, 200) : 'Health Consultation',
      messages: Array.isArray(messages) ? messages : [],
      lastMessageAt: new Date()
    });

    await conversation.save();

    return res.status(201).json({
      success: true,
      conversation
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/ai/conversations/:id
 * @desc    Delete a specific conversation
 * @access  Private (Requires JWT)
 */
export const deleteConversation = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid conversation ID format.'
      });
    }

    const userId = req.user?.id || req.user?._id;
    const deleted = await Conversation.findOneAndDelete({
      _id: id,
      userId
    });

    if (!deleted) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Conversation not found or access denied.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Conversation deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/ai/conversations
 * @desc    Clear all conversation history for authenticated patient
 * @access  Private (Requires JWT)
 */
export const clearConversations = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const result = await Conversation.deleteMany({
      userId
    });

    return res.status(200).json({
      success: true,
      message: 'All conversations cleared successfully.',
      deletedCount: result.deletedCount
    });
  } catch (error) {
    next(error);
  }
};

