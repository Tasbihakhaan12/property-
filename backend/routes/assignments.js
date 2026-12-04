const router = require('express').Router();
const mongoose = require('mongoose');
const Assignment = require('../models/Assignment');
const Property = require('../models/Property');
const User = require('../models/User');
const { protect, allow } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { propertyFilter } = require('../utils/scope');

router.post('/', protect, allow('owner', 'admin'), async (req, res) => {
  const { propertyId, agentId } = req.body;
  if (!mongoose.isValidObjectId(propertyId)) throw httpError(400, 'Valid propertyId is required');
  const p = await Property.findById(propertyId);
  if (!p) throw httpError(404, 'Property not found');
  if (req.user.role === 'owner' && String(p.owner) !== String(req.user._id)) throw httpError(403, 'You can assign agents only to your own properties');
  if (!agentId) { p.assignedAgent = null; await p.save(); return res.json({ message: 'Agent removed', property: p }); }
  if (!mongoose.isValidObjectId(agentId)) throw httpError(400, 'Invalid agent');
  const agent = await User.findOne({ _id: agentId, role: 'agent', isActive: true });
  if (!agent) throw httpError(400, 'Selected user is not an active agent');
  const a = await Assignment.create({ property: p._id, agent: agent._id, assignedBy: req.user._id });
  p.assignedAgent = agent._id;
  await p.save();
  res.status(201).json(a);
});

router.get('/', protect, allow('owner', 'agent', 'admin'), async (req, res) => {
  let f = {};
  if (req.user.role === 'agent') f = { agent: req.user._id };
  if (req.user.role === 'owner') {
    const ids = (await Property.find(propertyFilter(req.user)).select('_id')).map((x) => x._id);
    f = { property: { $in: ids } };
  }
  res.json(await Assignment.find(f).sort({ assignedAt: -1 })
    .populate('property', 'title location').populate('agent', 'name email').populate('assignedBy', 'name'));
});
module.exports = router;
