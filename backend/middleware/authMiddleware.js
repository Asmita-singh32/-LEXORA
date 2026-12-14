const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { env, getConfigStatus } = require('../config/env');
const { isDBConnected } = require('../config/db');

const protect = async (req, res, next) => {
  try {
    if (!isDBConnected()) {
      return res.status(503).json({
        success: false,
        message:
          'Database is not connected. Configure MONGODB_URI in backend/.env and restart the server.',
      });
    }

    const { jwtConfigured } = getConfigStatus();
    if (!jwtConfigured) {
      return res.status(500).json({
        success: false,
        message: 'JWT_SECRET is not configured in backend/.env.',
      });
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please provide a valid Bearer token.',
      });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token missing.',
      });
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Account associated with this token no longer exists.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please sign in again.',
      });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token.',
      });
    }
    next(error);
  }
};

module.exports = { protect };
