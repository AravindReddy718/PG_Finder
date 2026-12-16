const express = require('express');
const adminOwnerController = require('./adminOwner.controller');
const { protect } = require('../../../middleware/auth.middleware');
const { authorizeRoles } = require('../../../middleware/role.middleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/', adminOwnerController.getOwnerApplications);
router.patch('/:id/approve', adminOwnerController.approveOwner);
router.patch('/:id/reject', adminOwnerController.rejectOwner);

module.exports = router;
