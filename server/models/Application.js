const mongoose = require('mongoose');

const APPLICATION_TYPES = ['scholarship', 'passport', 'kyc', 'exam'];
const APPLICATION_STATUSES = ['draft', 'checked'];

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: APPLICATION_TYPES,
      required: [true, 'Application type is required'],
    },
    title: {
      type: String,
      required: [true, 'Application title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'draft',
    },
    createdAt: {
      type: Date,
      default: Date.now,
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

module.exports = mongoose.model('Application', applicationSchema);
module.exports.APPLICATION_TYPES = APPLICATION_TYPES;
module.exports.APPLICATION_STATUSES = APPLICATION_STATUSES;
