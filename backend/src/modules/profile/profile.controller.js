const profileService = require('./profile.service');

const getMyProfile = async (req, res, next) => {
  try {
    const profile = await profileService.getUserProfile(req.user._id);
    return res.status(200).json({
      success: true,
      data: { user: profile },
    });
  } catch (error) {
    return next(error);
  }
};

const updateMyProfile = async (req, res, next) => {
  try {
    const profile = await profileService.updateUserProfile(req.user._id, req.body);
    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user: profile },
    });
  } catch (error) {
    return next(error);
  }
};

const uploadMyProfilePicture = async (req, res, next) => {
  try {
    const profile = await profileService.updateProfilePicture(req.user._id, req.file);
    return res.status(200).json({
      success: true,
      message: 'Profile picture updated successfully.',
      data: { user: profile },
    });
  } catch (error) {
    return next(error);
  }
};

const removeMyProfilePicture = async (req, res, next) => {
  try {
    const profile = await profileService.deleteProfilePicture(req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Profile picture removed.',
      data: { user: profile },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
  uploadMyProfilePicture,
  removeMyProfilePicture,
};
