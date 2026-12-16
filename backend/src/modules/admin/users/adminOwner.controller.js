const adminOwnerService = require('./adminOwner.service');

const getOwnerApplications = async (req, res, next) => {
  try {
    const result = await adminOwnerService.listOwnerApplications({
      status: req.query.status || 'pending',
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const approveOwner = async (req, res, next) => {
  try {
    const application = await adminOwnerService.approveOwnerApplication({
      applicantId: req.params.id,
      adminId: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: 'PG Owner application approved successfully.',
      data: { application },
    });
  } catch (error) {
    return next(error);
  }
};

const rejectOwner = async (req, res, next) => {
  try {
    const reason = req.body.reason ?? req.body.rejectionReason;
    const application = await adminOwnerService.rejectOwnerApplication({
      applicantId: req.params.id,
      reason,
    });

    return res.status(200).json({
      success: true,
      message: 'PG Owner application rejected.',
      data: { application },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getOwnerApplications,
  approveOwner,
  rejectOwner,
};
