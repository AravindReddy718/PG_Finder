const { OAuth2Client } = require('google-auth-library');
const { User, PUBLIC_REGISTRATION_ROLES } = require('../../models/User');
const AppError = require('../../utils/AppError');
const {
  signAuthToken,
  verifyAuthToken,
  generateResetToken,
  hashResetToken,
} = require('../../utils/token');
const { isSmtpConfigured, sendPasswordResetEmail } = require('../../utils/email');

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

const validatePasswordStrength = (password) => {
  if (typeof password !== 'string' || !PASSWORD_REGEX.test(password)) {
    throw new AppError(
      'Password must be 8–128 characters long and include at least one uppercase letter, one lowercase letter, and one number.',
      400
    );
  }
};

const validateEmailInput = (email) => {
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  return email.trim().toLowerCase();
};

/**
 * Resolve initial role, accountStatus, and ownerApprovalStatus for public registration
 * and Google Sign-In. Owner applicants are never downgraded to Tenant.
 */
const resolveRegistrationRoleAndStatus = (requestedRole) => {
  const normalizedRole = requestedRole ? String(requestedRole).trim().toLowerCase() : 'tenant';
  if (!PUBLIC_REGISTRATION_ROLES.includes(normalizedRole)) {
    throw new AppError('Invalid role. Registration is only permitted for tenant or owner.', 400);
  }

  if (normalizedRole === 'owner') {
    return {
      role: 'owner',
      accountStatus: 'pending',
      ownerApprovalStatus: 'pending',
    };
  }

  return {
    role: 'tenant',
    accountStatus: 'active',
    ownerApprovalStatus: 'not_required',
  };
};

const verifyGoogleIdToken = async (credential) => {
  if (!credential || typeof credential !== 'string') {
    throw new AppError('Google ID token is required.', 400);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || clientId === 'your_google_oauth_client_id') {
    throw new AppError('Google authentication is not configured on the server.', 503);
  }

  const client = new OAuth2Client(clientId);
  let ticket;
  try {
    ticket = await client.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
  } catch {
    throw new AppError('Invalid or expired Google ID token.', 401);
  }

  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email) {
    throw new AppError('Invalid Google token payload.', 401);
  }

  if (payload.aud !== clientId) {
    throw new AppError('Google token audience mismatch.', 401);
  }

  if (payload.email_verified !== true) {
    throw new AppError('Google account email is not verified.', 403);
  }

  return {
    googleId: payload.sub,
    email: payload.email.trim().toLowerCase(),
    name: (payload.name || payload.email.split('@')[0]).trim(),
    avatar: payload.picture || '',
  };
};

const buildSessionResponse = (user) => {
  const token = signAuthToken({
    id: user._id.toString(),
    role: user.role,
    tokenVersion: user.tokenVersion || 0,
  });

  return {
    user: user.toSafeObject(),
    token,
  };
};

const registerUser = async ({ name, email, password, role }) => {
  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    throw new AppError('Name must be at least 2 characters long.', 400);
  }

  const normalizedEmail = validateEmailInput(email);
  validatePasswordStrength(password);

  const { role: resolvedRole, accountStatus, ownerApprovalStatus } =
    resolveRegistrationRoleAndStatus(role);

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: resolvedRole,
    accountStatus,
    ownerApprovalStatus,
  });

  return buildSessionResponse(user);
};

const loginUser = async ({ email, password }) => {
  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const normalizedEmail = validateEmailInput(email);
  const user = await User.findOne({ email: normalizedEmail }).select('+password +tokenVersion');

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.password) {
    throw new AppError(
      'This account uses Google Sign-In. Please continue with Google or reset your password.',
      401
    );
  }

  const isPasswordMatch = await user.comparePassword(password);
  if (!isPasswordMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  return buildSessionResponse(user);
};

const logoutUser = async (token) => {
  if (!token) {
    return;
  }

  try {
    const decoded = verifyAuthToken(token);
    if (decoded?.id) {
      await User.findByIdAndUpdate(decoded.id, { $inc: { tokenVersion: 1 } });
    }
  } catch {
    // Ignore invalid/expired token during logout; cookie is still cleared.
  }
};

const forgotPassword = async ({ email }) => {
  const normalizedEmail = validateEmailInput(email);
  const smtpConfigured = isSmtpConfigured();

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+resetPasswordToken +resetPasswordExpires'
  );

  if (user) {
    const { rawToken, hashedToken } = generateResetToken();
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const clientBaseUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientBaseUrl}/reset-password?token=${rawToken}`;

    try {
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
      });
    } catch (error) {
      console.error('[auth] Failed to dispatch password reset email:', error.message);
    }
  }

  // Always return the same response so email existence is never exposed.
  return {
    message: smtpConfigured
      ? 'If an account with that email exists, password reset instructions have been sent.'
      : 'If an account with that email exists, a reset token was generated. Email delivery is disabled because SMTP is not configured.',
    emailDeliveryConfigured: smtpConfigured,
  };
};

const resetPassword = async ({ token, password }) => {
  if (!token || typeof token !== 'string' || !token.trim()) {
    throw new AppError('Reset token is required.', 400);
  }

  validatePasswordStrength(password);
  const hashedToken = hashResetToken(token.trim());

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+password +tokenVersion +resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new AppError('Password reset token is invalid or has expired.', 400);
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1;

  await user.save();

  return {
    message: 'Password reset successful. Please sign in with your new password.',
  };
};

const authenticateWithGoogle = async ({ credential, role }) => {
  // Validate requested role upfront if provided (blocks role: 'admin' even before token creation).
  const registrationState = resolveRegistrationRoleAndStatus(role);

  const googleProfile = await verifyGoogleIdToken(credential);

  let user = await User.findOne({ googleId: googleProfile.googleId }).select('+tokenVersion');

  if (user) {
    if (user.role === 'admin') {
      throw new AppError('Admin accounts cannot authenticate via Google Sign-In.', 403);
    }
    if (!user.avatar && googleProfile.avatar) {
      user.avatar = googleProfile.avatar;
      await user.save();
    }
    return buildSessionResponse(user);
  }

  const existingByEmail = await User.findOne({ email: googleProfile.email }).select(
    '+tokenVersion'
  );
  if (existingByEmail) {
    // Prevent unverified auto-linking of an existing email/password account.
    throw new AppError(
      'An account with this email already exists. Please sign in with your password to link your Google account.',
      409
    );
  }

  user = await User.create({
    name: googleProfile.name,
    email: googleProfile.email,
    googleId: googleProfile.googleId,
    avatar: googleProfile.avatar,
    role: registrationState.role,
    accountStatus: registrationState.accountStatus,
    ownerApprovalStatus: registrationState.ownerApprovalStatus,
    isVerified: true,
  });

  return buildSessionResponse(user);
};

const linkGoogleAccount = async ({ userId, credential }) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  if (user.role === 'admin') {
    throw new AppError('Admin accounts cannot link Google Sign-In.', 403);
  }

  const googleProfile = await verifyGoogleIdToken(credential);
  if (googleProfile.email !== user.email) {
    throw new AppError(
      'Google account email must match your signed-in account email to link.',
      403
    );
  }

  const existingOwner = await User.findOne({ googleId: googleProfile.googleId });
  if (existingOwner && existingOwner._id.toString() !== user._id.toString()) {
    throw new AppError('This Google account is already linked to another user.', 409);
  }

  user.googleId = googleProfile.googleId;
  if (!user.avatar && googleProfile.avatar) {
    user.avatar = googleProfile.avatar;
  }
  user.isVerified = true;
  await user.save();

  return user.toSafeObject();
};

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  forgotPassword,
  resetPassword,
  authenticateWithGoogle,
  linkGoogleAccount,
  verifyGoogleIdToken,
};
