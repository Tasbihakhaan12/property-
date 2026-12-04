const router = require('express').Router();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { protect, allow } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { verifyImages, deleteImages } = require('../utils/imageStorage');

const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = ['admin', 'owner', 'agent', 'tenant'];

router.get('/', protect, allow('admin'), async (req, res) => {
  const f = ROLES.includes(req.query.role) ? { role: req.query.role } : {};
  res.json(await User.find(f).sort({ createdAt: -1 }));
});

router.get('/agents', protect, allow('admin', 'owner'), async (req, res) => {
  res.json(await User.find({ role: 'agent', isActive: true }).select('name email phone profileImageUrl'));
});

// Admin creates any user (Owner, Agent, Tenant, even another Admin)
router.post('/', protect, allow('admin'), async (req, res) => {
  const { name, email, password, phone = '', role } = req.body;
  if (!ROLES.includes(role)) throw httpError(400, 'Invalid role');
  if (!name || !emailRx.test(email || '') || !password || String(password).length < 6) throw httpError(400, 'Name, valid email and password (min 6) are required');
  if (await User.findOne({ email: String(email).toLowerCase() })) throw httpError(409, 'Email already registered');
  res.status(201).json(await User.create({ name, email, phone, role, password: await bcrypt.hash(String(password), 10) }));
});

router.put('/:id', protect, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'User not found');
  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && String(req.user._id) !== id) throw httpError(403, 'You can update only your own profile');
  const u = await User.findById(id);
  if (!u) throw httpError(404, 'User not found');
  const { name, phone, role, password, profileImageUrl, profileImageFileId } = req.body;
  if (name !== undefined) { if (String(name).trim().length < 2) throw httpError(400, 'Name is too short'); u.name = String(name).trim(); }
  if (phone !== undefined) u.phone = String(phone);
  if (role !== undefined) {
    if (!isAdmin) throw httpError(403, 'Only admin can change roles');
    if (!ROLES.includes(role)) throw httpError(400, 'Invalid role');
    if (String(u._id) === String(req.user._id) && role !== 'admin') throw httpError(400, 'You cannot remove your own admin role');
    u.role = role;
  }
  if (password) { if (String(password).length < 6) throw httpError(400, 'Password must be at least 6 characters'); u.password = await bcrypt.hash(String(password), 10); }
  if (profileImageUrl !== undefined) {
    if (!profileImageUrl) {
      await deleteImages([u.profileImageFileId]);
      u.profileImageUrl = '';
      u.profileImageFileId = '';
    } else if (profileImageUrl !== u.profileImageUrl) {
      const [image] = await verifyImages([{ url: profileImageUrl, fileId: profileImageFileId }], [], u._id, 1);
      await deleteImages([u.profileImageFileId]);
      u.profileImageUrl = image.url;
      u.profileImageFileId = image.fileId;
    }
  }
  await u.save();
  res.json(u);
});

router.patch('/:id/status', protect, allow('admin'), async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'User not found');
  if (typeof req.body.isActive !== 'boolean') throw httpError(400, 'isActive (true/false) is required');
  if (String(id) === String(req.user._id)) throw httpError(400, 'You cannot suspend your own account');
  const u = await User.findByIdAndUpdate(id, { isActive: req.body.isActive }, { new: true });
  if (!u) throw httpError(404, 'User not found');
  res.json(u);
});
module.exports = router;
