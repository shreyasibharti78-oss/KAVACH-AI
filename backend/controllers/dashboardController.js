import ProtectedImage from '../models/ProtectedImage.js';
import ImageMatch from '../models/ImageMatch.js';
import Consent from '../models/Consent.js';
import EmergencyContact from '../models/EmergencyContact.js';
import EmergencyEvent from '../models/EmergencyEvent.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import LocationShare from '../models/LocationShare.js';
import MonitoringSource from '../models/MonitoringSource.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess } from '../utils/response.js';
import { isGeminiConfigured } from '../services/geminiService.js';
import { isCloudinaryConfigured } from '../services/cloudinaryService.js';
import { isEmailConfigured, isWebPushConfigured, isSmsConfigured } from '../services/notificationService.js';
import { isGooglePlacesConfigured } from '../services/placesService.js';

export const getDashboardOverview = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const demoMode = Boolean(req.user.preferences?.demoMode);

  const matchFilter = demoMode ? { userId } : { userId, isDemo: false };
  const imageFilter = demoMode ? { userId } : { userId, isDemo: false };
  const consentFilter = demoMode ? { userId } : { userId, isDemo: false };
  const notifFilter = demoMode ? { userId } : { userId, isDemo: false };

  const [
    protectedImagesCount,
    scannedImagesCount,
    matchesCount,
    activePermissionsCount,
    unreadAlertsCount,
    contactsCount,
    recentActivities,
    recentImages,
    recentMatches,
    locationShare,
    lastEmergency,
    monitoringCount,
  ] = await Promise.all([
    ProtectedImage.countDocuments(imageFilter),
    ProtectedImage.countDocuments({ ...imageFilter, lastScannedAt: { $ne: null } }),
    ImageMatch.countDocuments(matchFilter),
    Consent.countDocuments({ ...consentFilter, status: 'Approved' }),
    Notification.countDocuments({ ...notifFilter, isRead: false }),
    EmergencyContact.countDocuments({ userId }),
    ActivityLog.find({ userId }).sort({ timestamp: -1 }).limit(8),
    ProtectedImage.find(imageFilter).sort({ uploadDate: -1 }).limit(4),
    ImageMatch.find(matchFilter).sort({ detectedAt: -1 }).limit(4).populate('imageId', 'title imageUrl'),
    LocationShare.findOne({ userId }),
    EmergencyEvent.findOne({ userId }).sort({ activatedAt: -1 }),
    MonitoringSource.countDocuments({ userId }),
  ]);

  // Compute an honest, transparent Digital Identity Security Score (0-100)
  let score = 35; // Base authenticated account
  if (protectedImagesCount > 0) score += 20;
  if (scannedImagesCount > 0) score += 15;
  if (contactsCount > 0) score += 15;
  if (req.user.voicePhrase) score += 5;
  if (req.user.preferences?.emailAlerts) score += 5;
  if (monitoringCount > 0) score += 5;
  score = Math.min(100, score);

  return sendSuccess(res, {
    stats: {
      protectedImages: protectedImagesCount,
      imagesScanned: scannedImagesCount,
      potentialMatches: matchesCount,
      activePermissions: activePermissionsCount,
      securityAlerts: unreadAlertsCount,
      emergencyContacts: contactsCount,
    },
    securityScore: score,
    safetyStatus: {
      voiceSosConfigured: Boolean(req.user.voicePhrase),
      voicePhrase: req.user.voicePhrase,
      micConsent: Boolean(req.user.preferences?.micConsent),
      locationConsent: Boolean(req.user.preferences?.locationConsent),
      contactsCount,
      liveLocationSharing: Boolean(locationShare?.isSharing),
      lastEmergencyEvent: lastEmergency,
    },
    recentActivities,
    recentImages,
    recentMatches,
    integrations: {
      gemini: isGeminiConfigured(),
      cloudinary: isCloudinaryConfigured(),
      email: isEmailConfigured(),
      webPush: isWebPushConfigured(),
      sms: isSmsConfigured(),
      googlePlaces: isGooglePlacesConfigured(),
    },
    demoMode,
  });
});
