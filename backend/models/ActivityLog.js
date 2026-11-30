import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'Login',
        'Register',
        'Image Upload',
        'Image Scan',
        'Image Deleted',
        'Permission Approved',
        'Permission Rejected',
        'Permission Revoked',
        'Permission Requested',
        'SOS Activation',
        'SOS Cancelled',
        'Location Sharing',
        'Contact Management',
        'Monitoring',
        'Account Settings',
      ],
    },
    description: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['Success', 'Warning', 'Alert', 'Info', 'Failed'],
      default: 'Success',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('ActivityLog', activityLogSchema);
