import mongoose from 'mongoose';

const imageMatchSchema = new mongoose.Schema(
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
      index: true,
    },
    matchedImageUrl: {
      type: String,
      default: '',
    },
    sourceUrl: {
      type: String,
      default: '',
    },
    platform: {
      type: String,
      default: 'Authorized Dataset',
    },
    similarityScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    detectionStatus: {
      type: String,
      enum: ['High Similarity', 'Medium Similarity', 'Low Similarity'],
      required: true,
    },
    aiExplanation: {
      type: String,
      default: '',
    },
    possibleModifications: {
      type: String,
      default: '',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    detectedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('ImageMatch', imageMatchSchema);
