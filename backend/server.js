require('dotenv').config();
require('express-async-errors');
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => res.json({ message: 'Property Rental API is running' }));

app.use(async (req, res, next) => {
  try { await connectDB(); next(); }
  catch (e) {
    console.error('DB error:', e.message);
    const safeConfigErr = /ADMIN_EMAIL|ADMIN_PASSWORD|MONGO_URI/i.test(e.message);
    res.status(500).json({
      message: safeConfigErr
        ? e.message
        : 'Database connection failed. Check MONGO_URI and Atlas Network Access (allow 0.0.0.0/0).',
    });
  }
});

app.get('/api', (req, res) => res.json({ status: 'ok', database: 'connected' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', database: 'connected' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/properties', require('./routes/properties'));
app.use('/api/assignments', require('./routes/assignments'));
app.use('/api/inquiries', require('./routes/inquiries'));
app.use('/api/visits', require('./routes/visits'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/stats', require('./routes/stats'));

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((err, req, res, next) => { // eslint-disable-line
  let status = err.status || 500;
  let message = err.message || 'Server error';
  if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors).map((e) => e.message).join('. '); }
  else if (err.name === 'CastError') { status = 400; message = 'Invalid id or value'; }
  else if (err.name === 'MulterError') { status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400; message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 4MB or smaller' : 'Invalid image upload'; }
  else if (err.code === 11000) { status = 409; message = 'Duplicate value already exists'; }
  if (status >= 500) console.error(err);
  res.status(status).json({ message });
});

const PORT = process.env.PORT || 5000;
if (require.main === module) app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
module.exports = app;
