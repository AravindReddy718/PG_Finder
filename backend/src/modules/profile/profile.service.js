const { User } = require('../../models/User');
const AppError = require('../../utils/AppError');
const {
  CLOUDINARY_FOLDERS,
  uploadImageBuffer,
  deleteCloudinaryAsset,
} = require('../../utils/cloudinaryUpload');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

const getUserProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  return user.toSafeObject();
};

const updateUserProfile = async (userId, payload = {}) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  // Strictly allow only safe editable profile fields (prevent mass assignment).
  if (payload.name !== undefined) {
    const trimmedName = typeof payload.name === 'string' ? payload.name.trim() : '';
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      throw new AppError('Full name must be between 2 and 80 characters.', 400);
    }
    user.name = trimmedName;
  }

  if (payload.email !== undefined) {
    const normalizedEmail =
      typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      throw new AppError('Please provide a valid email address.', 400);
    }

    if (normalizedEmail !== user.email) {
      const existing = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (existing) {
        throw new AppError('An account with this email already exists.', 409);
      }
      user.email = normalizedEmail;
      user.isVerified = false;
    }
  }

  if (payload.phone !== undefined) {
    const trimmedPhone = typeof payload.phone === 'string' ? payload.phone.trim() : '';
    if (trimmedPhone && !PHONE_REGEX.test(trimmedPhone)) {
      throw new AppError('Please provide a valid phone number (7–20 digits/symbols).', 400);
    }
    user.phone = trimmedPhone;
  }

  if (payload.bio !== undefined) {
    const trimmedBio = typeof payload.bio === 'string' ? payload.bio.trim() : '';
    if (trimmedBio.length > 500) {
      throw new AppError('Bio cannot exceed 500 characters.', 400);
    }
    user.bio = trimmedBio;
  }

  await user.save();
  return user.toSafeObject();
};

const updateProfilePicture = async (userId, file) => {
  if (!file || !file.buffer) {
    throw new AppError('Please select an image file to upload.', 400);
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const oldPublicId = user.profileImage?.publicId || '';

  // Upload the replacement image first before removing the previous asset.
  const uploaded = await uploadImageBuffer(file.buffer, {
    folder: CLOUDINARY_FOLDERS.PROFILES,
  });

  user.profileImage = {
    url: uploaded.url,
    publicId: uploaded.publicId,
  };
  user.avatar = uploaded.url;

  try {
    await user.save();
  } catch (error) {
    await deleteCloudinaryAsset(uploaded.publicId);
    throw error;
  }

  if (oldPublicId && oldPublicId !== uploaded.publicId) {
    await deleteCloudinaryAsset(oldPublicId);
  }

  return user.toSafeObject();
};

const deleteProfilePicture = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const oldPublicId = user.profileImage?.publicId || '';

  user.profileImage = { url: '', publicId: '' };
  user.avatar = '';
  await user.save();

  if (oldPublicId) {
    await deleteCloudinaryAsset(oldPublicId);
  }

  return user.toSafeObject();
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  updateProfilePicture,
  deleteProfilePicture,
};
