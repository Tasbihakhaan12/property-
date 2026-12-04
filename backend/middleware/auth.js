const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function getUser(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return null;
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const u = await User.findById(id);
    return u && u.isActive ? u : null;
  } catch { return null; }
}
exports.protect = async (req, res, next) => {
  const u = await getUser(req);
  if (!u) return res.status(401).json({ message: 'Please login to continue' });
  req.user = u; next();
};
exports.optionalAuth = async (req, res, next) => { req.user = await getUser(req); next(); };
exports.allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Access denied for your role' });
