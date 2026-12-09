const mongoose = require('mongoose');

const reportIssueSchema = new mongoose.Schema(
  {
    field: {
      type: String,
      required: true,
    },
    docsInvolved: {
      type: [String],
      default: [],
    },
    severity: {
      type: String,
      enum: ['critical', 'warning', 'ok'],
      required: true,
    },
    code: {
      type: String,
      required: true,
    },
    details: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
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
    issues: {
      type: [reportIssueSchema],
      default: [],
    },
    readinessScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    summary: {
      critical: { type: Number, required: true, min: 0 },
      warning: { type: Number, required: true, min: 0 },
      ok: { type: Number, required: true, min: 0 },
      skippedUnverified: { type: Number, required: true, min: 0 },
    },
    generatedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    versionKey: false,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  }
);

reportSchema.index({ application: 1, user: 1, generatedAt: -1 });

module.exports = mongoose.model('Report', reportSchema);
