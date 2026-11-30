import ProtectedImage from '../models/ProtectedImage.js';
import ImageMatch from '../models/ImageMatch.js';
import Consent from '../models/Consent.js';
import EmergencyContact from '../models/EmergencyContact.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { chatWithKavachAI, chatWithKavachSafetyAI } from '../services/geminiService.js';

export const chatWithAI = asyncHandler(async (req, res) => {
  const { message, history = [] } = req.body;
  if (!message || !message.trim()) {
    return sendError(res, 'Message is required.', 400);
  }

  const userId = req.user._id;
  const demoMode = Boolean(req.user.preferences?.demoMode);
  const filter = demoMode ? { userId } : { userId, isDemo: false };

  const [protectedImagesCount, matchesCount, pendingConsentsCount, contactsCount] = await Promise.all([
    ProtectedImage.countDocuments(filter),
    ImageMatch.countDocuments(filter),
    Consent.countDocuments({ ...filter, status: 'Pending' }),
    EmergencyContact.countDocuments({ userId }),
  ]);

  const result = await chatWithKavachAI({
    message: message.trim(),
    history,
    userContext: {
      name: req.user.name,
      protectedImagesCount,
      matchesCount,
      pendingConsentsCount,
      contactsCount,
      demoMode,
      voicePhrase: req.user.voicePhrase,
    },
  });

  return sendSuccess(res, result, 'KAVACH AI response generated.');
});

export const safetyChatWithAI = asyncHandler(async (req, res) => {
  const { message, history = [] } = req.body;
  if (!message || !message.trim()) {
    return sendError(res, 'Message is required.', 400);
  }

  const contactsCount = await EmergencyContact.countDocuments({ userId: req.user._id });
  const result = await chatWithKavachSafetyAI({
    message: message.trim(),
    history,
    userContext: {
      name: req.user.name,
      voicePhrase: req.user.voicePhrase,
      contactsCount,
      smsAuthorized: Boolean(req.user.preferences?.smsAlertsAuthorized),
      preferredPolice: req.user.preferredPoliceStation?.name || '',
    },
  });

  return sendSuccess(res, result, 'KAVACH SAFETY AI response generated.');
});
