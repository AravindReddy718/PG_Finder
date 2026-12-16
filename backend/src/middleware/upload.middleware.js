const multer = require('multer');
const AppError = require('../utils/AppError');

const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_PROPERTY_IMAGES = 10;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_FILE_SIZE,
    files: MAX_PROPERTY_IMAGES,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      return cb(
        new AppError('Invalid image format. Only JPEG, PNG, and WebP images are allowed.', 400)
      );
    }
    return cb(null, true);
  },
});

const uploadProfileImage = upload.single('image');
const uploadPropertyImages = upload.array('images', MAX_PROPERTY_IMAGES);

module.exports = {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_FILE_SIZE,
  MAX_PROPERTY_IMAGES,
  uploadProfileImage,
  uploadPropertyImages,
};
