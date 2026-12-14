const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { env } = require('../config/env');

const uploadsDir = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const baseName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 60);
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `${uniqueSuffix}-${baseName || 'document'}.pdf`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isPdfMime =
    file.mimetype === 'application/pdf' ||
    file.mimetype === 'application/x-pdf';

  if (ext !== '.pdf' || !isPdfMime) {
    const err = new Error('Only valid PDF files (.pdf) are allowed.');
    err.statusCode = 400;
    return cb(err, false);
  }
  cb(null, true);
};

const maxBytes = env.MAX_FILE_SIZE_MB * 1024 * 1024;

const uploadPdf = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxBytes,
    files: 5,
  },
});

const handleUploadError = (err, _req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: `File exceeds maximum allowed size of ${env.MAX_FILE_SIZE_MB} MB.`,
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files uploaded at once. Maximum is 5 PDFs per request.',
      });
    }
    return res.status(400).json({
      success: false,
      message: `Upload error: ${err.message}`,
    });
  }
  if (err) {
    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message || 'Invalid file upload.',
    });
  }
  next();
};

module.exports = { uploadPdf, handleUploadError, uploadsDir };
