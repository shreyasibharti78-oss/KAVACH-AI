import Consent from '../models/Consent.js';
import ProtectedImage from '../models/ProtectedImage.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { logActivity, createAndEmitNotification } from '../utils/activityLogger.js';

export const createConsent = asyncHandler(async (req, res) => {
  const { imageId, requestingOrganization, platform, purpose, expirationDate } = req.body;

  if (!imageId || !requestingOrganization || !purpose) {
    return sendError(res, 'Image, requesting organization, and purpose are required.', 400);
  }

  const image = await ProtectedImage.findOne({ _id: imageId, userId: req.user._id });
  if (!image) {
    return sendError(res, 'Protected image not found.', 404);
  }

  const consent = await Consent.create({
    userId: req.user._id,
    imageId,
    requestingOrganization: requestingOrganization.trim(),
    platform: (platform || 'Web Platform').trim(),
    purpose: purpose.trim(),
    status: 'Pending',
    expirationDate: expirationDate ? new Date(expirationDate) : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    history: [{ action: 'Requested', note: `Permission requested by ${requestingOrganization.trim()}.` }],
    isDemo: Boolean(image.isDemo),
  });

  const populated = await Consent.findById(consent._id).populate('imageId', 'title imageUrl');
  const io = req.app.get('io');

  await logActivity({
    userId: req.user._id,
    action: 'Permission Requested',
    description: `New permission request recorded from ${requestingOrganization.trim()} for "${image.title}".`,
    status: 'Info',
  });

  await createAndEmitNotification(io, {
    userId: req.user._id,
    title: 'New Permission Request',
    message: `${requestingOrganization.trim()} requested permission to use "${image.title}".`,
    category: 'New Permission Request',
    metadata: { consentId: consent._id },
  });

  return sendSuccess(res, { consent: populated }, 'Consent record created.', 201);
});

export const getConsents = asyncHandler(async (req, res) => {
  const demoMode = Boolean(req.user.preferences?.demoMode);
  const filter = demoMode ? { userId: req.user._id } : { userId: req.user._id, isDemo: false };

  // Auto-mark expired approvals
  await Consent.updateMany(
    { ...filter, status: 'Approved', expirationDate: { $lt: new Date() } },
    { $set: { status: 'Expired' } }
  );

  const consents = await Consent.find(filter)
    .populate('imageId', 'title imageUrl imageHash')
    .sort({ createdAt: -1 });

  return sendSuccess(res, { consents, demoMode });
});

const transitionConsentStatus = async (req, res, targetStatus, actionName, noteText) => {
  const consent = await Consent.findOne({ _id: req.params.id, userId: req.user._id }).populate(
    'imageId',
    'title imageUrl'
  );
  if (!consent) return sendError(res, 'Consent record not found.', 404);

  consent.status = targetStatus;
  consent.history.push({
    action: targetStatus,
    note: noteText,
    timestamp: new Date(),
  });
  await consent.save();

  const io = req.app.get('io');
  await logActivity({
    userId: req.user._id,
    action: actionName,
    description: `${targetStatus} permission for ${consent.requestingOrganization} (${consent.imageId?.title || 'Image'}).`,
    status: targetStatus === 'Revoked' ? 'Warning' : 'Success',
    isDemo: consent.isDemo,
  });

  if (targetStatus === 'Revoked') {
    await createAndEmitNotification(io, {
      userId: req.user._id,
      title: 'Permission Revoked',
      message: `Permission for ${consent.requestingOrganization} has been revoked in KAVACH. Submit a takedown request if external copies still exist.`,
      category: 'Permission Revoked',
      metadata: { consentId: consent._id },
      isDemo: consent.isDemo,
    });
  }

  return sendSuccess(res, { consent }, `Permission ${targetStatus.toLowerCase()} successfully.`);
};

export const approveConsent = asyncHandler(async (req, res) => {
  return transitionConsentStatus(
    req,
    res,
    'Approved',
    'Permission Approved',
    'Permission approved by image owner.'
  );
});

export const rejectConsent = asyncHandler(async (req, res) => {
  return transitionConsentStatus(
    req,
    res,
    'Rejected',
    'Permission Rejected',
    'Permission request rejected by image owner.'
  );
});

export const revokeConsent = asyncHandler(async (req, res) => {
  return transitionConsentStatus(
    req,
    res,
    'Revoked',
    'Permission Revoked',
    'Previously granted permission revoked in KAVACH consent ledger.'
  );
});

export const requestTakedown = asyncHandler(async (req, res) => {
  const consent = await Consent.findOne({ _id: req.params.id, userId: req.user._id });
  if (!consent) return sendError(res, 'Consent record not found.', 404);

  const { referenceUrl } = req.body || {};
  consent.takedownRequested = true;
  consent.takedownReferenceUrl = referenceUrl || '';
  consent.takedownStatus = referenceUrl ? 'Submitted' : 'Not Supported Externally';
  consent.history.push({
    action: 'Takedown Requested',
    note: referenceUrl
      ? `Formal takedown request logged for ${referenceUrl}. Note: External platforms require manual/DMCA or platform-specific API review.`
      : 'Takedown workflow initiated. No external deletion API configured for this platform.',
    timestamp: new Date(),
  });
  await consent.save();

  await logActivity({
    userId: req.user._id,
    action: 'Permission Revoked',
    description: `Takedown workflow logged for ${consent.requestingOrganization}.`,
    status: 'Info',
    isDemo: consent.isDemo,
  });

  return sendSuccess(res, { consent }, 'Takedown workflow recorded.');
});
