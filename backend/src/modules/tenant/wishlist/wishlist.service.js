const mongoose = require('mongoose');
const { Wishlist } = require('../../../models/Wishlist');
const { Property } = require('../../../models/Property');
const { formatPublicProperty } = require('../../properties/property.service');
const AppError = require('../../../utils/AppError');

const addToWishlist = async ({ tenantId, propertyId }) => {
  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    throw new AppError('Invalid property ID.', 400);
  }

  const property = await Property.findOne({
    _id: propertyId,
    listingStatus: 'active',
  });

  if (!property) {
    throw new AppError('PG accommodation not found or unavailable.', 404);
  }

  const entry = await Wishlist.findOneAndUpdate(
    { tenant: tenantId, property: property._id },
    { $setOnInsert: { tenant: tenantId, property: property._id } },
    { upsert: true, returnDocument: 'after' }
  );

  return {
    id: entry._id.toString(),
    savedAt: entry.createdAt,
    property: formatPublicProperty(property, { includeFullDetails: false }),
  };
};

const removeFromWishlist = async ({ tenantId, propertyId }) => {
  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    throw new AppError('Invalid property ID.', 400);
  }

  const deleted = await Wishlist.findOneAndDelete({
    tenant: tenantId,
    property: propertyId,
  });

  return {
    removed: Boolean(deleted),
    propertyId,
  };
};

const getTenantWishlist = async (tenantId) => {
  const entries = await Wishlist.find({ tenant: tenantId })
    .sort({ createdAt: -1 })
    .populate({
      path: 'property',
      select:
        'name propertyType address city locality nearbyLandmarks latitude longitude monthlyRent securityDeposit roomTypes roomPricing genderPreference foodAvailability amenities images listingStatus isVerified createdAt',
    });

  const danglingIds = [];
  const properties = [];
  let unavailableCount = 0;

  for (const entry of entries) {
    if (!entry.property) {
      danglingIds.push(entry._id);
      unavailableCount += 1;
      continue;
    }
    if (entry.property.listingStatus !== 'active') {
      unavailableCount += 1;
      continue;
    }
    properties.push({
      ...formatPublicProperty(entry.property, { includeFullDetails: false }),
      savedAt: entry.createdAt,
    });
  }

  if (danglingIds.length > 0) {
    await Wishlist.deleteMany({ _id: { $in: danglingIds } });
  }

  return {
    properties,
    propertyIds: properties.map((p) => p.id),
    count: properties.length,
    unavailableCount,
  };
};

module.exports = {
  addToWishlist,
  removeFromWishlist,
  getTenantWishlist,
};
