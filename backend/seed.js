require('dotenv').config();
const mongoose = require('mongoose');
const { ensureData } = require('./utils/seedData');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await ensureData(true);
  console.log('Seed finished (old data replaced).');
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
