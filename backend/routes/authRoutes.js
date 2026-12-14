const express = require('express');
const { body } = require('express-validator');
const {
  register,
  login,
  getMe,
  updateProfile,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/register',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be between 2 and 100 characters.'),
    body('email')
      .trim()
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address.'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long.'),
    body('role')
      .optional()
      .isIn(['attorney', 'paralegal', 'researcher', 'counsel'])
      .withMessage('Invalid role selection.'),
    body('organization')
      .optional()
      .trim()
      .isLength({ max: 120 })
      .withMessage('Organization cannot exceed 120 characters.'),
    body('jurisdiction')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Jurisdiction cannot exceed 100 characters.'),
  ],
  validateRequest,
  register
);

router.post(
  '/login',
  [
    body('email')
      .trim()
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validateRequest,
  login
);

router.get('/me', protect, getMe);

router.put(
  '/profile',
  protect,
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters.'),
    body('role')
      .optional()
      .isIn(['attorney', 'paralegal', 'researcher', 'counsel'])
      .withMessage('Invalid role selection.'),
    body('organization')
      .optional()
      .trim()
      .isLength({ max: 120 })
      .withMessage('Organization cannot exceed 120 characters.'),
    body('jurisdiction')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Jurisdiction cannot exceed 100 characters.'),
    body('newPassword')
      .optional()
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters long.'),
  ],
  validateRequest,
  updateProfile
);

module.exports = router;
