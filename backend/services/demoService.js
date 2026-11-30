import ProtectedImage from '../models/ProtectedImage.js';
import ImageMatch from '../models/ImageMatch.js';
import Consent from '../models/Consent.js';
import MonitoringSource from '../models/MonitoringSource.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';

/**
 * Seed clearly labeled Demo Mode records for a user if not already present.
 * All demo records carry `isDemo: true` so they are never mixed with verified real detections.
 */
export const ensureDemoDataForUser = async (userId) => {
  const existingDemoMatches = await ImageMatch.countDocuments({ userId, isDemo: true });
  const existingDemoConsents = await Consent.countDocuments({ userId, isDemo: true });

  // Ensure user has at least one protected image (or create a demo reference image)
  let images = await ProtectedImage.find({ userId }).sort({ createdAt: -1 }).limit(3);
  if (images.length === 0) {
    const demoSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#080D19"/><stop offset="100%" stop-color="#141F32"/></linearGradient></defs><rect width="240" height="240" fill="url(#g)"/><circle cx="120" cy="92" r="38" fill="#00E5A8" fill-opacity="0.22" stroke="#00E5A8" stroke-width="2.5"/><path d="M56 204c8-36 32-56 64-56s56 20 64 56" fill="#00B8FF" fill-opacity="0.18" stroke="#00B8FF" stroke-width="2.5"/><text x="120" y="226" text-anchor="middle" fill="#94A3B8" font-family="sans-serif" font-size="11">KAVACH SAMPLE DATA</text></svg>`
    )}`;
    const demoImage = await ProtectedImage.create({
      userId,
      title: 'Sample Portrait Reference',
      imageUrl: demoSvg,
      originalFilename: 'sample-portrait.jpg',
      mimeType: 'image/jpeg',
      fileSize: 184320,
      imageHash: 'a4c8e2f19b34d012',
      embeddingReference: 'sample-emb-001',
      scanStatus: 'Matches Found',
      lastScannedAt: new Date(),
      aiAnalysis: {
        summary: 'SAMPLE DATA: Reference portrait illustrating perceptual hash fingerprinting and visual similarity scoring.',
        visualFeatures: ['Sample facial framing', 'Balanced studio lighting', '64-bit dHash: a4c8e2f19b34d012'],
        modificationNotes: 'KAVACH Preview Sample Data record. Upload your own image for real perceptual hashing.',
        provider: 'kavach-preview',
      },
      isDemo: true,
    });
    images = [demoImage];
  }

  const targetImage = images[0];

  if (existingDemoMatches === 0) {
    await ImageMatch.insertMany([
      {
        userId,
        imageId: targetImage._id,
        matchedImageUrl: targetImage.imageUrl,
        sourceUrl: 'https://sample-gallery.kavach.local/posts/88412',
        platform: 'Public websites (Sample Index)',
        similarityScore: 93.4,
        detectionStatus: 'High Similarity',
        aiExplanation:
          'SAMPLE DATA: High perceptual hash alignment (93.4%) detected against a sample indexed dataset item. Similarity scores are analytical indicators and do not prove unauthorized use.',
        possibleModifications: 'Minor JPEG re-compression and 10% edge crop.',
        isDemo: true,
        detectedAt: new Date(Date.now() - 1000 * 60 * 45),
      },
      {
        userId,
        imageId: targetImage._id,
        matchedImageUrl: targetImage.imageUrl,
        sourceUrl: 'https://sample-social.kavach.local/media/51920',
        platform: 'Social Feed (Sample Data)',
        similarityScore: 76.2,
        detectionStatus: 'Medium Similarity',
        aiExplanation:
          'SAMPLE DATA: Moderate visual structure overlap (76.2%) with tonal filter variance.',
        possibleModifications: 'Warm color grading filter and resolution downscale.',
        isDemo: true,
        detectedAt: new Date(Date.now() - 1000 * 60 * 60 * 5),
      },
      {
        userId,
        imageId: targetImage._id,
        matchedImageUrl: targetImage.imageUrl,
        sourceUrl: 'https://sample-archive.kavach.local/img/1029',
        platform: 'Authorized Archive (Sample)',
        similarityScore: 54.0,
        detectionStatus: 'Low Similarity',
        aiExplanation:
          'SAMPLE DATA: Low visual similarity (54.0%) sharing similar background lighting only.',
        possibleModifications: 'Different composition with partial palette overlap.',
        isDemo: true,
        detectedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
      },
    ]);
  }

  if (existingDemoConsents === 0) {
    await Consent.insertMany([
      {
        userId,
        imageId: targetImage._id,
        requestingOrganization: 'Aegis Editorial Studio (Sample)',
        platform: 'Digital Magazine',
        purpose: 'Conference speaker profile feature article',
        status: 'Pending',
        expirationDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        history: [{ action: 'Requested', note: 'Sample permission request submitted for review.' }],
        isDemo: true,
      },
      {
        userId,
        imageId: targetImage._id,
        requestingOrganization: 'Veritas Tech Summit (Sample)',
        platform: 'Event Website',
        purpose: 'Speaker directory badge & schedule page',
        status: 'Approved',
        expirationDate: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000),
        history: [
          { action: 'Requested', note: 'Submitted for 2026 event.' },
          { action: 'Approved', note: 'Approved by KAVACH Guardian in KAVACH Preview.' },
        ],
        isDemo: true,
      },
    ]);
  }

  const existingDemoMonitoring = await MonitoringSource.countDocuments({ userId, isDemo: true });
  if (existingDemoMonitoring === 0) {
    await MonitoringSource.insertMany([
      {
        userId,
        platform: 'Public websites',
        sourceName: 'Sample Authorized Web Index',
        sourceUrl: 'https://sample-gallery.kavach.local',
        imageId: targetImage._id,
        status: 'Active',
        integrationAvailable: true,
        integrationNote: 'KAVACH Preview simulated index source.',
        lastScanAt: new Date(Date.now() - 1000 * 60 * 30),
        matchesCount: 2,
        alertsCount: 1,
        isDemo: true,
        timeline: [
          { event: 'Sample monitoring source added', status: 'Success', timestamp: new Date(Date.now() - 1000 * 60 * 120) },
          { event: 'Sample similarity index check completed', status: 'Warning', timestamp: new Date(Date.now() - 1000 * 60 * 30) },
        ],
      },
    ]);
  }

  const existingDemoNotif = await Notification.countDocuments({ userId, isDemo: true });
  if (existingDemoNotif === 0) {
    await Notification.create({
      userId,
      title: 'SAMPLE: High Similarity Match',
      message: 'KAVACH Preview loaded Sample Data for image matches and consent requests.',
      category: 'Image Match Detected',
      isDemo: true,
    });
  }

  await ActivityLog.create({
    userId,
    action: 'Account Settings',
    description: 'KAVACH Preview enabled with clearly labeled Sample Data.',
    status: 'Info',
    isDemo: true,
  });
};

export const clearDemoDataForUser = async (userId) => {
  await Promise.all([
    ProtectedImage.deleteMany({ userId, isDemo: true }),
    ImageMatch.deleteMany({ userId, isDemo: true }),
    Consent.deleteMany({ userId, isDemo: true }),
    MonitoringSource.deleteMany({ userId, isDemo: true }),
    Notification.deleteMany({ userId, isDemo: true }),
  ]);
};
