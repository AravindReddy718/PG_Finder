const mongoose = require('mongoose');
const {
  Property,
  PROPERTY_TYPES,
  ROOM_TYPES,
  GENDER_PREFERENCES,
  FOOD_AVAILABILITY,
  DIET_TYPES,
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
const ALLOWED_SORT_OPTIONS = ['rent_asc', 'rent_desc', 'newest'];

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const sanitizeSearchTerm = (value, maxLength = 100) => {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
};

const parseStringList = (value, { maxItems = 30, maxItemLength = 200 } = {}) => {
  if (value === undefined || value === null || value === '') return [];
  let items = [];

  if (Array.isArray(value)) {
    items = value.map((item) => String(item).trim()).filter(Boolean);
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          items = parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        items = trimmed.split(',').map((item) => item.trim()).filter(Boolean);
      }
    } else {
      items = trimmed.split(',').map((item) => item.trim()).filter(Boolean);
    }
  }

  return [...new Set(items.map((item) => item.slice(0, maxItemLength)))].slice(0, maxItems);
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

const parseCoordinates = (body) => {
  const rawLat = body.latitude;
  const rawLng = body.longitude;

  const isEmpty = (val) =>
    val === undefined || val === null || String(val).trim() === '' || String(val).trim() === 'null';

  const latEmpty = isEmpty(rawLat);
  const lngEmpty = isEmpty(rawLng);

  if (latEmpty && lngEmpty) {
    return { latitude: null, longitude: null };
  }

  if (latEmpty !== lngEmpty) {
    throw new AppError('Both latitude and longitude must be provided together.', 400);
  }

  const latitude = Number(rawLat);
  const longitude = Number(rawLng);

  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new AppError('Latitude must be a valid number between -90 and 90.', 400);
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new AppError('Longitude must be a valid number between -180 and 180.', 400);
  }

  return { latitude, longitude };
};

const getRoomAvailabilityStatus = (entry) => {
  const totalBeds = entry?.totalBeds;
  const occupiedBeds = entry?.occupiedBeds;
  const hasReliableCounts =
    Number.isInteger(totalBeds) &&
    totalBeds >= 0 &&
    Number.isInteger(occupiedBeds) &&
    occupiedBeds >= 0 &&
    occupiedBeds <= totalBeds;

  if (!hasReliableCounts) {
    return {
      hasAvailabilityData: false,
      totalBeds: null,
      occupiedBeds: null,
      availableBeds: null,
      availabilityStatus: 'not_provided',
    };
  }

  const availableBeds = totalBeds - occupiedBeds;
  let availabilityStatus = 'available';
  if (availableBeds === 0) {
    availabilityStatus = 'fully_occupied';
  } else if (availableBeds <= 2) {
    availabilityStatus = 'limited';
  }

  return {
    hasAvailabilityData: true,
    totalBeds,
    occupiedBeds,
    availableBeds,
    availabilityStatus,
  };
};

const formatRoomPricingEntry = (entry) => ({
  roomType: entry.roomType,
  rent: typeof entry.rent === 'number' && Number.isFinite(entry.rent) ? entry.rent : null,
  ...getRoomAvailabilityStatus(entry),
});

const buildAvailabilitySummary = (propertyDoc) => {
  const configuredSet = new Set(propertyDoc.roomTypes || []);
  const formatted = (propertyDoc.roomPricing || [])
    .filter((entry) => configuredSet.size === 0 || configuredSet.has(entry.roomType))
    .map(formatRoomPricingEntry);

  const reliable = formatted.filter((entry) => entry.hasAvailabilityData);
  if (reliable.length === 0) {
    return {
      hasAvailabilityData: false,
      totalBeds: null,
      occupiedBeds: null,
      availableBeds: null,
      availabilityStatus: 'not_provided',
    };
  }

  const totalBeds = reliable.reduce((sum, item) => sum + item.totalBeds, 0);
  const occupiedBeds = reliable.reduce((sum, item) => sum + item.occupiedBeds, 0);
  const availableBeds = totalBeds - occupiedBeds;

  let availabilityStatus = 'available';
  if (availableBeds === 0) {
    availabilityStatus = 'fully_occupied';
  } else if (availableBeds <= 2) {
    availabilityStatus = 'limited';
  }

  return {
    hasAvailabilityData: true,
    totalBeds,
    occupiedBeds,
    availableBeds,
    availabilityStatus,
  };
};

const parseNonNegativeInteger = (value, fieldLabel) => {
  const num = Number(value);
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    typeof value === 'boolean' ||
    !Number.isInteger(num) ||
    num < 0
  ) {
    throw new AppError(`${fieldLabel} must be a non-negative integer.`, 400);
  }
  return num;
};

const parseRoomPricing = (rawValue) => {
  if (rawValue === undefined || rawValue === null || rawValue === '') return [];
  let list = rawValue;
  if (typeof rawValue === 'string') {
    try {
      list = JSON.parse(rawValue);
    } catch {
      throw new AppError('Invalid roomPricing format.', 400);
    }
  }

  if (!Array.isArray(list)) {
    throw new AppError('roomPricing must be an array.', 400);
  }

  const seenRoomTypes = new Set();

  return list.map((entry) => {
    const roomType = String(entry?.roomType || '').trim().toLowerCase();
    if (!ROOM_TYPES.includes(roomType)) {
      throw new AppError('Invalid roomType in roomPricing.', 400);
    }
    if (seenRoomTypes.has(roomType)) {
      throw new AppError(`Duplicate roomType "${roomType}" in roomPricing.`, 400);
    }
    seenRoomTypes.add(roomType);

    let rent = null;
    if (entry?.rent !== undefined && entry?.rent !== null && entry?.rent !== '') {
      rent = parseNumericField(entry.rent, `Rent for ${roomType} room`, { min: 500 });
    }

    const hasTotal =
      entry?.totalBeds !== undefined && entry?.totalBeds !== null && entry?.totalBeds !== '';
    const hasOccupied =
      entry?.occupiedBeds !== undefined &&
      entry?.occupiedBeds !== null &&
      entry?.occupiedBeds !== '';

    if (hasTotal !== hasOccupied) {
      throw new AppError(
        `Both totalBeds and occupiedBeds must be provided together for ${roomType} room.`,
        400
      );
    }

    let totalBeds = null;
    let occupiedBeds = null;
    let availableBeds = null;

    if (hasTotal && hasOccupied) {
      totalBeds = parseNonNegativeInteger(entry.totalBeds, `Total beds for ${roomType} room`);
      occupiedBeds = parseNonNegativeInteger(
        entry.occupiedBeds,
        `Occupied beds for ${roomType} room`
      );
      if (occupiedBeds > totalBeds) {
        throw new AppError(
          `Occupied beds cannot exceed total beds for ${roomType} room.`,
          400
        );
      }
      availableBeds = totalBeds - occupiedBeds;
    }

    return { roomType, rent, totalBeds, occupiedBeds, availableBeds };
  });
};

const parseFoodDetails = (body, existingFoodDetails = null) => {
  let details = body.foodDetails;
  if (typeof details === 'string') {
    try {
      details = JSON.parse(details);
    } catch {
      details = null;
    }
  }

  const mealOptionsRaw = details?.mealOptions ?? body.mealOptions ?? existingFoodDetails?.mealOptions;
  const dietTypeRaw =
    details?.dietType ?? body.dietType ?? existingFoodDetails?.dietType ?? 'not_specified';

  const mealOptions = parseStringList(mealOptionsRaw, { maxItems: 10, maxItemLength: 60 });
  const dietType = String(dietTypeRaw || 'not_specified').trim().toLowerCase();

  if (!DIET_TYPES.includes(dietType)) {
    throw new AppError('Diet type must be veg, non_veg, both, or not_specified.', 400);
  }

  return { mealOptions, dietType };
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

  if (!isPartial || body.nearbyLandmarks !== undefined) {
    data.nearbyLandmarks = parseStringList(body.nearbyLandmarks, {
      maxItems: 20,
      maxItemLength: 120,
    });
  }

  if (body.latitude !== undefined || body.longitude !== undefined) {
    const coords = parseCoordinates({
      latitude: body.latitude !== undefined ? body.latitude : existing?.latitude,
      longitude: body.longitude !== undefined ? body.longitude : existing?.longitude,
    });
    data.latitude = coords.latitude;
    data.longitude = coords.longitude;
  }

  if (!isPartial || body.monthlyRent !== undefined) {
    data.monthlyRent = parseNumericField(body.monthlyRent, 'Monthly rent', { min: 500 });
  }

  if (!isPartial || body.securityDeposit !== undefined) {
    data.securityDeposit = parseNumericField(body.securityDeposit, 'Security deposit', { min: 0 });
  }

  if (!isPartial || body.additionalCharges !== undefined) {
    const charges = String(body.additionalCharges ?? '').trim();
    if (charges.length > 300) {
      throw new AppError('Additional charges cannot exceed 300 characters.', 400);
    }
    data.additionalCharges = charges;
  }

  if (!isPartial || body.roomTypes !== undefined) {
    const roomTypes = parseStringList(body.roomTypes).map((r) => r.toLowerCase());
    if (roomTypes.length === 0 || roomTypes.some((r) => !ROOM_TYPES.includes(r))) {
      throw new AppError(
        'Select at least one valid room type (single, double, triple, shared, or dormitory).',
        400
      );
    }
    data.roomTypes = roomTypes;
  }

  if (!isPartial || body.roomPricing !== undefined) {
    data.roomPricing = parseRoomPricing(body.roomPricing);
  }

  if (!isPartial || body.amenities !== undefined) {
    data.amenities = parseStringList(body.amenities, { maxItems: 30, maxItemLength: 80 });
  }

  if (!isPartial || body.rules !== undefined) {
    data.rules = parseStringList(body.rules, { maxItems: 30, maxItemLength: 200 });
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
    body.foodDetails !== undefined ||
    body.mealOptions !== undefined ||
    body.dietType !== undefined
  ) {
    data.foodDetails = parseFoodDetails(body, existing?.foodDetails);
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

const formatPublicProperty = (propertyDoc, { includeFullDetails = false } = {}) => {
  const base = {
    id: propertyDoc._id.toString(),
    name: propertyDoc.name,
    propertyType: propertyDoc.propertyType,
    address: propertyDoc.address,
    city: propertyDoc.city,
    locality: propertyDoc.locality,
    nearbyLandmarks: propertyDoc.nearbyLandmarks || [],
    latitude:
      typeof propertyDoc.latitude === 'number' && Number.isFinite(propertyDoc.latitude)
        ? propertyDoc.latitude
        : null,
    longitude:
      typeof propertyDoc.longitude === 'number' && Number.isFinite(propertyDoc.longitude)
        ? propertyDoc.longitude
        : null,
    monthlyRent: propertyDoc.monthlyRent,
    securityDeposit: propertyDoc.securityDeposit,
    roomTypes: propertyDoc.roomTypes || [],
    availabilitySummary: buildAvailabilitySummary(propertyDoc),
    genderPreference: propertyDoc.genderPreference,
    foodAvailability: propertyDoc.foodAvailability,
    amenities: propertyDoc.amenities || [],
    images: (propertyDoc.images || []).map((img) => ({
      url: img.url,
      publicId: img.publicId,
    })),
    listingStatus: propertyDoc.listingStatus,
    isVerified: Boolean(propertyDoc.isVerified),
    createdAt: propertyDoc.createdAt,
  };

  if (!includeFullDetails) {
    return base;
  }

  return {
    ...base,
    description: propertyDoc.description,
    additionalCharges: propertyDoc.additionalCharges || '',
    roomPricing: (propertyDoc.roomPricing || []).map(formatRoomPricingEntry),
    foodDetails: {
      mealOptions: propertyDoc.foodDetails?.mealOptions || [],
      dietType: propertyDoc.foodDetails?.dietType || 'not_specified',
    },
    rules: propertyDoc.rules || [],
    contactDetails: {
      phone: propertyDoc.contactDetails?.phone || '',
      email: propertyDoc.contactDetails?.email || '',
    },
    ownerName: propertyDoc.owner?.name || 'Property Owner',
    updatedAt: propertyDoc.updatedAt,
  };
};

const buildAmenityRegex = (amenity) => {
  const normalized = amenity.trim();
  if (/^wi-?fi$/i.test(normalized)) {
    return /^wi-?fi$/i;
  }
  return new RegExp(`^${escapeRegex(normalized)}$`, 'i');
};

const searchPublicProperties = async (queryParams = {}) => {
  const city = sanitizeSearchTerm(queryParams.city);
  const locality = sanitizeSearchTerm(queryParams.locality);
  const landmark = sanitizeSearchTerm(queryParams.landmark);
  const generalQuery = sanitizeSearchTerm(queryParams.q);

  const sortBy = sanitizeSearchTerm(queryParams.sortBy || 'newest', 30) || 'newest';
  if (!ALLOWED_SORT_OPTIONS.includes(sortBy)) {
    throw new AppError('Invalid sortBy option. Use rent_asc, rent_desc, or newest.', 400);
  }

  const rawPage = queryParams.page === undefined ? 1 : Number(queryParams.page);
  const rawLimit = queryParams.limit === undefined ? 9 : Number(queryParams.limit);
  if (!Number.isInteger(rawPage) || rawPage < 1) {
    throw new AppError('Page must be a positive integer.', 400);
  }
  if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 50) {
    throw new AppError('Limit must be an integer between 1 and 50.', 400);
  }

  // Budget range validation
  let minRent = null;
  let maxRent = null;
  if (queryParams.minRent !== undefined && String(queryParams.minRent).trim() !== '') {
    minRent = Number(queryParams.minRent);
    if (!Number.isFinite(minRent) || minRent < 0) {
      throw new AppError('minRent must be a valid non-negative number.', 400);
    }
  }
  if (queryParams.maxRent !== undefined && String(queryParams.maxRent).trim() !== '') {
    maxRent = Number(queryParams.maxRent);
    if (!Number.isFinite(maxRent) || maxRent < 0) {
      throw new AppError('maxRent must be a valid non-negative number.', 400);
    }
  }
  if (minRent !== null && maxRent !== null && minRent > maxRent) {
    throw new AppError('Minimum rent cannot exceed maximum rent.', 400);
  }

  // Gender preference validation
  const genderPreference = sanitizeSearchTerm(queryParams.genderPreference, 30).toLowerCase();
  if (genderPreference && !GENDER_PREFERENCES.includes(genderPreference)) {
    throw new AppError('Invalid genderPreference. Use male, female, or co-living.', 400);
  }

  // Room sharing type validation
  const roomType = sanitizeSearchTerm(queryParams.roomType, 30).toLowerCase();
  if (roomType && !ROOM_TYPES.includes(roomType)) {
    throw new AppError(
      'Invalid roomType. Use single, double, triple, shared, or dormitory.',
      400
    );
  }

  // Food availability validation
  const rawFood = sanitizeSearchTerm(queryParams.foodAvailable, 20).toLowerCase();
  if (rawFood && !['true', 'false'].includes(rawFood)) {
    throw new AppError('foodAvailable must be true or false.', 400);
  }

  // Amenities (AND matching: every selected amenity must be present)
  const amenities = parseStringList(queryParams.amenities, { maxItems: 20, maxItemLength: 80 });

  // Minimum available beds filter
  let minAvailableBeds = null;
  if (
    queryParams.minAvailableBeds !== undefined &&
    String(queryParams.minAvailableBeds).trim() !== ''
  ) {
    minAvailableBeds = parseNonNegativeInteger(
      queryParams.minAvailableBeds,
      'minAvailableBeds'
    );
  }

  const page = rawPage;
  const limit = rawLimit;
  const skip = (page - 1) * limit;

  // Only active listings are publicly searchable; inactive and pending listings are excluded.
  const conditions = [{ listingStatus: 'active' }];

  if (city) {
    conditions.push({ city: new RegExp(escapeRegex(city), 'i') });
  }

  if (locality) {
    const localityRegex = new RegExp(escapeRegex(locality), 'i');
    conditions.push({
      $or: [{ locality: localityRegex }, { address: localityRegex }],
    });
  }

  if (landmark) {
    const landmarkRegex = new RegExp(escapeRegex(landmark), 'i');
    conditions.push({
      $or: [{ nearbyLandmarks: landmarkRegex }, { address: landmarkRegex }],
    });
  }

  if (generalQuery) {
    const qRegex = new RegExp(escapeRegex(generalQuery), 'i');
    conditions.push({
      $or: [
        { city: qRegex },
        { locality: qRegex },
        { address: qRegex },
        { nearbyLandmarks: qRegex },
        { name: qRegex },
      ],
    });
  }

  if (minRent !== null || maxRent !== null) {
    const rentCondition = {};
    if (minRent !== null) rentCondition.$gte = minRent;
    if (maxRent !== null) rentCondition.$lte = maxRent;
    conditions.push({ monthlyRent: rentCondition });
  }

  if (genderPreference) {
    conditions.push({ genderPreference });
  }

  if (roomType) {
    conditions.push({
      $or: [{ roomTypes: roomType }, { 'roomPricing.roomType': roomType }],
    });
  }

  if (rawFood === 'true') {
    conditions.push({ foodAvailability: { $in: ['included', 'optional'] } });
  } else if (rawFood === 'false') {
    conditions.push({ foodAvailability: 'not_available' });
  }

  if (amenities.length > 0) {
    conditions.push({
      amenities: { $all: amenities.map((item) => buildAmenityRegex(item)) },
    });
  }

  if (minAvailableBeds !== null && minAvailableBeds >= 1) {
    if (roomType) {
      conditions.push({
        roomPricing: {
          $elemMatch: {
            roomType,
            totalBeds: { $ne: null },
            occupiedBeds: { $ne: null },
            availableBeds: { $gte: minAvailableBeds },
          },
        },
      });
    } else {
      conditions.push({
        $expr: {
          $gte: [
            {
              $sum: {
                $map: {
                  input: {
                    $filter: {
                      input: { $ifNull: ['$roomPricing', []] },
                      as: 'rp',
                      cond: {
                        $and: [
                          { $ne: ['$$rp.totalBeds', null] },
                          { $ne: ['$$rp.occupiedBeds', null] },
                          { $gte: ['$$rp.availableBeds', 0] },
                        ],
                      },
                    },
                  },
                  as: 'validRp',
                  in: '$$validRp.availableBeds',
                },
              },
            },
            minAvailableBeds,
          ],
        },
      });
    }
  }

  const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };

  const sortMap = {
    rent_asc: { monthlyRent: 1, createdAt: -1 },
    rent_desc: { monthlyRent: -1, createdAt: -1 },
    newest: { createdAt: -1 },
  };

  const [docs, total] = await Promise.all([
    Property.find(filter)
      .select(
        'name propertyType address city locality nearbyLandmarks latitude longitude monthlyRent securityDeposit roomTypes roomPricing genderPreference foodAvailability amenities images listingStatus isVerified createdAt'
      )
      .sort(sortMap[sortBy])
      .skip(skip)
      .limit(limit),
    Property.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    properties: docs.map((doc) => formatPublicProperty(doc, { includeFullDetails: false })),
    pagination: {
      total,
      page,
      limit,
      totalPages,
    },
  };
};

const getPublicPropertyById = async (propertyId) => {
  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    throw new AppError('Invalid property ID.', 400);
  }

  const property = await Property.findOne({
    _id: propertyId,
    listingStatus: 'active',
  }).populate('owner', 'name');

  if (!property) {
    throw new AppError('PG accommodation not found or unavailable.', 404);
  }

  return formatPublicProperty(property, { includeFullDetails: true });
};

const getPublicPropertiesForComparison = async (idsParam) => {
  const rawIds = parseStringList(idsParam, { maxItems: 10, maxItemLength: 40 });
  if (rawIds.length === 0) {
    return { properties: [], unavailableIds: [] };
  }

  if (rawIds.length > 4) {
    throw new AppError('You can compare at most 4 PG properties at a time.', 400);
  }

  for (const id of rawIds) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('One or more property IDs are invalid.', 400);
    }
  }

  const docs = await Property.find({
    _id: { $in: rawIds },
    listingStatus: 'active',
  }).populate('owner', 'name');

  const docMap = new Map(docs.map((doc) => [doc._id.toString(), doc]));
  const properties = [];
  const unavailableIds = [];

  for (const id of rawIds) {
    const match = docMap.get(id);
    if (match) {
      properties.push(formatPublicProperty(match, { includeFullDetails: true }));
    } else {
      unavailableIds.push(id);
    }
  }

  return { properties, unavailableIds };
};

const updateOwnerPropertyAvailability = async ({ propertyId, ownerId, roomPricing }) => {
  const property = await findOwnedPropertyOrFail(propertyId, ownerId);

  if (!Array.isArray(roomPricing) || roomPricing.length === 0) {
    throw new AppError('roomPricing must be a non-empty array.', 400);
  }

  const configuredRoomTypes = new Set(property.roomTypes || []);
  const existingMap = new Map(
    (property.roomPricing || []).map((entry) => [entry.roomType, entry])
  );
  const seenRoomTypes = new Set();

  for (const entry of roomPricing) {
    const roomType = String(entry?.roomType || '').trim().toLowerCase();
    if (!ROOM_TYPES.includes(roomType)) {
      throw new AppError(`Invalid roomType "${roomType}".`, 400);
    }
    if (!configuredRoomTypes.has(roomType)) {
      throw new AppError(
        `Room type "${roomType}" is not configured on this property.`,
        400
      );
    }
    if (seenRoomTypes.has(roomType)) {
      throw new AppError(`Duplicate roomType "${roomType}" in availability update.`, 400);
    }
    seenRoomTypes.add(roomType);

    const totalBeds = parseNonNegativeInteger(entry?.totalBeds, `Total beds for ${roomType}`);
    const occupiedBeds = parseNonNegativeInteger(
      entry?.occupiedBeds,
      `Occupied beds for ${roomType}`
    );

    if (occupiedBeds > totalBeds) {
      throw new AppError(
        `Occupied beds (${occupiedBeds}) cannot exceed total beds (${totalBeds}) for ${roomType} room.`,
        400
      );
    }

    const existingEntry = existingMap.get(roomType);
    const availableBeds = totalBeds - occupiedBeds;

    existingMap.set(roomType, {
      roomType,
      rent:
        typeof existingEntry?.rent === 'number' && Number.isFinite(existingEntry.rent)
          ? existingEntry.rent
          : property.monthlyRent,
      totalBeds,
      occupiedBeds,
      availableBeds,
    });
  }

  const nextRoomPricing = Array.from(existingMap.values()).filter((entry) =>
    configuredRoomTypes.has(entry.roomType)
  );

  const updated = await Property.findOneAndUpdate(
    {
      _id: property._id,
      owner: ownerId,
      __v: property.__v,
    },
    {
      $set: { roomPricing: nextRoomPricing },
      $inc: { __v: 1 },
    },
    { returnDocument: 'after', runValidators: true }
  );

  if (!updated) {
    throw new AppError('Availability was modified concurrently. Please refresh and try again.', 409);
  }

  return updated;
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

const FEATURED_CITIES = ['Bengaluru', 'Hyderabad', 'Chennai', 'Pune', 'Vijayawada'];

const getFeaturedOverview = async (rawLimit = 6) => {
  const parsedLimit = Number(rawLimit);
  const limit = Number.isInteger(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 12) : 6;

  const publicFields =
    'name propertyType address city locality nearbyLandmarks latitude longitude monthlyRent securityDeposit roomTypes roomPricing genderPreference foodAvailability amenities images listingStatus isVerified createdAt';

  const [withPhotos, cityAgg, totalActive] = await Promise.all([
    Property.find({ listingStatus: 'active', 'images.0': { $exists: true } })
      .select(publicFields)
      .sort({ isVerified: -1, createdAt: -1 })
      .limit(limit),
    Property.aggregate([
      { $match: { listingStatus: 'active' } },
      {
        $group: {
          _id: { $toLower: '$city' },
          city: { $first: '$city' },
          count: { $sum: 1 },
          coverImage: { $first: { $arrayElemAt: ['$images.url', 0] } },
        },
      },
    ]),
    Property.countDocuments({ listingStatus: 'active' }),
  ]);

  let docs = withPhotos;
  if (docs.length < limit) {
    const pickedIds = docs.map((d) => d._id);
    const extra = await Property.find({
      listingStatus: 'active',
      _id: { $nin: pickedIds },
    })
      .select(publicFields)
      .sort({ createdAt: -1 })
      .limit(limit - docs.length);
    docs = [...docs, ...extra];
  }

  const cityMap = new Map(cityAgg.map((entry) => [entry._id, entry]));
  const cityStats = FEATURED_CITIES.map((cityName) => {
    const hit = cityMap.get(cityName.toLowerCase());
    return {
      city: cityName,
      count: hit?.count || 0,
      coverImage: hit?.coverImage || '',
    };
  });

  return {
    properties: docs.map((doc) => formatPublicProperty(doc, { includeFullDetails: false })),
    cityStats,
    totalActive,
  };
};

module.exports = {
  formatPublicProperty,
  getRoomAvailabilityStatus,
  getFeaturedOverview,
  searchPublicProperties,
  getPublicPropertyById,
  getPublicPropertiesForComparison,
  createOwnerProperty,
  listOwnerProperties,
  getOwnerPropertyById,
  updateOwnerProperty,
  updateOwnerPropertyAvailability,
  deleteOwnerProperty,
};
