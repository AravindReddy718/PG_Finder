const express = require('express');
const profileController = require('./profile.controller');
const { protect } = require('../../middleware/auth.middleware');
const { authorizeRoles } = require('../../middleware/role.middleware');
const { uploadProfileImage } = require('../../middleware/upload.middleware');

const router = express.Router();

router.use(protect, authorizeRoles('tenant', 'owner', 'admin'));

router.get('/', profileController.getMyProfile);
router.put('/', profileController.updateMyProfile);
router.put('/picture', uploadProfileImage, profileController.uploadMyProfilePicture);
router.delete('/picture', profileController.removeMyProfilePicture);

module.exports = router;
