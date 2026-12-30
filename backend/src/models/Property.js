const mongoose = require('mongoose');

const PROPERTY_TYPES = ['pg', 'hostel', 'coliving'];
const ROOM_TYPES = ['single', 'double', 'triple', 'shared', 'dormitory'];
const GENDER_PREFERENCES = ['male', 'female', 'co-living'];
const FOOD_AVAILABILITY = ['included', 'optional', 'not_available'];
const DIET_TYPES = ['veg', 'non_veg', 'both', 'not_specified'];
const LISTING_STATUSES = ['active', 'pending', 'inactive'];

const propertyImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
    },
    publicId: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const roomPricingSchema = new mongoose.Schema(
  {
    roomType: {
      type: String,
      enum: {
        values: ROOM_TYPES,
        message: 'Room type must be single, double, triple, shared, or dormitory.',
      },
      required: true,
    },
    rent: {
      type: Number,
      min: [500, 'Room rent must be at least ₹500.'],
      default: null,
    },
    totalBeds: {
      type: Number,
      min: [0, 'Total beds cannot be negative.'],
      default: null,
    },
    occupiedBeds: {
      type: Number,
      min: [0, 'Occupied beds cannot be negative.'],
      default: null,
    },
    availableBeds: {
      type: Number,
      min: [0, 'Available beds cannot be negative.'],
      default: null,
    },
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Property owner is required.'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Property name is required.'],
      trim: true,
      minlength: [3, 'Property name must be at least 3 characters long.'],
      maxlength: [120, 'Property name cannot exceed 120 characters.'],
    },
    description: {
      type: String,
      required: [true, 'Description is required.'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters long.'],
      maxlength: [2000, 'Description cannot exceed 2000 characters.'],
    },
    propertyType: {
      type: String,
      enum: {
        values: PROPERTY_TYPES,
        message: 'Property type must be pg, hostel, or coliving.',
      },
      default: 'pg',
    },
    address: {
      type: String,
      required: [true, 'Address is required.'],
      trim: true,
      minlength: [5, 'Address must be at least 5 characters long.'],
      maxlength: [250, 'Address cannot exceed 250 characters.'],
    },
    city: {
      type: String,
      required: [true, 'City is required.'],
      trim: true,
      minlength: [2, 'City must be at least 2 characters long.'],
      maxlength: [80, 'City cannot exceed 80 characters.'],
    },
    locality: {
      type: String,
      required: [true, 'Locality is required.'],
      trim: true,
      minlength: [2, 'Locality must be at least 2 characters long.'],
      maxlength: [100, 'Locality cannot exceed 100 characters.'],
    },
    nearbyLandmarks: {
      type: [String],
      default: [],
    },
    latitude: {
      type: Number,
      min: [-90, 'Latitude must be between -90 and 90.'],
      max: [90, 'Latitude must be between -90 and 90.'],
      default: null,
    },
    longitude: {
      type: Number,
      min: [-180, 'Longitude must be between -180 and 180.'],
      max: [180, 'Longitude must be between -180 and 180.'],
      default: null,
    },
    monthlyRent: {
      type: Number,
      required: [true, 'Monthly rent is required.'],
      min: [500, 'Monthly rent must be at least ₹500.'],
    },
    securityDeposit: {
      type: Number,
      required: [true, 'Security deposit is required.'],
      min: [0, 'Security deposit cannot be negative.'],
    },
    additionalCharges: {
      type: String,
      trim: true,
      maxlength: [300, 'Additional charges cannot exceed 300 characters.'],
      default: '',
    },
    roomTypes: {
      type: [String],
      enum: {
        values: ROOM_TYPES,
        message: 'Room types must be single, double, triple, shared, or dormitory.',
      },
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Select at least one available room type.',
      },
    },
    roomPricing: {
      type: [roomPricingSchema],
      default: [],
    },
    amenities: {
      type: [String],
      default: [],
    },
    rules: {
      type: [String],
      default: [],
    },
    genderPreference: {
      type: String,
      enum: {
        values: GENDER_PREFERENCES,
        message: 'Gender preference must be male, female, or co-living.',
      },
      required: [true, 'Gender preference is required.'],
    },
    foodAvailability: {
      type: String,
      enum: {
        values: FOOD_AVAILABILITY,
        message: 'Food availability must be included, optional, or not_available.',
      },
      default: 'included',
    },
    foodDetails: {
      mealOptions: {
        type: [String],
        default: [],
      },
      dietType: {
        type: String,
        enum: {
          values: DIET_TYPES,
          message: 'Diet type must be veg, non_veg, both, or not_specified.',
        },
        default: 'not_specified',
      },
    },
    contactDetails: {
      phone: {
        type: String,
        required: [true, 'Contact phone number is required.'],
        trim: true,
        maxlength: [20, 'Contact phone cannot exceed 20 characters.'],
      },
      email: {
        type: String,
        trim: true,
        lowercase: true,
        default: '',
      },
    },
    images: {
      type: [propertyImageSchema],
      default: [],
    },
    listingStatus: {
      type: String,
      enum: {
        values: LISTING_STATUSES,
        message: 'Listing status must be active, pending, or inactive.',
      },
      default: 'active',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    seedKey: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes supporting location-based search, advanced filters, sorting, and active listing visibility
propertySchema.index({ listingStatus: 1, city: 1, locality: 1, monthlyRent: 1 });
propertySchema.index({ listingStatus: 1, genderPreference: 1, foodAvailability: 1, monthlyRent: 1 });
propertySchema.index({ listingStatus: 1, latitude: 1, longitude: 1 });
propertySchema.index({ listingStatus: 1, createdAt: -1 });
propertySchema.index({ nearbyLandmarks: 1 });
propertySchema.index({
  name: 'text',
  city: 'text',
  locality: 'text',
  address: 'text',
  nearbyLandmarks: 'text',
});

propertySchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret.__v;
    return ret;
  },
});

const Property = mongoose.model('Property', propertySchema);

module.exports = {
  Property,
  PROPERTY_TYPES,
  ROOM_TYPES,
  GENDER_PREFERENCES,
  FOOD_AVAILABILITY,
  DIET_TYPES,
  LISTING_STATUSES,
};
