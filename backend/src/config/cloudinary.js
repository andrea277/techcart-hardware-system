const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

async function uploadImageBuffer(buffer, mimetype) {
  const isConfigured =
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_CLOUD_NAME !== 'demo' &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_KEY !== 'demo' &&
    process.env.CLOUDINARY_API_SECRET &&
    process.env.CLOUDINARY_API_SECRET !== 'demo';

  const base64String = `data:${mimetype};base64,${buffer.toString('base64')}`;

  if (!isConfigured) {
    return base64String;
  }

  const result = await cloudinary.uploader.upload(base64String, {
    folder: 'techcart_products'
  });
  return result.secure_url;
}

module.exports = { cloudinary, uploadImageBuffer };