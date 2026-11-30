import mongoose from 'mongoose';

const deliveryResultSchema = new mongoose.Schema(
  {
    contactName: String,
    email: String,
    phone: String,
    channel: { type: String, enum: ['email', 'socket', 'push', 'sms', 'demo'] },
    status: {
      type: String,
      enum: ['Sent', 'Queued', 'Not Configured', 'Not Authorized', 'Failed', 'Simulated'],
    },
    provider: { type: String, default: '' },
    providerSid: { type: String, default: '' },
    detail: String,
  },
  { _id: false }
);

const emergencyEventSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requestId: {
      type: String,
      default: '',
      index: true,
    },
    activationType: {
      type: String,
      enum: ['voice', 'manual', 'demo', 'test'],
      required: true,
    },
    phraseDetected: {
      type: String,
      default: '',
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    locationAccuracy: {
      type: Number,
      default: null,
    },
    googleMapsUrl: {
      type: String,
      default: '',
    },
    alertMessage: {
      type: String,
      default: '',
    },
    alertStatus: {
      type: String,
      enum: [
        'SOS Ready',
        'Listening',
        'Pending Countdown',
        'Emergency Activated',
        'Alert Sent',
        'Location Unavailable',
        'Cancelled',
        'Cancelled Before Dispatch',
        'Safe Update Sent',
        'Safe Test',
        'Demo Simulated',
      ],
      default: 'Emergency Activated',
    },
    selectedContactIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EmergencyContact',
      },
    ],
    callInitiatedTo: {
      type: String,
      default: '',
    },
    safeUpdateSentAt: {
      type: Date,
      default: null,
    },
    cancellationNote: {
      type: String,
      default: '',
    },
    deliveryResults: {
      type: [deliveryResultSchema],
      default: [],
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    activatedAt: {
      type: Date,
      default: Date.now,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('EmergencyEvent', emergencyEventSchema);
