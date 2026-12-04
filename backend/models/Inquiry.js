const mongoose = require('mongoose');
const s = new mongoose.Schema({
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ['New', 'Contacted', 'Closed'], default: 'New' },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});
module.exports = mongoose.model('Inquiry', s);
