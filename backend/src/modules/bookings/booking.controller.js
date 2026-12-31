const bookingService = require('./booking.service');

const createBooking = async (req, res, next) => {
  try {
    const booking = await bookingService.createBookingRequest({
      tenantId: req.user._id,
      body: req.body,
    });
    return res.status(201).json({
      success: true,
      message: 'Booking request submitted to the PG owner.',
      data: { booking },
    });
  } catch (error) {
    return next(error);
  }
};

const getMyBookings = async (req, res, next) => {
  try {
    const result = await bookingService.listTenantBookings({
      tenantId: req.user._id,
      status: req.query.status || 'all',
    });
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const booking = await bookingService.cancelTenantBooking({
      tenantId: req.user._id,
      bookingId: req.params.id,
    });
    return res.status(200).json({
      success: true,
      message: 'Booking request cancelled.',
      data: { booking },
    });
  } catch (error) {
    return next(error);
  }
};

const getOwnerBookings = async (req, res, next) => {
  try {
    const result = await bookingService.listOwnerBookings({
      ownerId: req.user._id,
      status: req.query.status || 'all',
    });
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const getOwnerBookingDetail = async (req, res, next) => {
  try {
    const booking = await bookingService.getOwnerBookingById({
      ownerId: req.user._id,
      bookingId: req.params.id,
    });
    return res.status(200).json({
      success: true,
      data: { booking },
    });
  } catch (error) {
    return next(error);
  }
};

const approveBooking = async (req, res, next) => {
  try {
    const booking = await bookingService.approveOwnerBooking({
      ownerId: req.user._id,
      bookingId: req.params.id,
      ownerResponse: req.body?.ownerResponse,
    });
    return res.status(200).json({
      success: true,
      message: 'Booking request approved.',
      data: { booking },
    });
  } catch (error) {
    return next(error);
  }
};

const rejectBooking = async (req, res, next) => {
  try {
    const booking = await bookingService.rejectOwnerBooking({
      ownerId: req.user._id,
      bookingId: req.params.id,
      ownerResponse: req.body?.ownerResponse,
    });
    return res.status(200).json({
      success: true,
      message: 'Booking request rejected.',
      data: { booking },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  cancelBooking,
  getOwnerBookings,
  getOwnerBookingDetail,
  approveBooking,
  rejectBooking,
};
