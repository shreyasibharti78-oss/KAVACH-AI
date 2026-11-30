import EmergencyEvent from '../models/EmergencyEvent.js';
import EmergencyContact from '../models/EmergencyContact.js';
import LocationShare from '../models/LocationShare.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess, sendError } from '../utils/response.js';
import {
  dispatchEmergencyAlerts,
  dispatchSafeUpdateAlerts,
} from '../services/notificationService.js';
import { formatEmergencySmsText, sendSmsMessage, getSmsProviderStatus } from '../services/smsService.js';
import { logActivity, createAndEmitNotification } from '../utils/activityLogger.js';

export const activateSOS = asyncHandler(async (req, res) => {
  const {
    activationType = 'manual',
    phraseDetected = '',
    latitude = null,
    longitude = null,
    locationAccuracy = null,
    simulateOnly = false,
    isSafeTest = false,
    requestId = '',
    selectedContactIds = null,
    locationDurationMinutes = 30,
  } = req.body || {};

  // Duplicate alert prevention: check requestId or recent identical SOS within 15 seconds
  if (requestId) {
    const existingReq = await EmergencyEvent.findOne({ userId: req.user._id, requestId });
    if (existingReq) {
      return sendSuccess(
        res,
        { event: existingReq, deduplicated: true },
        'Duplicate SOS dispatch prevented.'
      );
    }
  }

  if (!isSafeTest && !simulateOnly) {
    const fifteenSecondsAgo = new Date(Date.now() - 15 * 1000);
    const recentLive = await EmergencyEvent.findOne({
      userId: req.user._id,
      isDemo: false,
      activationType: { $ne: 'test' },
      alertStatus: { $in: ['Emergency Activated', 'Alert Sent', 'Location Unavailable'] },
      activatedAt: { $gte: fifteenSecondsAgo },
    });
    if (recentLive) {
      return sendSuccess(
        res,
        { event: recentLive, deduplicated: true },
        'Duplicate alert prevented: an active SOS was already dispatched within the last 15 seconds.'
      );
    }
  }

  const isDemo = Boolean(simulateOnly || req.user.preferences?.demoMode);
  const allContacts = await EmergencyContact.find({ userId: req.user._id }).sort({ isPrimary: -1 });

  const targetIds = Array.isArray(selectedContactIds) && selectedContactIds.length > 0
    ? selectedContactIds.map(String)
    : (req.user.selectedEmergencyContactIds || []).map(String);

  const selectedContacts =
    targetIds.length > 0
      ? allContacts.filter((c) => targetIds.includes(c._id.toString()))
      : allContacts;

  const hasCoords = typeof latitude === 'number' && typeof longitude === 'number';
  const googleMapsUrl = hasCoords ? `https://www.google.com/maps?q=${latitude},${longitude}` : '';

  const alertMessage = formatEmergencySmsText({
    userName: req.user.name,
    googleMapsUrl: hasCoords ? googleMapsUrl : '',
  });

  const deliveryResults = await dispatchEmergencyAlerts({
    user: req.user,
    contacts: selectedContacts,
    alertMessage,
    isDemo,
    isSafeTest,
  });

  const anySent = deliveryResults.some((r) => r.status === 'Sent' || r.status === 'Queued');
  let alertStatus = 'Emergency Activated';
  if (isSafeTest) {
    alertStatus = 'Safe Test';
  } else if (isDemo) {
    alertStatus = 'Demo Simulated';
  } else if (anySent) {
    alertStatus = 'Alert Sent';
  } else if (!hasCoords && selectedContacts.length === 0) {
    alertStatus = 'Location Unavailable';
  }

  const event = await EmergencyEvent.create({
    userId: req.user._id,
    requestId,
    activationType: isSafeTest ? 'test' : isDemo ? 'demo' : activationType,
    phraseDetected,
    latitude: hasCoords ? latitude : null,
    longitude: hasCoords ? longitude : null,
    locationAccuracy,
    googleMapsUrl,
    alertMessage,
    alertStatus,
    selectedContactIds: selectedContacts.map((c) => c._id),
    deliveryResults,
    isDemo: isDemo || isSafeTest,
    activatedAt: new Date(),
  });

  if (hasCoords && !isSafeTest) {
    const duration = Number(locationDurationMinutes) || 30;
    const expiresAt = new Date(Date.now() + duration * 60 * 1000);
    await LocationShare.findOneAndUpdate(
      { userId: req.user._id },
      {
        isSharing: true,
        latitude,
        longitude,
        accuracy: locationAccuracy,
        googleMapsUrl,
        emergencyEventId: event._id,
        sharedWithContactIds: selectedContacts.map((c) => c._id),
        durationMinutes: duration,
        expiresAt,
        triggeredBySOS: true,
        lastUpdatedAt: new Date(),
      },
      { upsert: true, new: true }
    );
  }

  const io = req.app.get('io');
  if (io) {
    io.to(`user:${req.user._id.toString()}`).emit('sos:activated', event);
  }

  await logActivity({
    userId: req.user._id,
    action: 'SOS Activation',
    description: `${isSafeTest ? '[SAFE TEST] ' : isDemo ? '[SAMPLE] ' : ''}SOS activated (${activationType})${
      hasCoords ? ' with live GPS coordinates' : ' (location unavailable)'
    }.`,
    status: isSafeTest ? 'Info' : 'Alert',
    isDemo: isDemo || isSafeTest,
  });

  await createAndEmitNotification(io, {
    userId: req.user._id,
    title: isSafeTest
      ? 'Safe Test SOS Completed'
      : isDemo
      ? 'KAVACH Preview: SOS Workflow Simulated'
      : 'Emergency SOS Activated',
    message: isSafeTest
      ? 'Safe Test Mode validated SOS formatting and contact routing without sending live carrier alerts.'
      : isDemo
      ? 'KAVACH Preview SOS simulation completed. No real alerts were transmitted.'
      : `SOS triggered via ${activationType}. Selected contacts: ${selectedContacts.length}.`,
    category: 'SOS Activated',
    metadata: { eventId: event._id, googleMapsUrl },
    isDemo: isDemo || isSafeTest,
  });

  const deliverySummary =
    selectedContacts.length === 0
      ? 'No emergency contacts selected or configured.'
      : deliveryResults.map((d) => `${d.contactName} (${d.channel}): ${d.status}`).join(' | ');

  await createAndEmitNotification(io, {
    userId: req.user._id,
    title: 'Emergency Alert Delivery Status',
    message: deliverySummary,
    category: 'Emergency Alert Delivery Status',
    metadata: { deliveryResults },
    isDemo: isDemo || isSafeTest,
  });

  return sendSuccess(
    res,
    { event, contactsCount: selectedContacts.length, smsProvider: getSmsProviderStatus() },
    'SOS workflow processed.',
    201
  );
});

export const cancelSOS = asyncHandler(async (req, res) => {
  const { eventId, preventedBeforeDispatch = false, reason = '' } = req.body || {};

  // Fake SOS prevention: cancelled during 5-second countdown before alerts were dispatched
  if (preventedBeforeDispatch) {
    const preventedEvent = await EmergencyEvent.create({
      userId: req.user._id,
      activationType: 'voice',
      alertStatus: 'Cancelled Before Dispatch',
      cancellationNote: reason || 'Cancelled within 5-second countdown window before dispatch.',
      activatedAt: new Date(),
      cancelledAt: new Date(),
    });

    await logActivity({
      userId: req.user._id,
      action: 'SOS Cancelled',
      description: 'Pending SOS workflow cancelled during countdown before alerts were sent.',
      status: 'Info',
    });

    return sendSuccess(
      res,
      { event: preventedEvent, prevented: true },
      'Pending SOS cancelled before dispatch. No alerts were sent.'
    );
  }

  const query = eventId
    ? { _id: eventId, userId: req.user._id }
    : { userId: req.user._id, alertStatus: { $nin: ['Cancelled', 'Cancelled Before Dispatch'] } };

  const event = await EmergencyEvent.findOne(query).sort({ activatedAt: -1 });
  if (!event) {
    return sendError(res, 'No active SOS event found to cancel.', 404);
  }

  event.alertStatus = 'Cancelled';
  event.cancelledAt = new Date();
  event.cancellationNote = reason || 'Cancelled by user after dispatch.';
  await event.save();

  if (req.user.stopLocationOnCancel !== false) {
    await LocationShare.findOneAndUpdate(
      { userId: req.user._id },
      { isSharing: false, triggeredBySOS: false, lastUpdatedAt: new Date() }
    );
  }

  const io = req.app.get('io');
  if (io) {
    io.to(`user:${req.user._id.toString()}`).emit('sos:cancelled', event);
  }

  await logActivity({
    userId: req.user._id,
    action: 'SOS Cancelled',
    description: 'Emergency SOS state marked Cancelled (previously dispatched alerts cannot be recalled).',
    status: 'Info',
    isDemo: event.isDemo,
  });

  return sendSuccess(
    res,
    {
      event,
      canSendSafeUpdate: event.deliveryResults?.some((r) => r.status === 'Sent' || r.status === 'Queued'),
    },
    'SOS event cancelled. Note: previously transmitted alerts cannot be recalled—you may send a Safe Update notification.'
  );
});

export const sendSafeUpdate = asyncHandler(async (req, res) => {
  const { eventId, note = '' } = req.body || {};
  const event = eventId
    ? await EmergencyEvent.findOne({ _id: eventId, userId: req.user._id })
    : await EmergencyEvent.findOne({ userId: req.user._id }).sort({ activatedAt: -1 });

  if (!event) return sendError(res, 'Emergency event not found.', 404);

  const contacts = await EmergencyContact.find({
    userId: req.user._id,
    ...(event.selectedContactIds?.length ? { _id: { $in: event.selectedContactIds } } : {}),
  });

  const updateResults = await dispatchSafeUpdateAlerts({
    user: req.user,
    contacts,
    note,
    isDemo: event.isDemo,
  });

  event.alertStatus = 'Safe Update Sent';
  event.safeUpdateSentAt = new Date();
  await event.save();

  await logActivity({
    userId: req.user._id,
    action: 'SOS Cancelled',
    description: `Safe Update notification processed for ${contacts.length} contact(s).`,
    status: 'Success',
    isDemo: event.isDemo,
  });

  return sendSuccess(res, { event, updateResults }, 'Safe Update notification processed.');
});

export const testSms = asyncHandler(async (req, res) => {
  const { contactId, dryRun = true } = req.body || {};
  const providerStatus = getSmsProviderStatus();

  const contact = contactId
    ? await EmergencyContact.findOne({ _id: contactId, userId: req.user._id })
    : await EmergencyContact.findOne({ userId: req.user._id }).sort({ isPrimary: -1 });

  if (!contact) {
    return sendError(res, 'Please add at least one emergency contact before testing SMS.', 400);
  }

  const testBody = `[KAVACH SAFE TEST] ${formatEmergencySmsText({
    userName: req.user.name,
    googleMapsUrl: 'https://www.google.com/maps?q=28.6139,77.2090',
  })}`;

  const result = await sendSmsMessage({
    to: contact.phone,
    body: testBody,
    authorized: Boolean(req.user.preferences?.smsAlertsAuthorized),
    isTestSimulation: Boolean(dryRun),
  });

  await logActivity({
    userId: req.user._id,
    action: 'SOS Activation',
    description: `Safe Test SMS (${dryRun ? 'Dry-Run' : 'Live Provider'}) to ${contact.name}: ${result.status}.`,
    status: result.status === 'Failed' ? 'Failed' : 'Info',
  });

  return sendSuccess(
    res,
    {
      result,
      contact: { name: contact.name, phone: contact.phone },
      previewMessage: testBody,
      providerStatus,
    },
    'Test SMS processed.'
  );
});

export const logCallAction = asyncHandler(async (req, res) => {
  const { targetLabel, phone, eventId } = req.body || {};
  if (eventId) {
    await EmergencyEvent.findOneAndUpdate(
      { _id: eventId, userId: req.user._id },
      { $set: { callInitiatedTo: `${targetLabel || 'Contact'} (${phone || ''})` } }
    );
  }

  await logActivity({
    userId: req.user._id,
    action: 'SOS Activation',
    description: `User initiated one-tap call action to ${targetLabel || 'Emergency Contact'} (${phone || ''}).`,
    status: 'Info',
  });

  return sendSuccess(res, {}, 'Call initiation recorded.');
});

export const getEmergencyHistory = asyncHandler(async (req, res) => {
  const history = await EmergencyEvent.find({ userId: req.user._id })
    .sort({ activatedAt: -1 })
    .limit(30);
  return sendSuccess(res, { history, smsProvider: getSmsProviderStatus() });
});
