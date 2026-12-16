const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = ['tenant', 'owner', 'admin'];
const PUBLIC_REGISTRATION_ROLES = ['tenant', 'owner'];
const ACCOUNT_STATUSES = ['active', 'pending', 'rejected'];
const OWNER_APPROVAL_STATUSES = ['not_required', 'pending', 'approved', 'rejected'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long.'],
      maxlength: [80, 'Name cannot exceed 80 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address.'],
    },
    password: {
      type: String,
      required: [
        function () {
          return !this.googleId;
        },
        'Password is required.',
      ],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ROLES,
        message: 'Role must be tenant, owner, or admin.',
      },
      default: 'tenant',
    },
    accountStatus: {
      type: String,
      enum: {
        values: ACCOUNT_STATUSES,
        message: 'Account status must be active, pending, or rejected.',
      },
      default: 'active',
    },
    ownerApprovalStatus: {
      type: String,
      enum: {
        values: OWNER_APPROVAL_STATUSES,
        message: 'Owner approval status must be not_required, pending, approved, or rejected.',
      },
      default: 'not_required',
    },
    ownerApprovedAt: {
      type: Date,
      default: null,
    },
    ownerApprovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    ownerRejectionReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Rejection reason cannot exceed 500 characters.'],
      default: '',
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    profileImage: {
      url: {
        type: String,
        default: '',
      },
      publicId: {
        type: String,
        default: '',
      },
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [20, 'Phone number cannot exceed 20 characters.'],
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [500, 'Bio cannot exceed 500 characters.'],
      default: '',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      select: false,
    },
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password whenever it is created or modified.
userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) {
    return;
  }
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password || !candidatePassword) {
    return false;
  }
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function () {
  const imageUrl = this.profileImage?.url || this.avatar || '';
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    phone: this.phone || '',
    bio: this.bio || '',
    role: this.role,
    accountStatus: this.accountStatus,
    ownerApprovalStatus: this.ownerApprovalStatus,
    ownerApprovedAt: this.ownerApprovedAt || null,
    ownerApprovedBy: this.ownerApprovedBy ? this.ownerApprovedBy.toString() : null,
    ownerRejectionReason: this.ownerRejectionReason || '',
    avatar: imageUrl,
    profileImage: {
      url: imageUrl,
      publicId: this.profileImage?.publicId || '',
    },
    isVerified: this.isVerified,
    hasGoogleLinked: Boolean(this.googleId),
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.resetPasswordToken;
    delete ret.resetPasswordExpires;
    delete ret.tokenVersion;
    delete ret.__v;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);

module.exports = {
  User,
  ROLES,
  PUBLIC_REGISTRATION_ROLES,
  ACCOUNT_STATUSES,
  OWNER_APPROVAL_STATUSES,
};
