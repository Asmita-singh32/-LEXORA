const mongoose = require('mongoose');
const { env, getConfigStatus } = require('./env');

let connectionError = null;

const connectDB = async () => {
  const { mongodbConfigured } = getConfigStatus();
  if (!mongodbConfigured) {
    connectionError =
      'MONGODB_URI is not configured in backend/.env. Please set your MongoDB Atlas connection string.';
    console.warn(`[DB] ${connectionError}`);
    return false;
  }

  try {
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    connectionError = null;
    console.log(`[DB] MongoDB Atlas connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    connectionError = error.message;
    console.error(`[DB] Connection failed: ${error.message}`);
    return false;
  }
};

const isDBConnected = () => mongoose.connection.readyState === 1;
const getDBError = () => connectionError;

module.exports = { connectDB, isDBConnected, getDBError };
