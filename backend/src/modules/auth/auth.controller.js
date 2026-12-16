const authService = require('./auth.service');
const { getAuthCookieOptions, getClearCookieOptions } = require('../../utils/token');

const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const { user, token } = await authService.registerUser({ name, email, password, role });

    res.cookie('token', token, getAuthCookieOptions());
    return res.status(201).json({
      success: true,
      message:
        user.accountStatus === 'pending'
          ? 'PG Owner application submitted and pending administrator approval.'
          : 'Registration successful.',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { user, token } = await authService.loginUser({ email, password });

    res.cookie('token', token, getAuthCookieOptions());
    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logoutUser(req.cookies?.token);
    res.clearCookie('token', getClearCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    data: { user: req.user.toSafeObject() },
  });
};

const forgotPassword = async (req, res, next) => {
  try {
    const result = await authService.forgotPassword({ email: req.body.email });
    return res.status(200).json({
      success: true,
      message: result.message,
      data: {
        emailDeliveryConfigured: result.emailDeliveryConfigured,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const result = await authService.resetPassword({ token, password });

    res.clearCookie('token', getClearCookieOptions());
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    return next(error);
  }
};

const googleAuth = async (req, res, next) => {
  try {
    const credential = req.body.credential || req.body.idToken;
    const role = req.body.role;
    const { user, token } = await authService.authenticateWithGoogle({ credential, role });

    res.cookie('token', token, getAuthCookieOptions());
    return res.status(200).json({
      success: true,
      message:
        user.accountStatus === 'pending'
          ? 'PG Owner application submitted via Google and pending administrator approval.'
          : 'Google authentication successful.',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

const linkGoogle = async (req, res, next) => {
  try {
    const credential = req.body.credential || req.body.idToken;
    const user = await authService.linkGoogleAccount({
      userId: req.user._id,
      credential,
    });

    return res.status(200).json({
      success: true,
      message: 'Google account linked successfully.',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  googleAuth,
  linkGoogle,
};
