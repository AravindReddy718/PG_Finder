const notificationService = require('./notification.service');

const getMyNotifications = async (req, res, next) => {
  try {
    const result = await notificationService.listUserNotifications(req.user._id);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const readOne = async (req, res, next) => {
  try {
    const notification = await notificationService.markNotificationRead({
      userId: req.user._id,
      notificationId: req.params.id,
    });
    return res.status(200).json({
      success: true,
      data: { notification },
    });
  } catch (error) {
    return next(error);
  }
};

const readAll = async (req, res, next) => {
  try {
    await notificationService.markAllNotificationsRead(req.user._id);
    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMyNotifications,
  readOne,
  readAll,
};
