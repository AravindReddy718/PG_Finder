const express = require('express');
const propertyController = require('./property.controller');
const { protect } = require('../../middleware/auth.middleware');
const { authorizeRoles } = require('../../middleware/role.middleware');
const { uploadPropertyImages } = require('../../middleware/upload.middleware');

const router = express.Router();

// Public discovery endpoints (registered before /:id and owner middleware)
router.get('/featured', propertyController.getFeaturedOverview);
router.get('/search', propertyController.searchProperties);
router.get('/compare', propertyController.getComparisonProperties);
router.get('/public/:id', propertyController.getPublicPropertyDetails);

// Owner-protected property management endpoints
router.use(protect, authorizeRoles('owner'));

router.get('/mine', propertyController.getMyProperties);
router.post('/', uploadPropertyImages, propertyController.createProperty);
router.get('/:id', propertyController.getMyPropertyById);
router.put('/:id', uploadPropertyImages, propertyController.updateMyProperty);
router.patch('/:id/availability', propertyController.updateMyPropertyAvailability);
router.delete('/:id', propertyController.deleteMyProperty);

module.exports = router;
