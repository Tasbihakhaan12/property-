const router = require('express').Router();
const mongoose = require('mongoose');
const Property = require('../models/Property');
const Inquiry = require('../models/Inquiry');
const VisitRequest = require('../models/VisitRequest');
const Assignment = require('../models/Assignment');
const { protect, optionalAuth, allow } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { verifyImages, deleteImages } = require('../utils/imageStorage');

const TYPES = ['House', 'Apartment', 'Flat', 'Room', 'Portion', 'Villa', 'Shop', 'Office'];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const same = (a, b) => String(a) === String(b);

const checkId = (req, res, next) =>
  mongoose.isValidObjectId(req.params.id) ? next() : res.status(404).json({ message: 'Property not found' });

function parse(b) {
  const errs = [];
  const d = {
    title: String(b.title || '').trim(),
    description: String(b.description || '').trim(),
    propertyType: b.propertyType,
    location: String(b.location || '').trim(),
    rent: Number(b.rent), bedrooms: Number(b.bedrooms), bathrooms: Number(b.bathrooms), area: Number(b.area),
    amenities: (Array.isArray(b.amenities) ? b.amenities : String(b.amenities || '').split(','))
      .map((s) => String(s).trim()).filter(Boolean).slice(0, 20),
  };
  if (d.title.length < 3) errs.push('Title must be at least 3 characters');
  if (d.description.length < 10) errs.push('Description must be at least 10 characters');
  if (!TYPES.includes(d.propertyType)) errs.push('Invalid property type');
  if (!d.location) errs.push('Location is required');
  if (!Number.isFinite(d.rent) || d.rent <= 0) errs.push('Rent must be a positive number');
  if (!Number.isInteger(d.bedrooms) || d.bedrooms < 0) errs.push('Bedrooms must be a whole number (0 or more)');
  if (!Number.isInteger(d.bathrooms) || d.bathrooms < 0) errs.push('Bathrooms must be a whole number (0 or more)');
  if (!Number.isFinite(d.area) || d.area <= 0) errs.push('Area must be a positive number');
  return { d, errs };
}

// Create listing (Owner) -> Pending
router.post('/', protect, allow('owner'), async (req, res) => {
  const { d, errs } = parse(req.body);
  if (errs.length) throw httpError(400, errs.join('. '));
  const images = await verifyImages(req.body.images || [], [], req.user._id);
  if (!images.length) throw httpError(400, 'Please add at least one property photo');
  const p = await Property.create({ ...d, images, owner: req.user._id, status: 'Pending', availability: 'Available' });
  res.status(201).json(p);
});

// Public browse: ONLY Approved + Available
router.get('/', async (req, res) => {
  const { location, minRent, maxRent, propertyType, bedrooms, sort, page, limit } = req.query;
  const q = { status: 'Approved', availability: 'Available' };
  if (location) { const rx = { $regex: esc(String(location)), $options: 'i' }; q.$or = [{ location: rx }, { title: rx }]; }
  if (minRent && Number.isFinite(Number(minRent))) (q.rent = q.rent || {}).$gte = Number(minRent);
  if (maxRent && Number.isFinite(Number(maxRent))) (q.rent = q.rent || {}).$lte = Number(maxRent);
  if (propertyType && TYPES.includes(propertyType)) q.propertyType = propertyType;
  if (bedrooms !== undefined && bedrooms !== '' && Number.isFinite(Number(bedrooms))) q.bedrooms = { $gte: Number(bedrooms) };
  const sorts = { newest: { createdAt: -1 }, rentAsc: { rent: 1 }, rentDesc: { rent: -1 } };
  const pg = Math.max(1, parseInt(page) || 1);
  const lm = Math.min(24, Math.max(1, parseInt(limit) || 9));
  const [items, total] = await Promise.all([
    Property.find(q).sort(sorts[sort] || sorts.newest).skip((pg - 1) * lm).limit(lm).populate('owner', 'name'),
    Property.countDocuments(q),
  ]);
  res.json({ items, total, page: pg, pages: Math.max(1, Math.ceil(total / lm)) });
});

// My properties: owner = own, agent = assigned, admin = all
router.get('/mine', protect, allow('owner', 'agent', 'admin'), async (req, res) => {
  const f = req.user.role === 'owner' ? { owner: req.user._id } : req.user.role === 'agent' ? { assignedAgent: req.user._id } : {};
  res.json(await Property.find(f).sort({ createdAt: -1 })
    .populate('owner', 'name email phone').populate('assignedAgent', 'name email phone'));
});

router.get('/:id', checkId, optionalAuth, async (req, res) => {
  const p = await Property.findById(req.params.id).populate('owner', 'name phone email').populate('assignedAgent', 'name phone email');
  if (!p) throw httpError(404, 'Property not found');
  const u = req.user;
  if (p.status !== 'Approved') {
    const ok = u && (u.role === 'admin' || (p.owner && same(p.owner._id, u._id)) || (p.assignedAgent && same(p.assignedAgent._id, u._id)));
    if (!ok) throw httpError(404, 'Property not found');
  }
  const o = p.toObject();
  if (!u) { // public visitors do not get contact details
    if (o.owner) o.owner = { name: o.owner.name };
    if (o.assignedAgent) o.assignedAgent = { name: o.assignedAgent.name };
  }
  res.json(o);
});

// Edit own listing (goes back to Pending for admin re-approval)
router.put('/:id', checkId, protect, allow('owner'), async (req, res) => {
  const p = await Property.findById(req.params.id);
  if (!p) throw httpError(404, 'Property not found');
  if (!same(p.owner, req.user._id)) throw httpError(403, 'You can edit only your own listings');
  const { d, errs } = parse(req.body);
  if (errs.length) throw httpError(400, errs.join('. '));
  let images = p.images.map((image) => ({ url: image.url, fileId: image.fileId }));
  if (Array.isArray(req.body.images)) {
    images = await verifyImages(req.body.images, p.images, req.user._id);
    if (!images.length) throw httpError(400, 'Please keep at least one property photo');
    const keep = new Set(images.map((image) => image.url));
    await deleteImages(p.images.filter((image) => !keep.has(image.url)).map((image) => image.fileId));
  }
  p.set({ ...d, images, status: 'Pending' });
  await p.save();
  res.json(p);
});

router.delete('/:id', checkId, protect, allow('owner', 'admin'), async (req, res) => {
  const p = await Property.findById(req.params.id);
  if (!p) throw httpError(404, 'Property not found');
  if (req.user.role === 'owner' && !same(p.owner, req.user._id)) throw httpError(403, 'You can delete only your own listings');
  await deleteImages(p.images.map((image) => image.fileId));
  await Promise.all([
    Inquiry.deleteMany({ property: p._id }), VisitRequest.deleteMany({ property: p._id }),
    Assignment.deleteMany({ property: p._id }), p.deleteOne(),
  ]);
  res.json({ message: 'Property deleted' });
});

// Admin approve / reject
router.patch('/:id/review', checkId, protect, allow('admin'), async (req, res) => {
  const { status } = req.body;
  if (!['Approved', 'Rejected'].includes(status)) throw httpError(400, 'Status must be Approved or Rejected');
  const p = await Property.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!p) throw httpError(404, 'Property not found');
  res.json(p);
});

// Availability: owner of the property (or admin)
router.patch('/:id/availability', checkId, protect, allow('owner', 'admin'), async (req, res) => {
  const { availability } = req.body;
  if (!['Available', 'Rented', 'Unavailable'].includes(availability)) throw httpError(400, 'Invalid availability');
  const p = await Property.findById(req.params.id);
  if (!p) throw httpError(404, 'Property not found');
  if (req.user.role === 'owner' && !same(p.owner, req.user._id)) throw httpError(403, 'You can update only your own listings');
  p.availability = availability;
  await p.save();
  res.json(p);
});
module.exports = router;
