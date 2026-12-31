const wishlistService = require('./wishlist.service');

const addWishlistItem = async (req, res, next) => {
  try {
    const result = await wishlistService.addToWishlist({
      tenantId: req.user._id,
      propertyId: req.params.propertyId,
    });
    return res.status(200).json({
      success: true,
      message: 'PG saved to your wishlist.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const removeWishlistItem = async (req, res, next) => {
  try {
    const result = await wishlistService.removeFromWishlist({
      tenantId: req.user._id,
      propertyId: req.params.propertyId,
    });
    return res.status(200).json({
      success: true,
      message: 'PG removed from your wishlist.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const getMyWishlist = async (req, res, next) => {
  try {
    const result = await wishlistService.getTenantWishlist(req.user._id);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  addWishlistItem,
  removeWishlistItem,
  getMyWishlist,
};
