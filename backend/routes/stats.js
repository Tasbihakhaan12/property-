const router = require('express').Router();
const User = require('../models/User');
const Property = require('../models/Property');
const Inquiry = require('../models/Inquiry');
const VisitRequest = require('../models/VisitRequest');
const { protect } = require('../middleware/auth');
const { propertyFilter, requestFilter } = require('../utils/scope');

router.get('/', protect, async (req, res) => {
  const u = req.user;
  const rf = await requestFilter(u);
  const pf = propertyFilter(u);
  const c = (M, f) => M.countDocuments(f);
  let cards;
  if (u.role === 'admin') {
    const [users, owners, agents, tenants, props, pending, approved, rejected, inq, visits, pv] = await Promise.all([
      c(User, {}), c(User, { role: 'owner' }), c(User, { role: 'agent' }), c(User, { role: 'tenant' }),
      c(Property, {}), c(Property, { status: 'Pending' }), c(Property, { status: 'Approved' }), c(Property, { status: 'Rejected' }),
      c(Inquiry, {}), c(VisitRequest, {}), c(VisitRequest, { status: 'Pending' }),
    ]);
    cards = [['Total users', users], ['Owners', owners], ['Agents', agents], ['Tenants', tenants], ['Total listings', props],
      ['Pending approvals', pending], ['Approved', approved], ['Rejected', rejected], ['Inquiries', inq], ['Visit requests', visits], ['Pending visits', pv]];
  } else if (u.role === 'tenant') {
    const [i, v, pv, cv] = await Promise.all([c(Inquiry, rf), c(VisitRequest, rf), c(VisitRequest, { ...rf, status: 'Pending' }), c(VisitRequest, { ...rf, status: 'Confirmed' })]);
    cards = [['My inquiries', i], ['My visit requests', v], ['Pending visits', pv], ['Confirmed visits', cv]];
  } else {
    const [tp, pend, avail, rented, i, v, pv] = await Promise.all([
      c(Property, pf), c(Property, { ...pf, status: 'Pending' }), c(Property, { ...pf, availability: 'Available', status: 'Approved' }),
      c(Property, { ...pf, availability: 'Rented' }), c(Inquiry, rf), c(VisitRequest, rf), c(VisitRequest, { ...rf, status: 'Pending' }),
    ]);
    cards = u.role === 'owner'
      ? [['My listings', tp], ['Awaiting approval', pend], ['Live & available', avail], ['Rented', rented], ['Inquiries', i], ['Visit requests', v], ['Pending visits', pv]]
      : [['Assigned properties', tp], ['Inquiries', i], ['Visit requests', v], ['Pending visits', pv]];
  }
  res.json({ cards: cards.map(([label, value]) => ({ label, value })) });
});
module.exports = router;
