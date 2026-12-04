const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Property = require('../models/Property');
const Inquiry = require('../models/Inquiry');
const VisitRequest = require('../models/VisitRequest');
const Assignment = require('../models/Assignment');

const img = (...n) => n.map((f) => ({ url: `/images/properties/${f}.png`, fileId: '' }));

async function ensureData(force = false) {
  if (process.env.NODE_ENV === 'production') {
    if (force) throw new Error('Destructive demo seeding is disabled in production');

    const demoAdmin = await User.findOne({ email: 'admin@rental.com' });
    const admin = demoAdmin || await User.findOne({ role: 'admin' });
    if (demoAdmin || !admin) {
      const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
      const password = process.env.ADMIN_PASSWORD || '';
      if (!email || password.length < 12) {
        throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in production');
      }

      if (demoAdmin) {
        const conflict = await User.findOne({ email });
        if (conflict && String(conflict._id) !== String(demoAdmin._id)) {
          throw new Error('ADMIN_EMAIL already belongs to another account');
        }
        demoAdmin.name = process.env.ADMIN_NAME || demoAdmin.name;
        demoAdmin.email = email;
        demoAdmin.password = await bcrypt.hash(password, 10);
        await demoAdmin.save();
      } else {
        try {
          await User.create({
            name: process.env.ADMIN_NAME || 'Property Admin',
            email,
            password: await bcrypt.hash(password, 10),
            role: 'admin',
          });
        } catch (e) {
          if (e.code !== 11000 || !(await User.exists({ role: 'admin' }))) throw e;
        }
      }
    }
    return;
  }

  if (force) {
    await Promise.all([User, Property, Inquiry, VisitRequest, Assignment].map((M) => M.deleteMany({})));
  } else if ((await User.countDocuments()) > 0) return;

  const hash = (p) => bcrypt.hashSync(p, 10);
  const [admin, owner1, owner2, agent, tenant] = await User.create([
    { name: 'Admin User', email: 'admin@rental.com', password: hash('Admin@123'), role: 'admin', phone: '0300-1111111' },
    { name: 'Ali Owner', email: 'owner@rental.com', password: hash('Owner@123'), role: 'owner', phone: '0300-2222222' },
    { name: 'Sara Owner', email: 'owner2@rental.com', password: hash('Owner@123'), role: 'owner', phone: '0300-2222333' },
    { name: 'Hamza Agent', email: 'agent@rental.com', password: hash('Agent@123'), role: 'agent', phone: '0300-3333333' },
    { name: 'Tasbiha Tenant', email: 'tenant@rental.com', password: hash('Tenant@123'), role: 'tenant', phone: '0300-4444444' },
  ]);

  const base = { status: 'Approved', availability: 'Available' };
  const props = await Property.create([
    { ...base, title: 'Modern 3 Bed Apartment in DHA', description: 'Bright apartment with large windows, modern kitchen, secure parking and 24/7 security. Close to schools, malls and the sea view.', propertyType: 'Apartment', rent: 85000, location: 'DHA Phase 6, Karachi', bedrooms: 3, bathrooms: 3, area: 1650, amenities: ['Parking', 'Lift', 'Security', 'Electricity Backup', 'AC'], images: img('p2', 'i1', 'i2'), owner: owner1._id, assignedAgent: agent._id },
    { ...base, title: 'Cozy Family House near Clifton', description: 'Spacious double-storey family house with lawn, separate drawing and dining and a quiet street. Ideal for big families.', propertyType: 'House', rent: 120000, location: 'Clifton Block 5, Karachi', bedrooms: 4, bathrooms: 4, area: 2400, amenities: ['Garden', 'Parking', 'Gas', 'Security'], images: img('p1', 'i2', 'i3'), owner: owner1._id },
    { ...base, title: 'Budget Flat in Gulshan-e-Iqbal', description: 'Neat 2 bedroom flat on the second floor, near main road and market. Perfect for small families and professionals.', propertyType: 'Flat', rent: 45000, location: 'Gulshan-e-Iqbal, Karachi', bedrooms: 2, bathrooms: 2, area: 1100, amenities: ['Gas', 'Water Supply', 'Balcony'], images: img('p4', 'i3', 'i1'), owner: owner1._id, assignedAgent: agent._id },
    { ...base, title: 'Luxury Villa in Bahria Town', description: 'Premium villa with private garden, home theatre room, servant quarter and double car porch inside a gated community.', propertyType: 'Villa', rent: 250000, location: 'Bahria Town, Lahore', bedrooms: 5, bathrooms: 5, area: 4500, amenities: ['Garden', 'Parking', 'Security', 'Furnished', 'Internet', 'AC'], images: img('p3', 'i1', 'i2'), owner: owner2._id, assignedAgent: agent._id },
    { ...base, title: 'Furnished Studio in F-7', description: 'Fully furnished studio apartment in the heart of Islamabad with high speed internet and easy access to cafes and offices.', propertyType: 'Apartment', rent: 65000, location: 'F-7 Markaz, Islamabad', bedrooms: 1, bathrooms: 1, area: 650, amenities: ['Furnished', 'Internet', 'AC', 'Lift'], images: img('p6', 'i2', 'i3'), owner: owner2._id },
    { ...base, title: 'Upper Portion in Johar Town', description: 'Clean upper portion with separate entrance, spacious lounge and roof access. Peaceful neighbourhood close to the main boulevard.', propertyType: 'Portion', rent: 55000, location: 'Johar Town, Lahore', bedrooms: 3, bathrooms: 2, area: 1800, amenities: ['Gas', 'Parking', 'Electricity Backup'], images: img('p5', 'i3', 'i1'), owner: owner2._id },
    { title: 'New 2 Bed Flat in North Nazimabad', status: 'Pending', availability: 'Available', description: 'Newly built flat waiting for admin approval. Corner unit with lots of natural light and covered parking.', propertyType: 'Flat', rent: 52000, location: 'North Nazimabad, Karachi', bedrooms: 2, bathrooms: 2, area: 1000, amenities: ['Parking', 'Lift'], images: img('p4', 'i2'), owner: owner1._id },
  ]);

  await Assignment.create([
    { property: props[0]._id, agent: agent._id, assignedBy: admin._id },
    { property: props[2]._id, agent: agent._id, assignedBy: owner1._id },
    { property: props[3]._id, agent: agent._id, assignedBy: admin._id },
  ]);
  await Inquiry.create({ property: props[0]._id, tenant: tenant._id, message: 'Hello, is this apartment still available from next month?' });
  await VisitRequest.create({ property: props[0]._id, tenant: tenant._id, preferredDate: new Date(Date.now() + 3 * 86400000), preferredTime: '16:00', message: 'I would like to see the apartment in the evening.' });
  console.log('Demo data created');
}
module.exports = { ensureData };
