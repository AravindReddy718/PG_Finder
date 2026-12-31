const mongoose = require('mongoose');
const { Booking, BOOKING_STATUSES } = require('../../models/Booking');
const { Property, ROOM_TYPES } = require('../../models/Property');
const { getRoomAvailabilityStatus } = require('../properties/property.service');
const notificationService = require('../notifications/notification.service');
const AppError = require('../../utils/AppError');

const VALID_STATUS_FILTERS = ['all', ...BOOKING_STATUSES];

const parsePositiveInt = (value, label, { min = 1, max = 60 } = {}) => {
  const num = Number(value);
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    typeof value === 'boolean' ||
    !Number.isInteger(num) ||
    num < min ||
    num > max
  ) {
    throw new AppError(`${label} must be a whole number between ${min} and ${max}.`, 400);
  }
  return num;
};

const parseMoveInDate = (rawDate) => {
  if (!rawDate) {
    throw new AppError('Requested move-in date is required.', 400);
  }
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError('Please provide a valid move-in date.', 400);
  }

  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);
  const targetDay = new Date(parsed);
  targetDay.setUTCHours(0, 0, 0, 0);

  if (targetDay < todayStart) {
    throw new AppError('Move-in date cannot be in the past.', 400);
  }
  return parsed;
};

const formatBookingForTenant = (bookingDoc) => {
  const prop = bookingDoc.property;
  return {
    id: bookingDoc._id.toString(),
    roomType: bookingDoc.roomType,
    requestedMoveInDate: bookingDoc.requestedMoveInDate,
    requestedDuration: bookingDoc.requestedDuration,
    numberOfBeds: bookingDoc.numberOfBeds,
    monthlyRentSnapshot: bookingDoc.monthlyRentSnapshot,
    message: bookingDoc.message || '',
    status: bookingDoc.status,
    ownerResponse: bookingDoc.ownerResponse || '',
    respondedAt: bookingDoc.respondedAt || null,
    createdAt: bookingDoc.createdAt,
    updatedAt: bookingDoc.updatedAt,
    ownerName: bookingDoc.owner?.name || 'PG Owner',
    property: prop
      ? {
          id: prop._id.toString(),
          name: prop.name,
          city: prop.city,
          locality: prop.locality,
          monthlyRent: prop.monthlyRent,
          listingStatus: prop.listingStatus,
          coverImage: prop.images?.[0]?.url || '',
        }
      : null,
  };
};

const formatBookingForOwner = (bookingDoc) => {
  const prop = bookingDoc.property;
  const tenant = bookingDoc.tenant;
  const roomEntry = prop?.roomPricing?.find((r) => r.roomType === bookingDoc.roomType);
  const roomAvailability = prop ? getRoomAvailabilityStatus(roomEntry) : null;

  return {
    id: bookingDoc._id.toString(),
    roomType: bookingDoc.roomType,
    requestedMoveInDate: bookingDoc.requestedMoveInDate,
    requestedDuration: bookingDoc.requestedDuration,
    numberOfBeds: bookingDoc.numberOfBeds,
    monthlyRentSnapshot: bookingDoc.monthlyRentSnapshot,
    message: bookingDoc.message || '',
    status: bookingDoc.status,
    ownerResponse: bookingDoc.ownerResponse || '',
    respondedAt: bookingDoc.respondedAt || null,
    createdAt: bookingDoc.createdAt,
    updatedAt: bookingDoc.updatedAt,
    tenant: tenant
      ? {
          id: tenant._id.toString(),
          name: tenant.name,
          email: tenant.email,
          phone: tenant.phone || '',
          avatar: tenant.profileImage?.url || tenant.avatar || '',
        }
      : null,
    property: prop
      ? {
          id: prop._id.toString(),
          name: prop.name,
          city: prop.city,
          locality: prop.locality,
          monthlyRent: prop.monthlyRent,
          listingStatus: prop.listingStatus,
          coverImage: prop.images?.[0]?.url || '',
          currentRoomAvailability: roomAvailability,
        }
      : null,
  };
};

const computeBookingCounts = async (filterField, userId) => {
  const rows = await Booking.aggregate([
    { $match: { [filterField]: userId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const counts = { all: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 };
  for (const row of rows) {
    if (counts[row._id] !== undefined) {
      counts[row._id] = row.count;
      counts.all += row.count;
    }
  }
  return counts;
};

const createBookingRequest = async ({ tenantId, body = {} }) => {
  const { propertyId, roomType, requestedMoveInDate, requestedDuration, numberOfBeds, message } =
    body;

  if (!mongoose.Types.ObjectId.isValid(propertyId)) {
    throw new AppError('Valid propertyId is required.', 400);
  }

  const normalizedRoomType = String(roomType || '').trim().toLowerCase();
  if (!ROOM_TYPES.includes(normalizedRoomType)) {
    throw new AppError('Please select a valid room type.', 400);
  }

  const moveInDate = parseMoveInDate(requestedMoveInDate);
  const duration = parsePositiveInt(requestedDuration, 'Requested duration (months)', {
    min: 1,
    max: 60,
  });
  const beds = parsePositiveInt(numberOfBeds, 'Number of beds', { min: 1, max: 20 });

  const trimmedMessage = typeof message === 'string' ? message.trim() : '';
  if (trimmedMessage.length > 1000) {
    throw new AppError('Message cannot exceed 1000 characters.', 400);
  }

  const property = await Property.findOne({
    _id: propertyId,
    listingStatus: 'active',
  });

  if (!property) {
    throw new AppError('PG accommodation not found or unavailable.', 404);
  }

  if (property.owner.toString() === tenantId.toString()) {
    throw new AppError('You cannot submit a booking request for your own property.', 400);
  }

  const offeredTypes = new Set(property.roomTypes || []);
  if (!offeredTypes.has(normalizedRoomType)) {
    throw new AppError(
      `Room type "${normalizedRoomType}" is not offered at ${property.name}.`,
      400
    );
  }

  const roomEntry = (property.roomPricing || []).find((r) => r.roomType === normalizedRoomType);
  const avail = getRoomAvailabilityStatus(roomEntry);

  if (avail.hasAvailabilityData && beds > avail.availableBeds) {
    throw new AppError(
      avail.availableBeds === 0
        ? `No ${normalizedRoomType} beds are currently available at ${property.name}.`
        : `Only ${avail.availableBeds} ${normalizedRoomType} bed(s) currently available at ${property.name}.`,
      400
    );
  }

  const duplicatePending = await Booking.findOne({
    tenant: tenantId,
    property: property._id,
    roomType: normalizedRoomType,
    status: 'pending',
  });
  if (duplicatePending) {
    throw new AppError(
      `You already have a pending booking request for a ${normalizedRoomType} room at ${property.name}.`,
      409
    );
  }

  const monthlyRentSnapshot =
    typeof roomEntry?.rent === 'number' && Number.isFinite(roomEntry.rent)
      ? roomEntry.rent
      : property.monthlyRent;

  const booking = await Booking.create({
    tenant: tenantId,
    property: property._id,
    owner: property.owner,
    roomType: normalizedRoomType,
    requestedMoveInDate: moveInDate,
    requestedDuration: duration,
    numberOfBeds: beds,
    monthlyRentSnapshot,
    message: trimmedMessage,
    status: 'pending',
  });

  await notificationService.createNotification({
    recipient: property.owner,
    type: 'booking_created',
    title: 'New Booking Request',
    message: `New ${normalizedRoomType} request (${beds} bed${beds > 1 ? 's' : ''}) received for ${property.name}.`,
    relatedBooking: booking._id,
    relatedProperty: property._id,
  });

  const populated = await Booking.findById(booking._id)
    .populate('property', 'name city locality monthlyRent images listingStatus')
    .populate('owner', 'name');

  return formatBookingForTenant(populated);
};

const listTenantBookings = async ({ tenantId, status = 'all' }) => {
  const normalizedStatus = String(status || 'all').trim().toLowerCase();
  if (!VALID_STATUS_FILTERS.includes(normalizedStatus)) {
    throw new AppError('Invalid status filter.', 400);
  }

  const query = { tenant: tenantId };
  if (normalizedStatus !== 'all') query.status = normalizedStatus;

  const [docs, counts] = await Promise.all([
    Booking.find(query)
      .sort({ createdAt: -1 })
      .populate('property', 'name city locality monthlyRent images listingStatus')
      .populate('owner', 'name'),
    computeBookingCounts('tenant', tenantId),
  ]);

  return {
    bookings: docs.map(formatBookingForTenant),
    counts,
  };
};

const cancelTenantBooking = async ({ tenantId, bookingId }) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new AppError('Invalid booking ID.', 400);
  }

  const existing = await Booking.findById(bookingId);
  if (!existing) {
    throw new AppError('Booking request not found.', 404);
  }
  if (existing.tenant.toString() !== tenantId.toString()) {
    throw new AppError('You do not have permission to cancel this booking request.', 403);
  }
  if (existing.status !== 'pending') {
    throw new AppError('Only pending booking requests can be cancelled.', 400);
  }

  const updated = await Booking.findOneAndUpdate(
    { _id: existing._id, tenant: tenantId, status: 'pending' },
    { $set: { status: 'cancelled', respondedAt: new Date() } },
    { returnDocument: 'after' }
  )
    .populate('property', 'name city locality monthlyRent images listingStatus')
    .populate('owner', 'name');

  if (!updated) {
    throw new AppError('Booking request could not be cancelled because its status changed.', 409);
  }

  await notificationService.createNotification({
    recipient: updated.owner._id,
    type: 'booking_cancelled',
    title: 'Booking Request Cancelled',
    message: `A tenant cancelled their pending ${updated.roomType} booking request for ${
      updated.property?.name || 'your PG'
    }.`,
    relatedBooking: updated._id,
    relatedProperty: updated.property?._id || null,
  });

  return formatBookingForTenant(updated);
};

const listOwnerBookings = async ({ ownerId, status = 'all' }) => {
  const normalizedStatus = String(status || 'all').trim().toLowerCase();
  if (!VALID_STATUS_FILTERS.includes(normalizedStatus)) {
    throw new AppError('Invalid status filter.', 400);
  }

  const query = { owner: ownerId };
  if (normalizedStatus !== 'all') query.status = normalizedStatus;

  const [docs, counts] = await Promise.all([
    Booking.find(query)
      .sort({ createdAt: -1 })
      .populate('tenant', 'name email phone avatar profileImage')
      .populate('property', 'name city locality monthlyRent images listingStatus roomTypes roomPricing'),
    computeBookingCounts('owner', ownerId),
  ]);

  return {
    bookings: docs.map(formatBookingForOwner),
    counts,
  };
};

const getOwnerBookingById = async ({ ownerId, bookingId }) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new AppError('Invalid booking ID.', 400);
  }

  const booking = await Booking.findById(bookingId)
    .populate('tenant', 'name email phone avatar profileImage')
    .populate('property', 'name city locality monthlyRent images listingStatus roomTypes roomPricing');

  if (!booking) {
    throw new AppError('Booking request not found.', 404);
  }

  if (booking.owner.toString() !== ownerId.toString()) {
    throw new AppError('You do not have permission to view this booking request.', 403);
  }

  return formatBookingForOwner(booking);
};

const approveOwnerBooking = async ({ ownerId, bookingId, ownerResponse = '' }) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new AppError('Invalid booking ID.', 400);
  }

  const trimmedResponse = typeof ownerResponse === 'string' ? ownerResponse.trim() : '';
  if (trimmedResponse.length > 500) {
    throw new AppError('Response message cannot exceed 500 characters.', 400);
  }

  const existing = await Booking.findById(bookingId);
  if (!existing) {
    throw new AppError('Booking request not found.', 404);
  }
  if (existing.owner.toString() !== ownerId.toString()) {
    throw new AppError('You do not have permission to manage this booking request.', 403);
  }
  if (existing.status !== 'pending') {
    throw new AppError(`Cannot approve a booking request that is already ${existing.status}.`, 400);
  }

  const property = await Property.findById(existing.property);
  if (!property || property.listingStatus !== 'active') {
    throw new AppError('Cannot approve because the PG listing is inactive or deleted.', 400);
  }

  // Re-check current availability without automatically mutating occupiedBeds
  const roomEntry = (property.roomPricing || []).find((r) => r.roomType === existing.roomType);
  const avail = getRoomAvailabilityStatus(roomEntry);
  if (avail.hasAvailabilityData && existing.numberOfBeds > avail.availableBeds) {
    throw new AppError(
      `Insufficient availability: ${avail.availableBeds} ${existing.roomType} bed(s) available, but ${existing.numberOfBeds} requested.`,
      409
    );
  }

  const updated = await Booking.findOneAndUpdate(
    { _id: existing._id, owner: ownerId, status: 'pending' },
    {
      $set: {
        status: 'approved',
        ownerResponse: trimmedResponse,
        respondedAt: new Date(),
      },
    },
    { returnDocument: 'after' }
  )
    .populate('tenant', 'name email phone avatar profileImage')
    .populate('property', 'name city locality monthlyRent images listingStatus roomTypes roomPricing');

  if (!updated) {
    throw new AppError('Booking request was already processed.', 409);
  }

  await notificationService.createNotification({
    recipient: updated.tenant._id,
    type: 'booking_approved',
    title: 'Booking Request Approved',
    message: `Your ${updated.roomType} request for ${property.name} was approved by the owner.`,
    relatedBooking: updated._id,
    relatedProperty: property._id,
  });

  return formatBookingForOwner(updated);
};

const rejectOwnerBooking = async ({ ownerId, bookingId, ownerResponse = '' }) => {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new AppError('Invalid booking ID.', 400);
  }

  const trimmedResponse = typeof ownerResponse === 'string' ? ownerResponse.trim() : '';
  if (trimmedResponse.length > 500) {
    throw new AppError('Response message cannot exceed 500 characters.', 400);
  }

  const existing = await Booking.findById(bookingId);
  if (!existing) {
    throw new AppError('Booking request not found.', 404);
  }
  if (existing.owner.toString() !== ownerId.toString()) {
    throw new AppError('You do not have permission to manage this booking request.', 403);
  }
  if (existing.status !== 'pending') {
    throw new AppError(`Cannot reject a booking request that is already ${existing.status}.`, 400);
  }

  const updated = await Booking.findOneAndUpdate(
    { _id: existing._id, owner: ownerId, status: 'pending' },
    {
      $set: {
        status: 'rejected',
        ownerResponse: trimmedResponse,
        respondedAt: new Date(),
      },
    },
    { returnDocument: 'after' }
  )
    .populate('tenant', 'name email phone avatar profileImage')
    .populate('property', 'name city locality monthlyRent images listingStatus roomTypes roomPricing');

  if (!updated) {
    throw new AppError('Booking request was already processed.', 409);
  }

  await notificationService.createNotification({
    recipient: updated.tenant._id,
    type: 'booking_rejected',
    title: 'Booking Request Declined',
    message: `Your ${updated.roomType} request for ${
      updated.property?.name || 'the PG'
    } was declined.${trimmedResponse ? ` Note: ${trimmedResponse}` : ''}`,
    relatedBooking: updated._id,
    relatedProperty: updated.property?._id || null,
  });

  return formatBookingForOwner(updated);
};

module.exports = {
  createBookingRequest,
  listTenantBookings,
  cancelTenantBooking,
  listOwnerBookings,
  getOwnerBookingById,
  approveOwnerBooking,
  rejectOwnerBooking,
};
