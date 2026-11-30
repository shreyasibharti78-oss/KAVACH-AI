import mongoose from 'mongoose';

const locationShareSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    isSharing: {
      type: Boolean,
      default: false,
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    accuracy: {
      type: Number,
      default: null,
    },
    googleMapsUrl: {
      type: String,
      default: '',
    },
    emergencyEventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmergencyEvent',
      default: null,
    },
    sharedWithContactIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EmergencyContact',
      },
    ],
    durationMinutes: {
      type: Number,
      default: 30,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    triggeredBySOS: {
      type: Boolean,
      default: false,
    },
    lastUpdatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('LocationShare', locationShareSchema);
