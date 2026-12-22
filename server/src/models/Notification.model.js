import mongoose from 'mongoose';

/**
 * Valid notification event categories
 */
export const NOTIFICATION_TYPES = [
  'appointment',
  'health-record',
  'AI-consultation',
  'system'
];

/**
 * Notification Mongoose Model
 * Tracks patient notifications, alerts, and system messages linked strictly to the authenticated user.
 */
const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters']
    },
    type: {
      type: String,
      required: [true, 'Notification type is required'],
      trim: true,
      enum: {
        values: NOTIFICATION_TYPES,
        message: '{VALUE} is not a valid notification type. Must be one of: ' + NOTIFICATION_TYPES.join(', ')
      },
      default: 'system'
    },
    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual alias: map `read` to `isRead` for backwards compatibility with frontend components
notificationSchema.virtual('read').get(function () {
  return this.isRead;
});

// Virtual helper: calculate relative display time
notificationSchema.virtual('time').get(function () {
  if (!this.createdAt) return 'Just now';
  const diffMs = Date.now() - new Date(this.createdAt).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return new Date(this.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
});

// Compound indexes for fast patient-scoped queries and sorting
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1 });
notificationSchema.index({ userId: 1, type: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
