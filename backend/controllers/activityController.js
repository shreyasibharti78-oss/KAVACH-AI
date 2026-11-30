import ActivityLog from '../models/ActivityLog.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getActivityLogs = asyncHandler(async (req, res) => {
  const { category } = req.query;
  const filter = { userId: req.user._id };

  if (category && category !== 'All') {
    const categoryMap = {
      Authentication: ['Login', 'Register', 'Account Settings'],
      Images: ['Image Upload', 'Image Scan', 'Image Deleted', 'Monitoring'],
      Permissions: ['Permission Approved', 'Permission Rejected', 'Permission Revoked', 'Permission Requested'],
      Emergency: ['SOS Activation', 'SOS Cancelled', 'Location Sharing', 'Contact Management'],
    };
    if (categoryMap[category]) {
      filter.action = { $in: categoryMap[category] };
    } else {
      filter.action = category;
    }
  }

  const logs = await ActivityLog.find(filter).sort({ timestamp: -1 }).limit(150);
  return sendSuccess(res, { logs });
});
