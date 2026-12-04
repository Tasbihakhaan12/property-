const mongoose = require('mongoose');
const propertySchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  propertyType: { type: String, required: true },
  rent: { type: Number, required: true, min: 1 },
  location: { type: String, required: true, trim: true },
  bedrooms: { type: Number, required: true, min: 0 },
  bathrooms: { type: Number, required: true, min: 0 },
  area: { type: Number, required: true, min: 1 },
  amenities: [String],
  images: [{ url: String, fileId: { type: String, default: '' }, _id: false }],
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignedAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
  availability: { type: String, enum: ['Available', 'Rented', 'Unavailable'], default: 'Available' },
  createdAt: { type: Date, default: Date.now },
});
module.exports = mongoose.model('Property', propertySchema);
