const { User } = require('../models/User');
const AppError = require('../utils/AppError');
const { verifyAuthToken } = require('../utils/token');

/**
 * Shared token verification and MongoDB user loader.
 * When requireActive is true (default), pending/rejected accounts are blocked with 403.
 */
const authenticateRequest = ({ requireActive = true } = {}) => async (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return next(new AppError('Your session has expired. Please log in again.', 401));
      }
      return next(new AppError('Invalid authentication token.', 401));
    }

    const user = await User.findById(decoded.id).select('+tokenVersion');
    if (!user) {
      return next(new AppError('User belonging to this session no longer exists.', 401));
    }

    if (user.tokenVersion !== decoded.tokenVersion) {
      return next(new AppError('Session has been revoked. Please log in again.', 401));
    }

    if (requireActive && user.accountStatus !== 'active') {
      if (user.accountStatus === 'pending') {
        return next(
          new AppError('Your PG Owner account is pending administrator approval.', 403)
        );
      }
      if (user.accountStatus === 'rejected') {
        return next(new AppError('Your PG Owner application was rejected.', 403));
      }
      return next(new AppError('Your account is not active.', 403));
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

// Default protection middleware for all standard protected endpoints (requires active status).
const protect = authenticateRequest({ requireActive: true });

// Session inspection middleware used only for GET /api/auth/me so pending/rejected applicants
// can view their application status without gaining active API/dashboard access.
const protectSessionStatus = authenticateRequest({ requireActive: false });

module.exports = {
  protect,
  protectSessionStatus,
};
