import mongoose from 'mongoose';

const consentHistorySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const consentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    imageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProtectedImage',
      required: true,
    },
    requestingOrganization: {
      type: String,
      required: true,
      trim: true,
    },
    platform: {
      type: String,
      default: 'Web Platform',
      trim: true,
    },
    purpose: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Revoked', 'Expired'],
      default: 'Pending',
    },
    expirationDate: {
      type: Date,
      default: () => new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    },
    takedownRequested: {
      type: Boolean,
      default: false,
    },
    takedownStatus: {
      type: String,
      enum: ['None', 'Submitted', 'In Review', 'Not Supported Externally'],
      default: 'None',
    },
    takedownReferenceUrl: {
      type: String,
      default: '',
    },
    history: {
      type: [consentHistorySchema],
      default: [],
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Consent', consentSchema);
