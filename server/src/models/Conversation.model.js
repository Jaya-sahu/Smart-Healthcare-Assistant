import mongoose from 'mongoose';

/**
 * Message Subdocument Schema
 * Stores individual turns in an AI health assistant consultation.
 */
const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      enum: {
        values: ['user', 'ai', 'system'],
        message: 'Sender must be one of: user, ai, system'
      },
      required: [true, 'Sender is required']
    },
    text: {
      type: String,
      required: [true, 'Message text is required'],
      trim: true,
      maxlength: [4000, 'Message text cannot exceed 4000 characters']
    },
    provider: {
      type: String,
      enum: ['gemini', 'educational-simulation'],
      default: 'gemini'
    },
    tag: {
      type: String,
      trim: true,
      default: 'Clinical Guidance'
    },
    points: {
      type: [String],
      default: []
    },
    lifestyleTips: {
      type: [String],
      default: []
    },
    redFlags: {
      type: String,
      default: null
    },
    isEmergency: {
      type: Boolean,
      default: false
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

/**
 * Conversation Mongoose Model
 * Tracks patient AI health assistant chat sessions linked to the authenticated user.
 */
const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true
    },
    title: {
      type: String,
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
      default: 'Health Consultation'
    },
    messages: [messageSchema],
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Ensure index on userId and lastMessageAt for performant sorted history retrieval
conversationSchema.index({ userId: 1, lastMessageAt: -1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

export default Conversation;
