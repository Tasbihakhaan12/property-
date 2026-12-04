const router = require('express').Router();
const mongoose = require('mongoose');
const Inquiry = require('../models/Inquiry');
const Property = require('../models/Property');
const { protect, allow } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { requestFilter, canManageProperty } = require('../utils/scope');

router.post('/', protect, allow('tenant'), async (req, res) => {
  const { propertyId, message } = req.body;
  if (!mongoose.isValidObjectId(propertyId)) throw httpError(400, 'Valid propertyId is required');
  if (!message || String(message).trim().length < 5) throw httpError(400, 'Message must be at least 5 characters');
  const p = await Property.findById(propertyId);
  if (!p) throw httpError(404, 'Property not found');
  if (p.status !== 'Approved' || p.availability !== 'Available') throw httpError(400, 'This property is not available for inquiries');
  const q = await Inquiry.create({ property: p._id, tenant: req.user._id, message: String(message).trim() });
  res.status(201).json(q);
});

router.get('/', protect, async (req, res) => {
  res.json(await Inquiry.find(await requestFilter(req.user)).sort({ createdAt: -1 })
    .populate('property', 'title location images rent').populate('tenant', 'name email phone'));
});

router.patch('/:id/status', protect, allow('owner', 'agent'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(404, 'Inquiry not found');
  const { status, notes } = req.body;
  if (!['New', 'Contacted', 'Closed'].includes(status)) throw httpError(400, 'Invalid status');
  const inq = await Inquiry.findById(req.params.id).populate('property', 'owner assignedAgent');
  if (!inq || !inq.property) throw httpError(404, 'Inquiry not found');
  if (!canManageProperty(req.user, inq.property)) throw httpError(403, 'Not allowed to manage this inquiry');
  inq.status = status;
  if (notes !== undefined) inq.notes = String(notes).slice(0, 1000);
  await inq.save();
  res.json(inq);
});
module.exports = router;
