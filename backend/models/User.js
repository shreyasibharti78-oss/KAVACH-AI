import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    profileImage: {
      type: String,
      default: '',
    },
    voicePhrase: {
      type: String,
      default: 'KAVACH HELP ME',
      trim: true,
      maxlength: 80,
    },
    sosConfirmBeforeTrigger: {
      type: Boolean,
      default: true,
    },
    sosCountdownSeconds: {
      type: Number,
      default: 5,
      min: 0,
      max: 15,
    },
    sosPreventAccidental: {
      type: Boolean,
      default: true,
    },
    stopLocationOnCancel: {
      type: Boolean,
      default: true,
    },
    selectedEmergencyContactIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EmergencyContact',
      },
    ],
    preferredPoliceStation: {
      placeId: { type: String, default: '' },
      name: { type: String, default: '' },
      address: { type: String, default: '' },
      phone: { type: String, default: '' },
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
      mapsUrl: { type: String, default: '' },
    },
    preferences: {
      emailAlerts: { type: Boolean, default: true },
      smsAlertsAuthorized: { type: Boolean, default: false },
      pushAlerts: { type: Boolean, default: false },
      soundAlerts: { type: Boolean, default: true },
      micConsent: { type: Boolean, default: false },
      locationConsent: { type: Boolean, default: false },
      demoMode: { type: Boolean, default: false },
      shareAnalytics: { type: Boolean, default: false },
    },
    pushSubscription: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model('User', userSchema);
