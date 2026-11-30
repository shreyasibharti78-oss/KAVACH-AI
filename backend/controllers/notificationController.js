import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { isWebPushConfigured } from '../services/notificationService.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const { category } = req.query;
  const demoMode = Boolean(req.user.preferences?.demoMode);

  const filter = {
    userId: req.user._id,
    ...(demoMode ? {} : { isDemo: false }),
    ...(category && category !== 'All' ? { category } : {}),
  };

  const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(100);
  const unreadCount = await Notification.countDocuments({
    userId: req.user._id,
    ...(demoMode ? {} : { isDemo: false }),
    isRead: false,
  });

  return sendSuccess(res, { notifications, unreadCount, webPushConfigured: isWebPushConfigured() });
});

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: { isRead: true } },
    { new: true }
  );
  if (!notification) return sendError(res, 'Notification not found.', 404);
  return sendSuccess(res, { notification }, 'Notification marked as read.');
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, isRead: false }, { $set: { isRead: true } });
  return sendSuccess(res, {}, 'All notifications marked as read.');
});

export const clearNotifications = asyncHandler(async (req, res) => {
  await Notification.deleteMany({ userId: req.user._id });
  return sendSuccess(res, {}, 'Notifications cleared.');
});

export const savePushSubscription = asyncHandler(async (req, res) => {
  const { subscription } = req.body;
  await User.findByIdAndUpdate(req.user._id, { $set: { pushSubscription: subscription || null } });
  return sendSuccess(res, {}, 'Push notification subscription updated.');
});
