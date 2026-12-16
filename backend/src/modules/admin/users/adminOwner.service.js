const mongoose = require('mongoose');
const { User, OWNER_APPROVAL_STATUSES } = require('../../../models/User');
const AppError = require('../../../utils/AppError');

const VALID_FILTERS = ['pending', 'approved', 'rejected', 'all'];

const listOwnerApplications = async ({ status = 'pending' } = {}) => {
  const normalizedStatus = String(status || 'pending').trim().toLowerCase();
  if (!VALID_FILTERS.includes(normalizedStatus)) {
    throw new AppError(
      'Invalid status filter. Use pending, approved, rejected, or all.',
      400
    );
  }

  const query = { role: 'owner' };
  if (normalizedStatus !== 'all') {
    query.ownerApprovalStatus = normalizedStatus;
  }

  const [applications, pendingCount, approvedCount, rejectedCount] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }),
    User.countDocuments({ role: 'owner', ownerApprovalStatus: 'pending' }),
    User.countDocuments({ role: 'owner', ownerApprovalStatus: 'approved' }),
    User.countDocuments({ role: 'owner', ownerApprovalStatus: 'rejected' }),
  ]);

  return {
    applications: applications.map((user) => user.toSafeObject()),
    counts: {
      pending: pendingCount,
      approved: approvedCount,
      rejected: rejectedCount,
      all: pendingCount + approvedCount + rejectedCount,
    },
  };
};

const findOwnerApplicantOrFail = async (applicantId) => {
  if (!mongoose.Types.ObjectId.isValid(applicantId)) {
    throw new AppError('Invalid owner application ID.', 400);
  }

  const applicant = await User.findById(applicantId).select('+tokenVersion');
  if (!applicant) {
    throw new AppError('Owner application not found.', 404);
  }

  if (applicant.role !== 'owner') {
    throw new AppError('Only PG Owner accounts can be reviewed as owner applications.', 400);
  }

  if (!OWNER_APPROVAL_STATUSES.includes(applicant.ownerApprovalStatus)) {
    throw new AppError('Invalid owner approval state on user record.', 400);
  }

  return applicant;
};

const approveOwnerApplication = async ({ applicantId, adminId }) => {
  const applicant = await findOwnerApplicantOrFail(applicantId);

  if (applicant.ownerApprovalStatus === 'approved' && applicant.accountStatus === 'active') {
    throw new AppError('This PG Owner application is already approved.', 400);
  }

  applicant.role = 'owner';
  applicant.accountStatus = 'active';
  applicant.ownerApprovalStatus = 'approved';
  applicant.ownerApprovedAt = new Date();
  applicant.ownerApprovedBy = adminId;
  applicant.ownerRejectionReason = '';
  applicant.tokenVersion = (applicant.tokenVersion || 0) + 1;

  await applicant.save();
  return applicant.toSafeObject();
};

const rejectOwnerApplication = async ({ applicantId, reason }) => {
  const trimmedReason = typeof reason === 'string' ? reason.trim() : '';
  if (trimmedReason.length < 3) {
    throw new AppError('Please provide a rejection reason (at least 3 characters).', 400);
  }

  const applicant = await findOwnerApplicantOrFail(applicantId);

  applicant.role = 'owner';
  applicant.accountStatus = 'rejected';
  applicant.ownerApprovalStatus = 'rejected';
  applicant.ownerRejectionReason = trimmedReason;
  applicant.ownerApprovedAt = null;
  applicant.ownerApprovedBy = null;
  applicant.tokenVersion = (applicant.tokenVersion || 0) + 1;

  await applicant.save();
  return applicant.toSafeObject();
};

module.exports = {
  listOwnerApplications,
  approveOwnerApplication,
  rejectOwnerApplication,
};
