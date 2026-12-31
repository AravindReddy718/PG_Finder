const mongoose = require('mongoose');
const { ROOM_TYPES } = require('./Property');

const BOOKING_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'];

const bookingSchema = new mongoose.Schema(
  {
    tenant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Tenant is required.'],
      index: true,
    },
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property is required.'],
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Property owner is required.'],
      index: true,
    },
    roomType: {
      type: String,
      enum: {
        values: ROOM_TYPES,
        message: 'Room type must be single, double, triple, shared, or dormitory.',
      },
      required: [true, 'Room type is required.'],
    },
    requestedMoveInDate: {
      type: Date,
      required: [true, 'Requested move-in date is required.'],
    },
    requestedDuration: {
      type: Number,
      required: [true, 'Requested duration (in months) is required.'],
      min: [1, 'Duration must be at least 1 month.'],
      max: [60, 'Duration cannot exceed 60 months.'],
    },
    numberOfBeds: {
      type: Number,
      required: [true, 'Number of beds is required.'],
      min: [1, 'At least 1 bed must be requested.'],
      max: [20, 'Cannot request more than 20 beds in a single request.'],
    },
    monthlyRentSnapshot: {
      type: Number,
      min: 0,
      default: null,
    },
    message: {
      type: String,
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters.'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: BOOKING_STATUSES,
        message: 'Status must be pending, approved, rejected, or cancelled.',
      },
      default: 'pending',
      index: true,
    },
    ownerResponse: {
      type: String,
      trim: true,
      maxlength: [500, 'Owner response cannot exceed 500 characters.'],
      default: '',
    },
    respondedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ tenant: 1, status: 1, createdAt: -1 });
bookingSchema.index({ owner: 1, status: 1, createdAt: -1 });
bookingSchema.index({ property: 1, status: 1 });

bookingSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret.__v;
    return ret;
  },
});

const Booking = mongoose.model('Booking', bookingSchema);

module.exports = {
  Booking,
  BOOKING_STATUSES,
};
