// Every setting comes from environment variables so the same code runs locally and on Render.
require('dotenv').config();

const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codeswitch',
  jwtSecret: process.env.JWT_SECRET,
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT) || 10, // tests raise this; leave unset in production
};

if (!config.jwtSecret) {
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET must be set in production');
  config.jwtSecret = 'dev-only-insecure-secret';
  if (process.env.NODE_ENV !== 'test') console.warn('[config] JWT_SECRET not set, using an insecure dev secret');
}

module.exports = config;
