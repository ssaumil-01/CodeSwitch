// Protects routes: expects "Authorization: Bearer <token>" and puts the user's id on req.userId.
const jwt = require('jsonwebtoken');
const config = require('../config');
const httpError = require('../utils/httpError');

module.exports = function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(httpError(401, 'Please log in to continue'));
  try {
    req.userId = jwt.verify(token, config.jwtSecret).sub;
    next();
  } catch {
    next(httpError(401, 'Your session has expired. Please log in again'));
  }
};
