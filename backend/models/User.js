const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  phone: { type: String, default: '' },
  role: { type: String, enum: ['admin', 'owner', 'agent', 'tenant'], default: 'tenant' },
  profileImageUrl: { type: String, default: '' },
  profileImageFileId: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
userSchema.set('toJSON', { transform: (_d, r) => { delete r.password; delete r.__v; return r; } });
module.exports = mongoose.model('User', userSchema);
