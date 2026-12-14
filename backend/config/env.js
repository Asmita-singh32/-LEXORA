const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const env = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  MONGODB_URI: process.env.MONGODB_URI || '',
  MONGODB_VECTOR_INDEX: process.env.MONGODB_VECTOR_INDEX || 'vector_index',
  JWT_SECRET: process.env.JWT_SECRET || '',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_CHAT_MODEL: process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash',
  GEMINI_EMBEDDING_MODEL: process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001',
  MAX_FILE_SIZE_MB: parseInt(process.env.MAX_FILE_SIZE_MB || '20', 10),
};

const getConfigStatus = () => ({
  mongodbConfigured:
    Boolean(env.MONGODB_URI) && !env.MONGODB_URI.includes('<username>'),
  jwtConfigured:
    Boolean(env.JWT_SECRET) &&
    env.JWT_SECRET !== 'your_super_secret_jwt_key_change_in_production',
  geminiConfigured:
    Boolean(env.GEMINI_API_KEY) &&
    env.GEMINI_API_KEY !== 'your_google_gemini_api_key_here',
});

module.exports = { env, getConfigStatus };
