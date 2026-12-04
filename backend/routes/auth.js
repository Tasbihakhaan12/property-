const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { httpError } = require('../utils/errors');

const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', async (req, res) => {
  const { name, email, password, phone = '', role = 'tenant' } = req.body;
  if (role === 'admin') throw httpError(403, 'Admin role cannot be selected at signup');
  if (!['owner', 'agent', 'tenant'].includes(role)) throw httpError(400, 'Invalid role');
  if (!name || String(name).trim().length < 2) throw httpError(400, 'Name is required');
  if (!emailRx.test(email || '')) throw httpError(400, 'Valid email is required');
  if (!password || String(password).length < 6) throw httpError(400, 'Password must be at least 6 characters');
  if (await User.findOne({ email: String(email).toLowerCase() })) throw httpError(409, 'Email already registered');
  const user = await User.create({ name: String(name).trim(), email, phone, role, password: await bcrypt.hash(String(password), 10) });
  res.status(201).json({ token: sign(user), user });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw httpError(400, 'Email and password are required');
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(String(password), user.password))) throw httpError(401, 'Invalid email or password');
  if (!user.isActive) throw httpError(403, 'Your account is suspended. Contact admin.');
  res.json({ token: sign(user), user });
});

router.get('/me', protect, (req, res) => res.json(req.user));
module.exports = router;
