import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';

/**
 * Record an audit activity log entry.
 */
export const logActivity = async ({ userId, action, description, status = 'Success', isDemo = false }) => {
  try {
    return await ActivityLog.create({
      userId,
      action,
      description,
      status,
      isDemo,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('[ActivityLog] Failed to record:', error.message);
    return null;
  }
};

/**
 * Create a persisted notification and emit via Socket.io if available.
 */
export const createAndEmitNotification = async (io, { userId, title, message, category, metadata = {}, isDemo = false }) => {
  try {
    const notification = await Notification.create({
      userId,
      title,
      message,
      category,
      metadata,
      isDemo,
      isRead: false,
      createdAt: new Date(),
    });

    if (io) {
      io.to(`user:${userId.toString()}`).emit('notification:new', notification);
    }
    return notification;
  } catch (error) {
    console.error('[Notification] Failed to create:', error.message);
    return null;
  }
};
