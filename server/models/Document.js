const mongoose = require('mongoose');

const DOCUMENT_TYPES = [
  'aadhaar',
  'marksheet10',
  'marksheet12',
  'income',
  'caste',
  'photo',
  'signature',
];

const documentSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    docType: {
      type: String,
      enum: DOCUMENT_TYPES,
      required: [true, 'Document type is required'],
    },
    storedFileName: {
      type: String,
      required: true,
    },
    iv: {
      type: String,
      required: true,
    },
    authTag: {
      type: String,
      required: true,
    },
    originalMime: {
      type: String,
      required: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },
    extractedFields: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: null,
    },
    userVerified: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
    minimize: false,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        // Keep internal storage & encryption parameters strictly server-side
        delete ret.storedFileName;
        delete ret.iv;
        delete ret.authTag;
        return ret;
      },
    },
  }
);

// Each application holds at most one active file per document type
documentSchema.index({ application: 1, docType: 1 }, { unique: true });

module.exports = mongoose.model('Document', documentSchema);
module.exports.DOCUMENT_TYPES = DOCUMENT_TYPES;
