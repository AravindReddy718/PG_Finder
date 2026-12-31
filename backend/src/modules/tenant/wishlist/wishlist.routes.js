const express = require('express');
const wishlistController = require('./wishlist.controller');
const { protect } = require('../../../middleware/auth.middleware');
const { authorizeRoles } = require('../../../middleware/role.middleware');

const router = express.Router();

router.use(protect, authorizeRoles('tenant'));

router.get('/', wishlistController.getMyWishlist);
router.post('/:propertyId', wishlistController.addWishlistItem);
router.delete('/:propertyId', wishlistController.removeWishlistItem);

module.exports = router;
