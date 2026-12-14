const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Document = require('../models/Document');
const Chat = require('../models/Chat');
const { env, getConfigStatus } = require('../config/env');
const { isDBConnected } = require('../config/db');

const signToken = (userId) => {
  const { jwtConfigured } = getConfigStatus();
  if (!jwtConfigured) {
    const err = new Error('JWT_SECRET is not configured in backend/.env.');
    err.statusCode = 500;
    throw err;
  }
  return jwt.sign({ id: userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
};

const ensureDbReady = () => {
  if (!isDBConnected()) {
    const err = new Error(
      'Database is not connected. Please configure MONGODB_URI in backend/.env and restart the server.'
    );
    err.statusCode = 503;
    throw err;
  }
};

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    ensureDbReady();
    const { name, email, password, role, organization, jurisdiction } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'researcher',
      organization: organization || '',
      jurisdiction: jurisdiction || 'Federal / General',
    });

    const token = signToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    ensureDbReady();
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select(
      '+password'
    );
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = signToken(user._id);

    res.json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me
const getMe = async (req, res, next) => {
  try {
    const [docStats, chatCount] = await Promise.all([
      Document.aggregate([
        { $match: { userId: req.user._id } },
        {
          $group: {
            _id: null,
            totalDocuments: { $sum: 1 },
            readyDocuments: {
              $sum: { $cond: [{ $eq: ['$status', 'ready'] }, 1, 0] },
            },
            totalPages: { $sum: '$pageCount' },
            totalChunks: { $sum: '$chunkCount' },
          },
        },
      ]),
      Chat.countDocuments({ userId: req.user._id }),
    ]);

    const stats = docStats[0] || {
      totalDocuments: 0,
      readyDocuments: 0,
      totalPages: 0,
      totalChunks: 0,
    };

    res.json({
      success: true,
      user: req.user.toSafeObject(),
      stats: {
        totalDocuments: stats.totalDocuments,
        readyDocuments: stats.readyDocuments,
        totalPages: stats.totalPages,
        totalChunks: stats.totalChunks,
        totalChats: chatCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/auth/profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, role, organization, jurisdiction, currentPassword, newPassword } =
      req.body;

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (name !== undefined) user.name = name;
    if (role !== undefined) user.role = role;
    if (organization !== undefined) user.organization = organization;
    if (jurisdiction !== undefined) user.jurisdiction = jurisdiction;

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password is required to set a new password.',
        });
      }
      const isValid = await user.comparePassword(currentPassword);
      if (!isValid) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect.',
        });
      }
      user.password = newPassword;
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
};
