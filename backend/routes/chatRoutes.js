const express = require('express');
const { body, param } = require('express-validator');
const {
  sendMessage,
  getChatHistory,
  getChatById,
  deleteChat,
} = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  [
    body('message')
      .trim()
      .isLength({ min: 1, max: 4000 })
      .withMessage('Message must be between 1 and 4000 characters.'),
    body('chatId')
      .optional({ nullable: true })
      .isMongoId()
      .withMessage('Invalid chat ID.'),
    body('documentIds')
      .optional()
      .isArray()
      .withMessage('documentIds must be an array.'),
  ],
  validateRequest,
  sendMessage
);

router.get('/history', getChatHistory);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid chat ID.')],
  validateRequest,
  getChatById
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid chat ID.')],
  validateRequest,
  deleteChat
);

module.exports = router;
