const crypto = require('crypto');
const jwt = require('jsonwebtoken');


const parseDurationToMs = (duration) => {
  if (typeof duration === 'number' && Number.isFinite(duration)) {
    return duration;
  }

  const value = String(duration || '7d').trim();
  const match = value.match(/^(\d+)(ms|s|m|h|d)?$/i);
  if (!match) {
    return 7 * 24 * 60 * 60 * 1000;
  }

  const amount = Number(match[1]);
  const unit = (match[2] || 'ms').toLowerCase();
  const multipliers = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return amount * (multipliers[unit] || 1);
};

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined in environment variables.');
  }
  return process.env.JWT_SECRET;
};


const signAuthToken = ({ id, role, tokenVersion }) => {
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id, role, tokenVersion }, getJwtSecret(), { expiresIn });
};


const verifyAuthToken = (token) => jwt.verify(token, getJwtSecret());


const getAuthCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: parseDurationToMs(process.env.JWT_EXPIRES_IN || '7d'),
  };
};


const getClearCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
  };
};


const generateResetToken = () => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = hashResetToken(rawToken);
  return { rawToken, hashedToken };
};


const hashResetToken = (rawToken) =>
  crypto.createHash('sha256').update(String(rawToken)).digest('hex');

module.exports = {
  signAuthToken,
  verifyAuthToken,
  getAuthCookieOptions,
  getClearCookieOptions,
  generateResetToken,
  hashResetToken,
};
