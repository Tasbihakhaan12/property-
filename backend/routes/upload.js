const router = require('express').Router();
const mongoose = require('mongoose');
const multer = require('multer');
const { protect } = require('../middleware/auth');
const { httpError } = require('../utils/errors');
const { MAX_FILE_SIZE, ALLOWED_TYPES, getBucket, saveImage } = require('../utils/imageStorage');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_SIZE, files: 1 } });

router.post('/images', protect, upload.single('file'), async (req, res) => {
  res.status(201).json(await saveImage(req.file, req.user._id));
});

router.get('/images/:id', async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(404, 'Image not found');
  const id = new mongoose.Types.ObjectId(req.params.id);
  const bucket = getBucket();
  const file = await bucket.find({ _id: id }).next();
  if (!file || !ALLOWED_TYPES.includes(file.metadata?.contentType)) throw httpError(404, 'Image not found');
  res.set({
    'Content-Type': file.metadata.contentType,
    'Content-Length': String(file.length),
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  });
  const stream = bucket.openDownloadStream(id);
  stream.once('error', next);
  stream.pipe(res);
});

module.exports = router;
