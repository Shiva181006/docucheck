const bcrypt = require('bcrypt');
const Application = require('../models/Application');
const Document = require('../models/Document');
const Report = require('../models/Report');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { deleteEncryptedFile } = require('../utils/storage');

/**
 * DELETE /api/me/data
 * Requires password confirmation. Deletes all encrypted files first, then removes
 * all Document, Report, and Application records owned by the user (and optionally the User account).
 */
const deleteMyData = asyncHandler(async (req, res) => {
  const { password, deleteAccount } = req.body;

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw new AppError('User account not found.', 404);
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError('Incorrect password. Data deletion cancelled.', 401);
  }

  const userDocs = await Document.find({ user: req.user._id }).select('storedFileName');
  await Promise.all(userDocs.map((doc) => deleteEncryptedFile(doc.storedFileName)));

  const docDel = await Document.deleteMany({ user: req.user._id });
  const reportDel = await Report.deleteMany({ user: req.user._id });
  const appDel = await Application.deleteMany({ user: req.user._id });

  if (deleteAccount) {
    await User.deleteOne({ _id: req.user._id });
  }

  res.status(200).json({
    message: deleteAccount
      ? 'All your data and your account have been permanently deleted.'
      : 'All your applications, documents, reports, and encrypted files have been permanently deleted.',
    deleted: {
      documents: docDel?.deletedCount ?? 0,
      reports: reportDel?.deletedCount ?? 0,
      applications: appDel?.deletedCount ?? 0,
      accountDeleted: Boolean(deleteAccount),
    },
  });
});

module.exports = { deleteMyData };
