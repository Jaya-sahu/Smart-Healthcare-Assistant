import Notification from '../models/Notification.model.js';

/**
 * Creates a notification for a patient.
 * Encapsulates safe creation and error handling so notification generation
 * never aborts a successful database transaction or operation.
 *
 * @param {Object} options
 * @param {string|mongoose.Types.ObjectId} options.userId - Target patient's user ID
 * @param {string} options.title - Notification title
 * @param {string} options.message - Notification message content
 * @param {string} [options.type='system'] - Notification type ('appointment', 'health-record', 'AI-consultation', 'system')
 * @param {string|mongoose.Types.ObjectId|null} [options.relatedId=null] - Optional reference ID
 * @returns {Promise<Notification|null>}
 */
export const createNotification = async ({
  userId,
  title,
  message,
  type = 'system',
  relatedId = null
}) => {
  try {
    if (!userId || !title || !message) {
      console.warn('[Notification Service] Incomplete notification payload, skipped.');
      return null;
    }

    const notification = await Notification.create({
      userId,
      title: title.trim(),
      message: message.trim(),
      type,
      relatedId: relatedId || null
    });

    return notification;
  } catch (err) {
    console.error('[Notification Service] Error creating notification:', err.message);
    return null;
  }
};
