import mongoose from 'mongoose';

const monitoringSourceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    platform: {
      type: String,
      enum: ['Instagram', 'Facebook', 'X', 'Public websites', 'Other supported sources'],
      required: true,
    },
    sourceName: {
      type: String,
      required: true,
      trim: true,
    },
    sourceUrl: {
      type: String,
      default: '',
      trim: true,
    },
    imageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProtectedImage',
      default: null,
    },
    status: {
      type: String,
      enum: ['Active', 'Paused', 'Pending', 'Error'],
      default: 'Pending',
    },
    integrationAvailable: {
      type: Boolean,
      default: false,
    },
    integrationNote: {
      type: String,
      default: '',
    },
    lastScanAt: {
      type: Date,
      default: null,
    },
    matchesCount: {
      type: Number,
      default: 0,
    },
    alertsCount: {
      type: Number,
      default: 0,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    timeline: [
      {
        event: String,
        status: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('MonitoringSource', monitoringSourceSchema);
