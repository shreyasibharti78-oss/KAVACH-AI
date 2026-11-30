import LocationShare from '../models/LocationShare.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { logActivity, createAndEmitNotification } from '../utils/activityLogger.js';

export const shareLocation = asyncHandler(async (req, res) => {
  const {
    isSharing,
    latitude,
    longitude,
    accuracy,
    sharedWithContactIds,
    durationMinutes = 30,
    triggeredBySOS = false,
  } = req.body || {};

  if (isSharing && (typeof latitude !== 'number' || typeof longitude !== 'number')) {
    return sendError(res, 'Valid latitude and longitude coordinates are required to share location.', 400);
  }

  const prev = await LocationShare.findOne({ userId: req.user._id });
  const wasSharing = Boolean(prev?.isSharing);

  const googleMapsUrl =
    typeof latitude === 'number' && typeof longitude === 'number'
      ? `https://www.google.com/maps?q=${latitude},${longitude}`
      : prev?.googleMapsUrl || '';

  const duration = Math.min(480, Math.max(5, Number(durationMinutes) || 30));
  const expiresAt = isSharing
    ? !wasSharing || req.body.durationMinutes
      ? new Date(Date.now() + duration * 60 * 1000)
      : prev?.expiresAt || new Date(Date.now() + duration * 60 * 1000)
    : null;

  const location = await LocationShare.findOneAndUpdate(
    { userId: req.user._id },
    {
      isSharing: Boolean(isSharing),
      ...(typeof latitude === 'number' ? { latitude } : {}),
      ...(typeof longitude === 'number' ? { longitude } : {}),
      ...(accuracy !== undefined ? { accuracy } : {}),
      ...(Array.isArray(sharedWithContactIds) ? { sharedWithContactIds } : {}),
      durationMinutes: duration,
      expiresAt,
      triggeredBySOS: isSharing ? Boolean(triggeredBySOS || prev?.triggeredBySOS) : false,
      googleMapsUrl,
      lastUpdatedAt: new Date(),
    },
    { upsert: true, new: true }
  ).populate('sharedWithContactIds', 'name phone email relationship');

  const io = req.app.get('io');
  if (io) {
    io.to(`user:${req.user._id.toString()}`).emit('location:synced', location);
  }

  if (!wasSharing && isSharing) {
    await logActivity({
      userId: req.user._id,
      action: 'Location Sharing',
      description: `Live location sharing started for ${duration} min (${latitude?.toFixed(5)}, ${longitude?.toFixed(5)}).`,
      status: 'Info',
    });

    await createAndEmitNotification(io, {
      userId: req.user._id,
      title: 'Location Sharing Started',
      message: `Live GPS sharing enabled for ${duration} minutes (${googleMapsUrl}).`,
      category: 'Location Sharing Started',
      metadata: { googleMapsUrl, durationMinutes: duration },
    });
  } else if (wasSharing && !isSharing) {
    await logActivity({
      userId: req.user._id,
      action: 'Location Sharing',
      description: 'Live location sharing stopped.',
      status: 'Info',
    });
  }

  return sendSuccess(res, { location }, isSharing ? 'Location updated.' : 'Location sharing stopped.');
});

export const getLocationStatus = asyncHandler(async (req, res) => {
  let location = await LocationShare.findOne({ userId: req.user._id }).populate(
    'sharedWithContactIds',
    'name phone email relationship'
  );

  // Auto-stop if configured sharing duration expired
  if (location && location.isSharing && location.expiresAt && location.expiresAt < new Date()) {
    location.isSharing = false;
    location.triggeredBySOS = false;
    await location.save();

    await logActivity({
      userId: req.user._id,
      action: 'Location Sharing',
      description: 'Live location sharing automatically stopped after configured duration expired.',
      status: 'Info',
    });
  }

  return sendSuccess(res, {
    location: location || {
      isSharing: false,
      latitude: null,
      longitude: null,
      accuracy: null,
      googleMapsUrl: '',
      sharedWithContactIds: [],
      durationMinutes: 30,
      expiresAt: null,
      triggeredBySOS: false,
      lastUpdatedAt: null,
    },
  });
});
