import crypto from 'crypto';
import ProtectedImage from '../models/ProtectedImage.js';
import ImageMatch from '../models/ImageMatch.js';
import Consent from '../models/Consent.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { computePerceptualSignature, evaluateSimilarity } from '../services/imageHashService.js';
import { storeImageBuffer, deleteStoredImage } from '../services/cloudinaryService.js';
import { analyzeProtectedImage, explainImageMatch } from '../services/geminiService.js';
import { logActivity, createAndEmitNotification } from '../utils/activityLogger.js';

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    return sendError(res, 'Please select an image file (JPG, JPEG, PNG, or WEBP).', 400);
  }

  const { buffer, originalname, mimetype, size } = req.file;
  const title = (req.body.title || originalname || 'Protected Photograph').trim();

  // 1. Compute perceptual hash & visual embedding
  const { imageHash, embeddingVector, dimensions } = await computePerceptualSignature(buffer);

  // 2. Store image securely (Cloudinary or local fallback)
  const { imageUrl, cloudinaryPublicId, storageProvider } = await storeImageBuffer(
    buffer,
    originalname,
    mimetype
  );

  // 3. AI visual fingerprint analysis (Gemini or local heuristic)
  const aiAnalysis = await analyzeProtectedImage(buffer, mimetype, imageHash, dimensions);

  const embeddingReference = `kavach-vec-${crypto.randomBytes(6).toString('hex')}`;

  // 4. Save ProtectedImage document
  const protectedImage = await ProtectedImage.create({
    userId: req.user._id,
    title,
    imageUrl,
    cloudinaryPublicId,
    originalFilename: originalname,
    mimeType: mimetype,
    fileSize: size,
    imageHash,
    embeddingReference,
    embeddingVector,
    scanStatus: 'Protected',
    lastScannedAt: new Date(),
    aiAnalysis,
    isDemo: false,
    uploadDate: new Date(),
  });

  // 5. Compare against other real indexed images in this user's vault
  const otherImages = await ProtectedImage.find({
    userId: req.user._id,
    _id: { $ne: protectedImage._id },
    isDemo: false,
  });

  const createdMatches = [];
  for (const candidate of otherImages) {
    const { score, detectionStatus } = evaluateSimilarity(protectedImage, candidate);
    if (score >= 60) {
      const explanation = await explainImageMatch({
        score,
        detectionStatus,
        platform: 'KAVACH Protected Vault Index',
        sourceUrl: candidate.imageUrl,
      });

      const match = await ImageMatch.create({
        userId: req.user._id,
        imageId: protectedImage._id,
        matchedImageUrl: candidate.imageUrl,
        sourceUrl: candidate.imageUrl,
        platform: 'KAVACH Vault Index (Duplicate / Variant Check)',
        similarityScore: score,
        detectionStatus,
        aiExplanation: explanation.aiExplanation,
        possibleModifications: explanation.possibleModifications,
        isDemo: false,
        detectedAt: new Date(),
      });
      createdMatches.push(match);
    }
  }

  if (createdMatches.length > 0) {
    protectedImage.scanStatus = 'Matches Found';
    await protectedImage.save();
  }

  const io = req.app.get('io');
  await logActivity({
    userId: req.user._id,
    action: 'Image Upload',
    description: `Uploaded "${title}" (dHash: ${imageHash}, storage: ${storageProvider}).`,
    status: 'Success',
  });

  if (createdMatches.length > 0) {
    await createAndEmitNotification(io, {
      userId: req.user._id,
      title: 'Similar Image Detected in Index',
      message: `"${title}" matched ${createdMatches.length} indexed image(s) with up to ${createdMatches[0].similarityScore}% visual similarity.`,
      category: 'Image Match Detected',
      metadata: { imageId: protectedImage._id },
    });
  }

  return sendSuccess(
    res,
    {
      image: protectedImage,
      matchesFound: createdMatches.length,
      storageProvider,
    },
    'Image uploaded, hashed, and analyzed successfully.',
    201
  );
});

export const getImages = asyncHandler(async (req, res) => {
  const demoMode = Boolean(req.user.preferences?.demoMode);
  const filter = demoMode ? { userId: req.user._id } : { userId: req.user._id, isDemo: false };

  const images = await ProtectedImage.find(filter)
    .select('-embeddingVector')
    .sort({ uploadDate: -1 });

  return sendSuccess(res, { images, demoMode });
});

export const deleteImage = asyncHandler(async (req, res) => {
  const image = await ProtectedImage.findOne({ _id: req.params.id, userId: req.user._id });
  if (!image) {
    return sendError(res, 'Protected image not found.', 404);
  }

  if (!image.isDemo) {
    await deleteStoredImage({
      imageUrl: image.imageUrl,
      cloudinaryPublicId: image.cloudinaryPublicId,
    });
  }

  await Promise.all([
    ImageMatch.deleteMany({ imageId: image._id, userId: req.user._id }),
    Consent.deleteMany({ imageId: image._id, userId: req.user._id }),
    ProtectedImage.deleteOne({ _id: image._id }),
  ]);

  await logActivity({
    userId: req.user._id,
    action: 'Image Deleted',
    description: `Removed protected image "${image.title}" and its associated index metadata.`,
    status: 'Info',
  });

  return sendSuccess(res, {}, 'Protected image deleted successfully.');
});

export const scanImage = asyncHandler(async (req, res) => {
  const image = await ProtectedImage.findOne({ _id: req.params.id, userId: req.user._id });
  if (!image) {
    return sendError(res, 'Protected image not found.', 404);
  }

  const { sourceUrl } = req.body || {};
  const io = req.app.get('io');
  const newMatches = [];

  // Optional: scan against a user-submitted direct image URL
  if (sourceUrl && typeof sourceUrl === 'string' && sourceUrl.trim().startsWith('http')) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(sourceUrl.trim(), { signal: controller.signal });
      clearTimeout(timeout);

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.startsWith('image/')) {
        return sendError(
          res,
          'Submitted URL did not return a direct image (JPG/PNG/WEBP). Provide a direct image URL to compare.',
          400
        );
      }

      const arrayBuffer = await response.arrayBuffer();
      const remoteBuffer = Buffer.from(arrayBuffer);
      const remoteSig = await computePerceptualSignature(remoteBuffer);
      const { score, detectionStatus } = evaluateSimilarity(image, remoteSig);
      const explanation = await explainImageMatch({
        score,
        detectionStatus,
        platform: 'User-Submitted URL',
        sourceUrl: sourceUrl.trim(),
      });

      const match = await ImageMatch.create({
        userId: req.user._id,
        imageId: image._id,
        matchedImageUrl: sourceUrl.trim(),
        sourceUrl: sourceUrl.trim(),
        platform: 'User-Submitted URL',
        similarityScore: score,
        detectionStatus,
        aiExplanation: explanation.aiExplanation,
        possibleModifications: explanation.possibleModifications,
        isDemo: false,
        detectedAt: new Date(),
      });
      newMatches.push(match);
    } catch (err) {
      return sendError(res, `Failed to fetch submitted image URL: ${err.message}`, 400);
    }
  }

  // Also scan against indexed vault images
  const indexedCandidates = await ProtectedImage.find({
    userId: req.user._id,
    _id: { $ne: image._id },
    isDemo: false,
  });

  for (const candidate of indexedCandidates) {
    const existing = await ImageMatch.findOne({
      userId: req.user._id,
      imageId: image._id,
      sourceUrl: candidate.imageUrl,
    });
    if (existing) continue;

    const { score, detectionStatus } = evaluateSimilarity(image, candidate);
    if (score >= 60) {
      const explanation = await explainImageMatch({
        score,
        detectionStatus,
        platform: 'Authorized Vault Index',
        sourceUrl: candidate.imageUrl,
      });

      const match = await ImageMatch.create({
        userId: req.user._id,
        imageId: image._id,
        matchedImageUrl: candidate.imageUrl,
        sourceUrl: candidate.imageUrl,
        platform: 'Authorized Vault Index',
        similarityScore: score,
        detectionStatus,
        aiExplanation: explanation.aiExplanation,
        possibleModifications: explanation.possibleModifications,
        isDemo: false,
        detectedAt: new Date(),
      });
      newMatches.push(match);
    }
  }

  const totalMatches = await ImageMatch.countDocuments({
    userId: req.user._id,
    imageId: image._id,
    isDemo: image.isDemo,
  });

  image.lastScannedAt = new Date();
  image.scanStatus = totalMatches > 0 ? 'Matches Found' : 'Protected';
  await image.save();

  await logActivity({
    userId: req.user._id,
    action: 'Image Scan',
    description: `Scanned "${image.title}"${sourceUrl ? ` against ${sourceUrl}` : ' against authorized index'}. New matches: ${newMatches.length}.`,
    status: newMatches.length > 0 ? 'Warning' : 'Success',
  });

  await createAndEmitNotification(io, {
    userId: req.user._id,
    title: newMatches.length > 0 ? 'Image Match Detected' : 'Image Scan Completed',
    message:
      newMatches.length > 0
        ? `Scan of "${image.title}" recorded ${newMatches.length} similarity match(es).`
        : `Scan of "${image.title}" completed across authorized index with no new similarity matches.`,
    category: newMatches.length > 0 ? 'Image Match Detected' : 'Image Scan Completed',
    metadata: { imageId: image._id },
  });

  return sendSuccess(res, {
    image,
    newMatches,
    totalMatches,
  }, 'Image scan completed.');
});

export const getMatches = asyncHandler(async (req, res) => {
  const demoMode = Boolean(req.user.preferences?.demoMode);
  const filter = demoMode ? { userId: req.user._id } : { userId: req.user._id, isDemo: false };

  const matches = await ImageMatch.find(filter)
    .populate('imageId', 'title imageUrl imageHash')
    .sort({ detectedAt: -1 });

  return sendSuccess(res, { matches, demoMode });
});

export const getMatchById = asyncHandler(async (req, res) => {
  const match = await ImageMatch.findOne({
    _id: req.params.id,
    userId: req.user._id,
  }).populate('imageId', 'title imageUrl imageHash');

  if (!match) return sendError(res, 'Match record not found.', 404);
  return sendSuccess(res, { match });
});
