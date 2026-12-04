const Property = require('../models/Property');
// Which properties can this user see requests for
exports.propertyFilter = (user) => {
  if (user.role === 'owner') return { owner: user._id };
  if (user.role === 'agent') return { assignedAgent: user._id };
  return {};
};
// Filter for inquiries / visits based on role
exports.requestFilter = async (user) => {
  if (user.role === 'admin') return {};
  if (user.role === 'tenant') return { tenant: user._id };
  const props = await Property.find(exports.propertyFilter(user)).select('_id');
  return { property: { $in: props.map((p) => p._id) } };
};
// Owner of the property or its assigned agent
exports.canManageProperty = (user, p) =>
  (user.role === 'owner' && String(p.owner) === String(user._id)) ||
  (user.role === 'agent' && p.assignedAgent && String(p.assignedAgent) === String(user._id));
