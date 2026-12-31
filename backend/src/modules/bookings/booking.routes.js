const express = require('express');
const bookingController = require('./booking.controller');
const { protect } = require('../../middleware/auth.middleware');
const { authorizeRoles } = require('../../middleware/role.middleware');

const router = express.Router();

router.use(protect);

// Tenant booking routes
router.post('/', authorizeRoles('tenant'), bookingController.createBooking);
router.get('/my', authorizeRoles('tenant'), bookingController.getMyBookings);
router.patch('/:id/cancel', authorizeRoles('tenant'), bookingController.cancelBooking);

// Owner booking management routes (register /owner before /:id patterns)
router.get('/owner', authorizeRoles('owner'), bookingController.getOwnerBookings);
router.get('/owner/:id', authorizeRoles('owner'), bookingController.getOwnerBookingDetail);
router.patch('/:id/approve', authorizeRoles('owner'), bookingController.approveBooking);
router.patch('/:id/reject', authorizeRoles('owner'), bookingController.rejectBooking);

module.exports = router;
