import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { logActivity } from '../utils/activityLogger.js';
import { ensureDemoDataForUser, clearDemoDataForUser } from '../services/demoService.js';

const signToken = (userId) => {
  const secret = process.env.JWT_SECRET || 'kavach_dev_jwt_secret_2026';
  return jwt.sign({ id: userId }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  profileImage: user.profileImage,
  voicePhrase: user.voicePhrase,
  sosConfirmBeforeTrigger: user.sosConfirmBeforeTrigger,
  sosCountdownSeconds: user.sosCountdownSeconds ?? 5,
  sosPreventAccidental: user.sosPreventAccidental ?? true,
  stopLocationOnCancel: user.stopLocationOnCancel ?? true,
  selectedEmergencyContactIds: user.selectedEmergencyContactIds || [],
  preferredPoliceStation: user.preferredPoliceStation || null,
  preferences: user.preferences,
  createdAt: user.createdAt,
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;

  if (!name || !email || !password) {
    return sendError(res, 'Full name, email, and password are required.', 400);
  }
  if (password.length < 6) {
    return sendError(res, 'Password must be at least 6 characters long.', 400);
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return sendError(res, 'Passwords do not match.', 400);
  }

  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    return sendError(res, 'An account with this email already exists.', 409);
  }

  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password,
  });

  await logActivity({
    userId: user._id,
    action: 'Register',
    description: 'New KAVACH user account registered.',
    status: 'Success',
  });

  const token = signToken(user._id);
  return sendSuccess(
    res,
    { token, user: sanitizeUser(user) },
    'Registration successful.',
    201
  );
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return sendError(res, 'Email and password are required.', 400);
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return sendError(res, 'Invalid email or password.', 401);
  }

  await logActivity({
    userId: user._id,
    action: 'Login',
    description: `User signed in (${req.ip || 'local session'}).`,
    status: 'Success',
  });

  const token = signToken(user._id);
  return sendSuccess(res, { token, user: sanitizeUser(user) }, 'Login successful.');
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: sanitizeUser(req.user) }, 'Profile retrieved.');
});

export const updateProfile = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    profileImage,
    voicePhrase,
    sosConfirmBeforeTrigger,
    sosCountdownSeconds,
    sosPreventAccidental,
    stopLocationOnCancel,
    selectedEmergencyContactIds,
    preferences,
  } = req.body;
  const user = await User.findById(req.user._id);

  if (!user) return sendError(res, 'User not found.', 404);

  if (name) user.name = name.trim();
  if (email && email.toLowerCase().trim() !== user.email) {
    const taken = await User.findOne({ email: email.toLowerCase().trim() });
    if (taken) return sendError(res, 'Email is already in use.', 409);
    user.email = email.toLowerCase().trim();
  }
  if (profileImage !== undefined) user.profileImage = profileImage;
  if (voicePhrase !== undefined && voicePhrase.trim().length >= 3) {
    user.voicePhrase = voicePhrase.trim().toUpperCase();
  }
  if (typeof sosConfirmBeforeTrigger === 'boolean') {
    user.sosConfirmBeforeTrigger = sosConfirmBeforeTrigger;
  }
  if (typeof sosCountdownSeconds === 'number' && sosCountdownSeconds >= 0 && sosCountdownSeconds <= 15) {
    user.sosCountdownSeconds = sosCountdownSeconds;
  }
  if (typeof sosPreventAccidental === 'boolean') {
    user.sosPreventAccidental = sosPreventAccidental;
  }
  if (typeof stopLocationOnCancel === 'boolean') {
    user.stopLocationOnCancel = stopLocationOnCancel;
  }
  if (Array.isArray(selectedEmergencyContactIds)) {
    user.selectedEmergencyContactIds = selectedEmergencyContactIds;
  }

  let demoToggled = null;
  if (preferences && typeof preferences === 'object') {
    if (
      typeof preferences.demoMode === 'boolean' &&
      preferences.demoMode !== user.preferences.demoMode
    ) {
      demoToggled = preferences.demoMode;
    }
    user.preferences = {
      ...user.preferences.toObject(),
      ...preferences,
    };
  }

  await user.save();

  if (demoToggled === true) {
    await ensureDemoDataForUser(user._id);
  } else if (demoToggled === false) {
    await clearDemoDataForUser(user._id);
  }

  await logActivity({
    userId: user._id,
    action: 'Account Settings',
    description: 'Updated profile or safety preferences.',
    status: 'Success',
  });

  return sendSuccess(res, { user: sanitizeUser(user) }, 'Profile updated successfully.');
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    return sendError(res, 'Valid current password and new password (min 6 chars) are required.', 400);
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    return sendError(res, 'Current password is incorrect.', 400);
  }

  user.password = newPassword;
  await user.save();

  await logActivity({
    userId: user._id,
    action: 'Account Settings',
    description: 'Account password changed.',
    status: 'Success',
  });

  return sendSuccess(res, {}, 'Password updated successfully.');
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) return sendError(res, 'Email is required.', 400);

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (user) {
    const rawToken = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
  }

  // Always respond identically to avoid account enumeration
  return sendSuccess(
    res,
    {
      smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
    },
    'If an account exists for that email, a password reset instruction has been prepared (requires SMTP configuration in production).'
  );
});

export const deleteAccount = asyncHandler(async (req, res) => {
  await User.findByIdAndDelete(req.user._id);
  return sendSuccess(res, {}, 'Account deleted permanently.');
});
