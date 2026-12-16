
const isSmtpConfigured = () =>
  Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      process.env.SMTP_FROM
  );


const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  if (!isSmtpConfigured()) {
    console.warn('[auth] SMTP is not configured; password reset email was not sent.');
    return { sent: false, configured: false };
  }

  let nodemailer;
  try {
    nodemailer = require('nodemailer');
  } catch {
    console.warn('[auth] SMTP env vars are set, but nodemailer is not installed.');
    return { sent: false, configured: false };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject: 'PG Finder — Password Reset Instructions',
    text: `Hello ${name || 'User'},\n\nUse the link below within 15 minutes to reset your PG Finder password:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
  });

  return { sent: true, configured: true };
};

module.exports = {
  isSmtpConfigured,
  sendPasswordResetEmail,
};
