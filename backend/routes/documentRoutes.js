const express = require('express');
const { param } = require('express-validator');
const {
  uploadDocuments,
  getDocuments,
  getDocumentById,
  deleteDocument,
  summarizeDocument,
} = require('../controllers/documentController');
const { protect } = require('../middleware/authMiddleware');
const {
  uploadPdf,
  handleUploadError,
} = require('../middleware/uploadMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post(
  '/upload',
  uploadPdf.fields([
    { name: 'file', maxCount: 1 },
    { name: 'files', maxCount: 5 },
  ]),
  handleUploadError,
  uploadDocuments
);

router.get('/', getDocuments);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid document ID.')],
  validateRequest,
  getDocumentById
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid document ID.')],
  validateRequest,
  deleteDocument
);

router.post(
  '/:id/summarize',
  [param('id').isMongoId().withMessage('Invalid document ID.')],
  validateRequest,
  summarizeDocument
);

module.exports = router;
