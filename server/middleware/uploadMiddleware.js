const multer = require('multer');
const AppError = require('../utils/AppError');
const { ALLOWED_MIME_TYPES } = require('../utils/fileValidation');

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new AppError('Invalid file type. Only JPG, PNG, and PDF files are allowed.', 400)
      );
    }
    return cb(null, true);
  },
});

module.exports = {
  MAX_FILE_SIZE_BYTES,
  uploadSingleDocument: upload.single('file'),
};
