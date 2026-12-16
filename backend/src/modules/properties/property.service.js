const mongoose = require('mongoose');
const {
  Property,
  PROPERTY_TYPES,
  ROOM_TYPES,
  GENDER_PREFERENCES,
  FOOD_AVAILABILITY,
  LISTING_STATUSES,
} = require('../../models/Property');
const AppError = require('../../utils/AppError');
const { MAX_PROPERTY_IMAGES } = require('../../middleware/upload.middleware');
const {
  CLOUDINARY_FOLDERS,
  uploadMultipleImageBuffers,
  deleteCloudinaryAssets,
} = require('../../utils/cloudinaryUpload');

const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const parseStringList = (value) => {
  if (value === undefined || value === null || value === '') return [];
  if (Array.isArray(value)) {
    return [
      ...new Set(
        value.map((item) => String(item).trim()).filter(Boolean)
      ),
    ];
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return [...new Set(parsed.map((item) => String(item).trim()).filter(Boolean))];
        }
      } catch {
        // Fall through to comma-separated parsing
      }
    }
    return [...new Set(trimmed.split(',').map((item) => item.trim()).filter(Boolean))];
  }
  return [];
};

const parseContactDetails = (body) => {
  let contact = body.contactDetails;
  if (typeof contact === 'string') {
    try {
      contact = JSON.parse(contact);
    } catch {
      contact = null;
    }
  }

  const phone = String(contact?.phone ?? body.contactPhone ?? '').trim();
  const email = String(contact?.email ?? body.contactEmail ?? '').trim().toLowerCase();

  if (!phone || !PHONE_REGEX.test(phone)) {
    throw new AppError('A valid contact phone number (7–20 digits) is required.', 400);
  }
  if (email && !EMAIL_REGEX.test(email)) {
    throw new AppError('Please provide a valid contact email address.', 400);
  }

  return { phone, email };
};

const parseNumericField = (value, fieldLabel, { min = 0 } = {}) => {
  const num = Number(value);
  if (value === undefined || value === null || value === '' || !Number.isFinite(num) || num < min) {
    throw new AppError(`${fieldLabel} must be a valid number at least ${min}.`, 400);
  }
  return num;
};

const buildValidatedPropertyData = (body, { isPartial = false, existing = null } = {}) => {
  const data = {};

  if (!isPartial || body.name !== undefined) {
    const name = String(body.name || '').trim();
    if (name.length < 3 || name.length > 120) {
      throw new AppError('Property name must be between 3 and 120 characters.', 400);
    }
    data.name = name;
  }

  if (!isPartial || body.description !== undefined) {
    const description = String(body.description || '').trim();
    if (description.length < 10 || description.length > 2000) {
      throw new AppError('Description must be between 10 and 2000 characters.', 400);
    }
    data.description = description;
  }

  if (!isPartial || body.propertyType !== undefined) {
    const propertyType = String(body.propertyType || 'pg').trim().toLowerCase();
    if (!PROPERTY_TYPES.includes(propertyType)) {
      throw new AppError('Property type must be pg, hostel, or coliving.', 400);
    }
    data.propertyType = propertyType;
  }

  if (!isPartial || body.address !== undefined) {
    const address = String(body.address || '').trim();
    if (address.length < 5 || address.length > 250) {
      throw new AppError('Address must be between 5 and 250 characters.', 400);
    }
    data.address = address;
  }

  if (!isPartial || body.city !== undefined) {
    const city = String(body.city || '').trim();
    if (city.length < 2 || city.length > 80) {
      throw new AppError('City must be between 2 and 80 characters.', 400);
    }
    data.city = city;
  }

  if (!isPartial || body.locality !== undefined) {
    const locality = String(body.locality || '').trim();
    if (locality.length < 2 || locality.length > 100) {
      throw new AppError('Locality must be between 2 and 100 characters.', 400);
    }
    data.locality = locality;
  }

  if (!isPartial || body.monthlyRent !== undefined) {
    data.monthlyRent = parseNumericField(body.monthlyRent, 'Monthly rent', { min: 500 });
  }

  if (!isPartial || body.securityDeposit !== undefined) {
    data.securityDeposit = parseNumericField(body.securityDeposit, 'Security deposit', { min: 0 });
  }

  if (!isPartial || body.roomTypes !== undefined) {
    const roomTypes = parseStringList(body.roomTypes).map((r) => r.toLowerCase());
    if (roomTypes.length === 0 || roomTypes.some((r) => !ROOM_TYPES.includes(r))) {
      throw new AppError(
        'Select at least one valid room type (single, double, triple, or dormitory).',
        400
      );
    }
    data.roomTypes = roomTypes;
  }

  if (!isPartial || body.amenities !== undefined) {
    data.amenities = parseStringList(body.amenities);
  }

  if (!isPartial || body.genderPreference !== undefined) {
    const genderPreference = String(body.genderPreference || '').trim().toLowerCase();
    if (!GENDER_PREFERENCES.includes(genderPreference)) {
      throw new AppError('Gender preference must be male, female, or co-living.', 400);
    }
    data.genderPreference = genderPreference;
  }

  if (!isPartial || body.foodAvailability !== undefined) {
    const foodAvailability = String(body.foodAvailability || 'included').trim().toLowerCase();
    if (!FOOD_AVAILABILITY.includes(foodAvailability)) {
      throw new AppError(
        'Food availability must be included, optional, or not_available.',
        400
      );
    }
    data.foodAvailability = foodAvailability;
  }

  if (
    !isPartial ||
    body.contactDetails !== undefined ||
    body.contactPhone !== undefined ||
    body.contactEmail !== undefined
  ) {
    const fallbackBody = {
      contactDetails: body.contactDetails,
      contactPhone: body.contactPhone ?? existing?.contactDetails?.phone,
      contactEmail: body.contactEmail ?? existing?.contactDetails?.email,
    };
    data.contactDetails = parseContactDetails(fallbackBody);
  }

  if (body.listingStatus !== undefined) {
    const listingStatus = String(body.listingStatus).trim().toLowerCase();
    if (!LISTING_STATUSES.includes(listingStatus)) {
      throw new AppError('Listing status must be active, pending, or inactive.', 400);
    }
    data.listingStatus = listingStatus;
  }

  return data;
};

const findOwnedPropertyOrFail = async (propertyId, ownerId) => {
  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    throw new AppError('Invalid property ID.', 400);
  }

  const property = await Property.findById(propertyId);
  if (!property) {
    throw new AppError('PG accommodation not found.', 404);
  }

  if (property.owner.toString() !== ownerId.toString()) {
    throw new AppError('You do not have permission to access or modify this property.', 403);
  }

  return property;
};

const createOwnerProperty = async ({ ownerId, body, files = [] }) => {
  const validated = buildValidatedPropertyData(body, { isPartial: false });

  if (files.length > MAX_PROPERTY_IMAGES) {
    throw new AppError(`You can upload at most ${MAX_PROPERTY_IMAGES} property images.`, 400);
  }

  const uploadedImages = await uploadMultipleImageBuffers(files, {
    folder: CLOUDINARY_FOLDERS.PROPERTIES,
  });

  try {
    const property = await Property.create({
      ...validated,
      owner: ownerId,
      images: uploadedImages,
    });
    return property;
  } catch (error) {
    if (uploadedImages.length > 0) {
      await deleteCloudinaryAssets(uploadedImages.map((img) => img.publicId));
    }
    throw error;
  }
};

const listOwnerProperties = async (ownerId) => {
  const properties = await Property.find({ owner: ownerId }).sort({ createdAt: -1 });

  const stats = properties.reduce(
    (acc, item) => {
      acc.total += 1;
      if (item.listingStatus === 'active') acc.active += 1;
      else if (item.listingStatus === 'pending') acc.pending += 1;
      else if (item.listingStatus === 'inactive') acc.inactive += 1;
      return acc;
    },
    { total: 0, active: 0, pending: 0, inactive: 0 }
  );

  return { properties, stats };
};

const getOwnerPropertyById = async ({ propertyId, ownerId }) =>
  findOwnedPropertyOrFail(propertyId, ownerId);

const updateOwnerProperty = async ({ propertyId, ownerId, body, files = [] }) => {
  const property = await findOwnedPropertyOrFail(propertyId, ownerId);
  const validated = buildValidatedPropertyData(body, { isPartial: true, existing: property });

  const removePublicIds = parseStringList(body.removePublicIds);
  const replacePublicIds = parseStringList(body.replacePublicIds);

  const existingPublicIds = new Set(property.images.map((img) => img.publicId));

  // Reject any publicId not belonging to this property in MongoDB.
  for (const id of [...removePublicIds, ...replacePublicIds]) {
    if (!existingPublicIds.has(id)) {
      throw new AppError('One or more image references do not belong to this property.', 400);
    }
  }

  if (replacePublicIds.length > files.length) {
    throw new AppError(
      'Replacement image files must match the number of images marked for replacement.',
      400
    );
  }

  const removeSet = new Set(removePublicIds);
  const replaceSet = new Set(replacePublicIds);

  const keptCount = property.images.filter(
    (img) => !removeSet.has(img.publicId) && !replaceSet.has(img.publicId)
  ).length;
  const resultingCount = keptCount + files.length;

  if (resultingCount > MAX_PROPERTY_IMAGES) {
    throw new AppError(
      `A property can have at most ${MAX_PROPERTY_IMAGES} images (currently resulting in ${resultingCount}).`,
      400
    );
  }

  // Upload new images first before mutating DB or deleting old Cloudinary assets.
  const uploadedImages = await uploadMultipleImageBuffers(files, {
    folder: CLOUDINARY_FOLDERS.PROPERTIES,
  });

  const replacementMap = new Map();
  replacePublicIds.forEach((oldId, index) => {
    replacementMap.set(oldId, uploadedImages[index]);
  });
  const appendedImages = uploadedImages.slice(replacePublicIds.length);

  const nextImages = [];
  for (const img of property.images) {
    if (replacementMap.has(img.publicId)) {
      nextImages.push(replacementMap.get(img.publicId));
    } else if (!removeSet.has(img.publicId)) {
      nextImages.push(img);
    }
  }
  nextImages.push(...appendedImages);

  Object.assign(property, validated);
  property.images = nextImages;

  try {
    await property.save();
  } catch (error) {
    if (uploadedImages.length > 0) {
      await deleteCloudinaryAssets(uploadedImages.map((img) => img.publicId));
    }
    throw error;
  }

  const oldIdsToDelete = [...new Set([...removePublicIds, ...replacePublicIds])];
  if (oldIdsToDelete.length > 0) {
    await deleteCloudinaryAssets(oldIdsToDelete);
  }

  return property;
};

const deleteOwnerProperty = async ({ propertyId, ownerId }) => {
  const property = await findOwnedPropertyOrFail(propertyId, ownerId);
  const assetIds = property.images.map((img) => img.publicId);

  await property.deleteOne();

  if (assetIds.length > 0) {
    await deleteCloudinaryAssets(assetIds);
  }

  return { deletedId: propertyId };
};

module.exports = {
  createOwnerProperty,
  listOwnerProperties,
  getOwnerPropertyById,
  updateOwnerProperty,
  deleteOwnerProperty,
};
