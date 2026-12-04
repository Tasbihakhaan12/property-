const router = require('express').Router();
const mongoose = require('mongoose');
const VisitRequest = require('../models/VisitRequest');
const Property = require('../models/Property');
const { protect, allow } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { requestFilter, canManageProperty } = require('../utils/scope');

const timeRx = /^([01]\d|2[0-3]):[0-5]\d$/;
function parseSlot(date, time) {
  const d = new Date(date);
  if (!date || isNaN(d)) throw httpError(400, 'Valid preferred date is required');
  if (!timeRx.test(time || '')) throw httpError(400, 'Preferred time must be HH:MM');
  const [h, m] = time.split(':').map(Number);
  const slot = new Date(d); slot.setHours(h, m, 0, 0);
  if (slot < new Date()) throw httpError(400, 'Preferred date/time must be in the future');
  return d;
}

router.post('/', protect, allow('tenant'), async (req, res) => {
  const { propertyId, preferredDate, preferredTime, message = '' } = req.body;
  if (!mongoose.isValidObjectId(propertyId)) throw httpError(400, 'Valid propertyId is required');
  const p = await Property.findById(propertyId);
  if (!p) throw httpError(404, 'Property not found');
  if (p.status !== 'Approved' || p.availability !== 'Available') throw httpError(400, 'Visits cannot be requested for unapproved or unavailable properties');
  const date = parseSlot(preferredDate, preferredTime);
  if (await VisitRequest.findOne({ property: p._id, tenant: req.user._id, status: 'Pending' }))
    throw httpError(400, 'You already have a pending visit request for this property');
  const v = await VisitRequest.create({ property: p._id, tenant: req.user._id, preferredDate: date, preferredTime, message: String(message).slice(0, 500) });
  res.status(201).json(v);
});

router.get('/', protect, async (req, res) => {
  res.json(await VisitRequest.find(await requestFilter(req.user)).sort({ createdAt: -1 })
    .populate('property', 'title location images rent').populate('tenant', 'name email phone').populate('reviewedBy', 'name'));
});

router.patch('/:id/status', protect, allow('tenant', 'owner', 'agent'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(404, 'Visit request not found');
  const { status, notes, preferredDate, preferredTime } = req.body;
  const v = await VisitRequest.findById(req.params.id).populate('property', 'owner assignedAgent');
  if (!v || !v.property) throw httpError(404, 'Visit request not found');

  if (req.user.role === 'tenant') {
    if (String(v.tenant) !== String(req.user._id)) throw httpError(403, 'You can update only your own visit requests');
    if (status !== 'Cancelled') throw httpError(403, 'Tenants can only cancel a request');
    if (v.status !== 'Pending') throw httpError(400, 'Only pending requests can be cancelled');
    v.status = 'Cancelled';
  } else {
    if (!canManageProperty(req.user, v.property)) throw httpError(403, 'Not allowed to manage this visit request');
    if (!['Confirmed', 'Rescheduled', 'Rejected', 'Completed'].includes(status)) throw httpError(400, 'Invalid status');
    if (['Cancelled', 'Rejected', 'Completed'].includes(v.status)) throw httpError(400, `This request is already ${v.status}`);
    if (status === 'Rescheduled') { v.preferredDate = parseSlot(preferredDate, preferredTime); v.preferredTime = preferredTime; }
    if (status === 'Completed' && !['Confirmed', 'Rescheduled'].includes(v.status)) throw httpError(400, 'Only confirmed visits can be completed');
    v.status = status;
    v.reviewedBy = req.user._id;
    if (notes !== undefined) v.notes = String(notes).slice(0, 1000);
  }
  await v.save();
  res.json(v);
});
module.exports = router;
