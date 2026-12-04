const mongoose = require('mongoose');
const { httpError } = require('./errors');

const BUCKET_NAME = 'propertyImages';
const MAX_FILE_SIZE = 4 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const imageUrl = (id) => `/api/upload/images/${id}`;

function getBucket() {
  if (!mongoose.connection.db) throw new Error('MongoDB is not connected');
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: BUCKET_NAME });
}

async function saveImage(file, ownerId) {
  if (!file) throw httpError(400, 'Choose an image to upload');
  if (!ALLOWED_TYPES.includes(file.mimetype)) throw httpError(400, 'Only JPG, PNG, WEBP or GIF images are allowed');
  if (file.size > MAX_FILE_SIZE) throw httpError(413, 'Image must be 4MB or smaller');

  const id = new mongoose.Types.ObjectId();
  const stream = getBucket().openUploadStreamWithId(id, 'image', {
    metadata: { ownerId: String(ownerId), contentType: file.mimetype },
  });
  await new Promise((resolve, reject) => {
    stream.once('error', reject);
    stream.once('finish', resolve);
    stream.end(file.buffer);
  });
  return { url: imageUrl(id), fileId: String(id) };
}

async function verifyImages(images = [], existing = [], ownerId, max = 8) {
  if (!Array.isArray(images)) throw httpError(400, 'images must be an array');
  if (images.length > max) throw httpError(400, `Maximum ${max} photos allowed`);

  const out = [];
  for (const image of images) {
    if (!image || !image.url) throw httpError(400, 'Invalid image data');
    const old = existing.find((item) => item.url === image.url);
    if (old) {
      out.push({ url: old.url, fileId: old.fileId || '' });
      continue;
    }
    if (!mongoose.isValidObjectId(image.fileId)) throw httpError(400, 'Upload each image before saving');
    const id = new mongoose.Types.ObjectId(image.fileId);
    const file = await getBucket().find({ _id: id }).next();
    if (!file || String(file.metadata?.ownerId) !== String(ownerId)) {
      throw httpError(400, 'Image not found or does not belong to this account');
    }
    out.push({ url: imageUrl(id), fileId: String(id) });
  }
  return out;
}

async function deleteImages(fileIds = []) {
  const ids = fileIds.filter((id) => mongoose.isValidObjectId(id));
  if (!ids.length) return;
  const bucket = getBucket();
  await Promise.all(ids.map((id) => bucket.delete(new mongoose.Types.ObjectId(id))));
}

module.exports = { BUCKET_NAME, MAX_FILE_SIZE, ALLOWED_TYPES, getBucket, saveImage, verifyImages, deleteImages };
