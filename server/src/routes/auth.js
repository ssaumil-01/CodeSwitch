const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const config = require('../config');
const User = require('../models/User');
const requireAuth = require('../middleware/auth');
const httpError = require('../utils/httpError');

const router = express.Router();

// Slows down password guessing: 10 register/login attempts per 15 minutes per IP (shared counter).
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.authRateLimit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again in 15 minutes' },
});

const email = z.string().trim().toLowerCase().email('Enter a valid email address');
const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(60, 'Name must be at most 60 characters'),
  email,
  // bcrypt only looks at the first 72 bytes, so longer passwords would be silently truncated.
  password: z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password must be at most 72 characters'),
});
const loginSchema = z.object({ email, password: z.string().min(1, 'Password is required') });

const signToken = (user) => jwt.sign({ sub: user._id.toString() }, config.jwtSecret, { expiresIn: '7d' });

router.post('/register', authLimiter, async (req, res) => {
  const { name, email: mail, password } = registerSchema.parse(req.body);
  if (await User.exists({ email: mail })) throw httpError(409, 'An account with this email already exists');
  const user = await User.create({ name, email: mail, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: signToken(user), user: user.toPublic() });
});

router.post('/login', authLimiter, async (req, res) => {
  const { email: mail, password } = loginSchema.parse(req.body);
  const user = await User.findOne({ email: mail });
  // Same message for "no such user" and "wrong password" so attackers can't probe which emails exist.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw httpError(401, 'Invalid email or password');
  res.json({ token: signToken(user), user: user.toPublic() });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw httpError(401, 'Account not found. Please log in again');
  res.json({ user: user.toPublic() });
});

module.exports = router;
