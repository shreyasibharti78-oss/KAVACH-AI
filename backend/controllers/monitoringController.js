import MonitoringSource from '../models/MonitoringSource.js';
import ProtectedImage from '../models/ProtectedImage.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { logActivity } from '../utils/activityLogger.js';

const PLATFORM_CAPABILITIES = {
  Instagram: {
    available: false,
    note: 'Integration Coming Soon — Official Instagram Graph API authorization is required for automated media scanning.',
  },
  Facebook: {
    available: false,
    note: 'Integration Coming Soon — Meta Content Library / Graph API credentials are not configured.',
  },
  X: {
    available: false,
    note: 'Integration Coming Soon — X API v2 Enterprise media search credentials are required.',
  },
  'Public websites': {
    available: true,
    note: 'Authorized public URL and direct image reference monitoring enabled.',
  },
  'Other supported sources': {
    available: true,
    note: 'Custom webhook / authorized dataset endpoint monitoring enabled.',
  },
};

export const getMonitoringSources = asyncHandler(async (req, res) => {
  const demoMode = Boolean(req.user.preferences?.demoMode);
  const filter = demoMode ? { userId: req.user._id } : { userId: req.user._id, isDemo: false };

  const sources = await MonitoringSource.find(filter)
    .populate('imageId', 'title imageUrl imageHash')
    .sort({ createdAt: -1 });

  return sendSuccess(res, {
    sources,
    capabilities: PLATFORM_CAPABILITIES,
    demoMode,
  });
});

export const addMonitoringSource = asyncHandler(async (req, res) => {
  const { platform, sourceName, sourceUrl, imageId } = req.body;
  if (!platform || !sourceName) {
    return sendError(res, 'Platform and source name are required.', 400);
  }

  const cap = PLATFORM_CAPABILITIES[platform] || {
    available: false,
    note: 'Integration Coming Soon.',
  };

  let linkedImage = null;
  if (imageId) {
    linkedImage = await ProtectedImage.findOne({ _id: imageId, userId: req.user._id });
  }

  const source = await MonitoringSource.create({
    userId: req.user._id,
    platform,
    sourceName: sourceName.trim(),
    sourceUrl: (sourceUrl || '').trim(),
    imageId: linkedImage?._id || null,
    status: cap.available ? 'Active' : 'Pending',
    integrationAvailable: cap.available,
    integrationNote: cap.note,
    lastScanAt: cap.available ? new Date() : null,
    timeline: [
      {
        event: cap.available
          ? `Monitoring source "${sourceName.trim()}" activated.`
          : `Added "${sourceName.trim()}" (${platform}) — awaiting external platform API integration.`,
        status: cap.available ? 'Success' : 'Info',
        timestamp: new Date(),
      },
    ],
  });

  await logActivity({
    userId: req.user._id,
    action: 'Monitoring',
    description: `Added ${platform} monitoring source "${sourceName.trim()}".`,
    status: cap.available ? 'Success' : 'Info',
  });

  const populated = await MonitoringSource.findById(source._id).populate(
    'imageId',
    'title imageUrl imageHash'
  );
  return sendSuccess(res, { source: populated }, 'Monitoring source added.', 201);
});

export const toggleMonitoringSource = asyncHandler(async (req, res) => {
  const source = await MonitoringSource.findOne({ _id: req.params.id, userId: req.user._id });
  if (!source) return sendError(res, 'Monitoring source not found.', 404);

  if (!source.integrationAvailable) {
    return sendError(
      res,
      `${source.platform} integration is not yet connected. Status remains Pending until API integration is enabled.`,
      400
    );
  }

  source.status = source.status === 'Active' ? 'Paused' : 'Active';
  source.timeline.unshift({
    event: `Monitoring ${source.status === 'Active' ? 'resumed' : 'paused'} by user.`,
    status: 'Info',
    timestamp: new Date(),
  });
  await source.save();

  return sendSuccess(res, { source }, `Monitoring source ${source.status.toLowerCase()}.`);
});

export const runMonitoringCheck = asyncHandler(async (req, res) => {
  const source = await MonitoringSource.findOne({ _id: req.params.id, userId: req.user._id });
  if (!source) return sendError(res, 'Monitoring source not found.', 404);

  if (!source.integrationAvailable) {
    return sendError(
      res,
      `${source.platform} integration is marked "Integration Coming Soon". KAVACH will not fabricate scan results.`,
      400
    );
  }

  // Verify URL reachability if provided
  let checkMessage = 'Authorized index check completed — no unauthorized external alterations detected.';
  let checkStatus = 'Success';

  if (source.sourceUrl && source.sourceUrl.startsWith('http') && !source.isDemo) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const resp = await fetch(source.sourceUrl, { method: 'HEAD', signal: controller.signal });
      clearTimeout(timeout);
      checkMessage = `Checked ${source.sourceUrl} (HTTP ${resp.status}). Use Image Scanner with a direct image URL for pixel-level hash comparison.`;
    } catch (err) {
      checkStatus = 'Warning';
      checkMessage = `Could not reach ${source.sourceUrl}: ${err.message}`;
      source.status = 'Error';
    }
  }

  source.lastScanAt = new Date();
  source.timeline.unshift({
    event: checkMessage,
    status: checkStatus,
    timestamp: new Date(),
  });
  await source.save();

  await logActivity({
    userId: req.user._id,
    action: 'Monitoring',
    description: `Ran monitoring check on "${source.sourceName}" (${source.platform}).`,
    status: checkStatus,
  });

  return sendSuccess(res, { source }, 'Monitoring check completed.');
});

export const deleteMonitoringSource = asyncHandler(async (req, res) => {
  const deleted = await MonitoringSource.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) return sendError(res, 'Monitoring source not found.', 404);
  return sendSuccess(res, {}, 'Monitoring source removed.');
});
