const propertyService = require('./property.service');

const getFeaturedOverview = async (req, res, next) => {
  try {
    const result = await propertyService.getFeaturedOverview(req.query.limit);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const searchProperties = async (req, res, next) => {
  try {
    const result = await propertyService.searchPublicProperties(req.query);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const getPublicPropertyDetails = async (req, res, next) => {
  try {
    const property = await propertyService.getPublicPropertyById(req.params.id);
    return res.status(200).json({
      success: true,
      data: { property },
    });
  } catch (error) {
    return next(error);
  }
};

const getComparisonProperties = async (req, res, next) => {
  try {
    const result = await propertyService.getPublicPropertiesForComparison(req.query.ids);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const createProperty = async (req, res, next) => {
  try {
    const property = await propertyService.createOwnerProperty({
      ownerId: req.user._id,
      body: req.body,
      files: req.files || [],
    });

    return res.status(201).json({
      success: true,
      message: 'PG accommodation created successfully.',
      data: { property },
    });
  } catch (error) {
    return next(error);
  }
};

const getMyProperties = async (req, res, next) => {
  try {
    const result = await propertyService.listOwnerProperties(req.user._id);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const getMyPropertyById = async (req, res, next) => {
  try {
    const property = await propertyService.getOwnerPropertyById({
      propertyId: req.params.id,
      ownerId: req.user._id,
    });

    return res.status(200).json({
      success: true,
      data: { property },
    });
  } catch (error) {
    return next(error);
  }
};

const updateMyProperty = async (req, res, next) => {
  try {
    const property = await propertyService.updateOwnerProperty({
      propertyId: req.params.id,
      ownerId: req.user._id,
      body: req.body,
      files: req.files || [],
    });

    return res.status(200).json({
      success: true,
      message: 'PG accommodation updated successfully.',
      data: { property },
    });
  } catch (error) {
    return next(error);
  }
};

const updateMyPropertyAvailability = async (req, res, next) => {
  try {
    const property = await propertyService.updateOwnerPropertyAvailability({
      propertyId: req.params.id,
      ownerId: req.user._id,
      roomPricing: req.body?.roomPricing,
    });

    return res.status(200).json({
      success: true,
      message: 'Room availability updated successfully.',
      data: { property },
    });
  } catch (error) {
    return next(error);
  }
};

const deleteMyProperty = async (req, res, next) => {
  try {
    await propertyService.deleteOwnerProperty({
      propertyId: req.params.id,
      ownerId: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: 'PG accommodation deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getFeaturedOverview,
  searchProperties,
  getPublicPropertyDetails,
  getComparisonProperties,
  createProperty,
  getMyProperties,
  getMyPropertyById,
  updateMyProperty,
  updateMyPropertyAvailability,
  deleteMyProperty,
};
