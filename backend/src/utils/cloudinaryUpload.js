const { cloudinary, ensureCloudinaryConfigured } = require('../config/cloudinary');
const AppError = require('./AppError');

const CLOUDINARY_FOLDERS = {
  PROFILES: 'pg-finder/profiles',
  PROPERTIES: 'pg-finder/properties',
};

/**
 * Upload an in-memory image buffer to Cloudinary under the specified folder.
 */
const uploadImageBuffer = (buffer, { folder }) => {
  ensureCloudinaryConfigured();

  if (!buffer || !Buffer.isBuffer(buffer)) {
    return Promise.reject(new AppError('Valid image file buffer is required.', 400));
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error || !result?.secure_url || !result?.public_id) {
          return reject(
            new AppError(
              error?.message ? `Image upload failed: ${error.message}` : 'Image upload failed.',
              502
            )
          );
        }

        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
};

/**
 * Upload multiple image buffers to Cloudinary; cleans up partial uploads if one fails.
 */
const uploadMultipleImageBuffers = async (files, { folder }) => {
  if (!Array.isArray(files) || files.length === 0) {
    return [];
  }

  const uploaded = [];
  try {
    for (const file of files) {
      const asset = await uploadImageBuffer(file.buffer, { folder });
      uploaded.push(asset);
    }
    return uploaded;
  } catch (error) {
    if (uploaded.length > 0) {
      await deleteCloudinaryAssets(uploaded.map((item) => item.publicId));
    }
    throw error;
  }
};

/**
 * Delete a single Cloudinary asset by its server-verified publicId.
 */
const deleteCloudinaryAsset = async (publicId) => {
  if (!publicId || typeof publicId !== 'string') {
    return { deleted: false };
  }

  ensureCloudinaryConfigured();

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: 'image',
    });
    return { deleted: result?.result === 'ok' || result?.result === 'not found', result };
  } catch (error) {
    console.error(`[cloudinary] Failed to delete asset ${publicId}:`, error.message);
    return { deleted: false, error: error.message };
  }
};

/**
 * Best-effort cleanup of multiple Cloudinary assets.
 */
const deleteCloudinaryAssets = async (publicIds) => {
  if (!Array.isArray(publicIds) || publicIds.length === 0) {
    return;
  }

  const validIds = publicIds.filter((id) => typeof id === 'string' && id.trim().length > 0);
  if (validIds.length === 0) {
    return;
  }

  await Promise.allSettled(validIds.map((id) => deleteCloudinaryAsset(id)));
};

module.exports = {
  CLOUDINARY_FOLDERS,
  uploadImageBuffer,
  uploadMultipleImageBuffers,
  deleteCloudinaryAsset,
  deleteCloudinaryAssets,
};
