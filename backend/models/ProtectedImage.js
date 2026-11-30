import mongoose from 'mongoose';

const protectedImageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: 'Protected Photograph',
      trim: true,
    },
    imageUrl: {
      type: String,
      required: true,
    },
    cloudinaryPublicId: {
      type: String,
      default: '',
    },
    originalFilename: {
      type: String,
      default: 'image.jpg',
    },
    mimeType: {
      type: String,
      default: 'image/jpeg',
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    imageHash: {
      type: String,
      required: true,
      index: true,
    },
    embeddingReference: {
      type: String,
      default: '',
    },
    embeddingVector: {
      type: [Number],
      default: [],
    },
    scanStatus: {
      type: String,
      enum: ['Pending', 'Scanning', 'Protected', 'Matches Found', 'Error'],
      default: 'Pending',
    },
    lastScannedAt: {
      type: Date,
      default: null,
    },
    aiAnalysis: {
      summary: { type: String, default: '' },
      visualFeatures: { type: [String], default: [] },
      modificationNotes: { type: String, default: '' },
      provider: { type: String, default: 'local-phash' },
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    uploadDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('ProtectedImage', protectedImageSchema);
