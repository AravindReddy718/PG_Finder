const AppError = require('../utils/AppError');

/**
 * Authorize requests based on the authenticated user's database role and active account status.
 */
const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401));
  }

  if (req.user.accountStatus !== 'active') {
    return next(
      new AppError('Account is not active. Complete approval before accessing this resource.', 403)
    );
  }

  if (req.user.role === 'owner' && req.user.ownerApprovalStatus !== 'approved') {
    return next(
      new AppError('PG Owner account must be approved before accessing owner resources.', 403)
    );
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError('Access denied. You do not have permission to perform this action.', 403)
    );
  }

  return next();
};

module.exports = {
  authorizeRoles,
};
