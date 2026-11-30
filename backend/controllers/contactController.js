import EmergencyContact from '../models/EmergencyContact.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { logActivity } from '../utils/activityLogger.js';

export const createContact = asyncHandler(async (req, res) => {
  const { name, phone, email, relationship, isPrimary } = req.body;

  if (!name || !phone || !email || !relationship) {
    return sendError(res, 'Name, phone number, email address, and relationship are required.', 400);
  }

  const count = await EmergencyContact.countDocuments({ userId: req.user._id });
  if (count >= 5) {
    return sendError(res, 'Maximum of 5 trusted emergency contacts allowed.', 400);
  }

  const normalizedEmail = email.toLowerCase().trim();
  const normalizedPhone = phone.trim();

  const duplicate = await EmergencyContact.findOne({
    userId: req.user._id,
    $or: [{ email: normalizedEmail }, { phone: normalizedPhone }],
  });

  if (duplicate) {
    return sendError(res, 'A trusted contact with this email or phone number already exists.', 409);
  }

  if (isPrimary) {
    await EmergencyContact.updateMany({ userId: req.user._id }, { $set: { isPrimary: false } });
  }

  const contact = await EmergencyContact.create({
    userId: req.user._id,
    name: name.trim(),
    phone: normalizedPhone,
    email: normalizedEmail,
    relationship: relationship.trim(),
    isPrimary: Boolean(isPrimary) || count === 0,
    isVerified: false,
  });

  await logActivity({
    userId: req.user._id,
    action: 'Contact Management',
    description: `Added trusted contact ${contact.name} (${contact.relationship}).`,
    status: 'Success',
  });

  return sendSuccess(res, { contact }, 'Emergency contact added successfully.', 201);
});

export const getContacts = asyncHandler(async (req, res) => {
  const contacts = await EmergencyContact.find({ userId: req.user._id }).sort({
    isPrimary: -1,
    createdAt: 1,
  });
  return sendSuccess(res, { contacts });
});

export const updateContact = asyncHandler(async (req, res) => {
  const { name, phone, email, relationship, isPrimary, isVerified } = req.body;
  const contact = await EmergencyContact.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!contact) return sendError(res, 'Emergency contact not found.', 404);

  if (email || phone) {
    const duplicate = await EmergencyContact.findOne({
      userId: req.user._id,
      _id: { $ne: contact._id },
      $or: [
        ...(email ? [{ email: email.toLowerCase().trim() }] : []),
        ...(phone ? [{ phone: phone.trim() }] : []),
      ],
    });
    if (duplicate) {
      return sendError(res, 'Another contact already uses that email or phone number.', 409);
    }
  }

  if (isPrimary === true) {
    await EmergencyContact.updateMany(
      { userId: req.user._id, _id: { $ne: contact._id } },
      { $set: { isPrimary: false } }
    );
    contact.isPrimary = true;
  } else if (isPrimary === false) {
    contact.isPrimary = false;
  }

  if (name) contact.name = name.trim();
  if (phone) contact.phone = phone.trim();
  if (email) contact.email = email.toLowerCase().trim();
  if (relationship) contact.relationship = relationship.trim();
  if (typeof isVerified === 'boolean') contact.isVerified = isVerified;

  await contact.save();

  await logActivity({
    userId: req.user._id,
    action: 'Contact Management',
    description: `Updated emergency contact ${contact.name}.`,
    status: 'Success',
  });

  return sendSuccess(res, { contact }, 'Emergency contact updated.');
});

export const deleteContact = asyncHandler(async (req, res) => {
  const contact = await EmergencyContact.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!contact) return sendError(res, 'Emergency contact not found.', 404);

  await logActivity({
    userId: req.user._id,
    action: 'Contact Management',
    description: `Removed emergency contact ${contact.name}.`,
    status: 'Info',
  });

  return sendSuccess(res, {}, 'Emergency contact removed.');
});
