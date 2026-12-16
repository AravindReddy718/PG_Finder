const express = require('express');
const propertyController = require('./property.controller');
const { protect } = require('../../middleware/auth.middleware');
const { authorizeRoles } = require('../../middleware/role.middleware');
const { uploadPropertyImages } = require('../../middleware/upload.middleware');

const router = express.Router();

// All property management endpoints require an authenticated, active, approved PG Owner.
router.use(protect, authorizeRoles('owner'));

router.get('/mine', propertyController.getMyProperties);
router.post('/', uploadPropertyImages, propertyController.createProperty);
router.get('/:id', propertyController.getMyPropertyById);
router.put('/:id', uploadPropertyImages, propertyController.updateMyProperty);
router.delete('/:id', propertyController.deleteMyProperty);

module.exports = router;
