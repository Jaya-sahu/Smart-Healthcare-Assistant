import mongoose from 'mongoose';
import Notification from '../models/Notification.model.js';

/**
 * @route   GET /api/notifications
 * @desc    Retrieve all notifications for the authenticated patient
 * @access  Private (Requires JWT)
 */
export const getNotifications = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { limit = 50, skip = 0, type, unreadOnly } = req.query;

    const query = { userId };

    if (type && typeof type === 'string') {
      query.type = type.trim();
    }

    if (unreadOnly === 'true' || unreadOnly === true) {
      query.isRead = false;
    }

    const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
    const parsedSkip = Math.max(parseInt(skip, 10) || 0, 0);

    const [notifications, totalCount, unreadCount] = await Promise.all([
      Notification.find(query)
        .sort({ createdAt: -1 })
        .skip(parsedSkip)
        .limit(parsedLimit),
      Notification.countDocuments(query),
      Notification.countDocuments({ userId, isRead: false })
    ]);

    return res.status(200).json({
      success: true,
      count: notifications.length,
      totalCount,
      unreadCount,
      notifications
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/notifications/unread-count
 * @desc    Get unread notification count for the authenticated patient
 * @access  Private (Requires JWT)
 */
export const getUnreadCount = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const unreadCount = await Notification.countDocuments({ userId, isRead: false });

    return res.status(200).json({
      success: true,
      unreadCount
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/notifications/:id/read
 * @desc    Mark a single notification as read
 * @access  Private (Requires JWT)
 */
export const markAsRead = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid notification ID format.'
      });
    }

    const notification = await Notification.findOne({
      _id: id,
      userId
    });

    if (!notification) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Notification not found or access denied.'
      });
    }

    if (!notification.isRead) {
      notification.isRead = true;
      await notification.save();
    }

    const unreadCount = await Notification.countDocuments({ userId, isRead: false });

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      notification,
      unreadCount
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/notifications/read-all
 * @desc    Mark all unread notifications for the authenticated patient as read
 * @access  Private (Requires JWT)
 */
export const markAllAsRead = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;

    const result = await Notification.updateMany(
      { userId, isRead: false },
      { $set: { isRead: true } }
    );

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
      modifiedCount: result.modifiedCount || 0,
      unreadCount: 0
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/notifications/:id
 * @desc    Delete a single notification belonging to the authenticated patient
 * @access  Private (Requires JWT)
 */
export const deleteNotification = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid notification ID format.'
      });
    }

    const notification = await Notification.findOneAndDelete({
      _id: id,
      userId
    });

    if (!notification) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Notification not found or access denied.'
      });
    }

    const unreadCount = await Notification.countDocuments({ userId, isRead: false });

    return res.status(200).json({
      success: true,
      message: 'Notification deleted successfully.',
      id: notification._id,
      unreadCount
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/notifications
 * @desc    Delete all notifications belonging to the authenticated patient
 * @access  Private (Requires JWT)
 */
export const deleteAllNotifications = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;

    const result = await Notification.deleteMany({ userId });

    return res.status(200).json({
      success: true,
      message: 'All notifications deleted successfully.',
      deletedCount: result.deletedCount || 0,
      unreadCount: 0
    });
  } catch (error) {
    next(error);
  }
};
