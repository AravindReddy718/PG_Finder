const express = require('express');
const authController = require('./auth.controller');
const { protect, protectSessionStatus } = require('../../middleware/auth.middleware');
const { authorizeRoles } = require('../../middleware/role.middleware');

const router = express.Router();

// Public authentication endpoints
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authController.logout);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);
router.post('/google', authController.googleAuth);

// Session status inspection
router.get('/me', protectSessionStatus, authController.getMe);

// Active-account protected endpoint
router.post('/google/link', protect, authController.linkGoogle);

// Role-based access verification endpoints 
router.get('/tenant-check', protect, authorizeRoles('tenant'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Tenant access verified.',
    data: { role: req.user.role, accountStatus: req.user.accountStatus },
  });
});

router.get('/owner-check', protect, authorizeRoles('owner'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'PG Owner access verified.',
    data: {
      role: req.user.role,
      accountStatus: req.user.accountStatus,
      ownerApprovalStatus: req.user.ownerApprovalStatus,
    },
  });
});

router.get('/admin-check', protect, authorizeRoles('admin'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Admin access verified.',
    data: { role: req.user.role, accountStatus: req.user.accountStatus },
  });
});

module.exports = router;
