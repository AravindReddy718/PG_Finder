const express = require('express');
const notificationController = require('./notification.controller');
const { protect } = require('../../middleware/auth.middleware');
const { authorizeRoles } = require('../../middleware/role.middleware');

const router = express.Router();

router.use(protect, authorizeRoles('tenant', 'owner', 'admin'));

router.get('/', notificationController.getMyNotifications);
router.patch('/read-all', notificationController.readAll);
router.patch('/:id/read', notificationController.readOne);

module.exports = router;
