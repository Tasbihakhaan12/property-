const mongoose = require('mongoose');
const cached = global._mongoCache || (global._mongoCache = { conn: null, promise: null });

module.exports = async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI missing in .env');
  if (!cached.promise) {
    cached.promise = mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 15000,
      authSource: 'admin',
    })
      .then(async (m) => { await require('../utils/seedData').ensureData(false); return m; });
  }
  try { cached.conn = await cached.promise; }
  catch (e) { cached.promise = null; throw e; }
  return cached.conn;
};
