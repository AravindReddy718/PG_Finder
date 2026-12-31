const mongoose = require('mongoose');
const { Notification } = require('../../models/Notification');
const AppError = require('../../utils/AppError');

const createNotification = async ({
  recipient,
  type,
  title,
  message,
  relatedBooking = null,
  relatedProperty = null,
}) => {
  try {
    return await Notification.create({
      recipient,
      type,
      title,
      message,
      relatedBooking,
      relatedProperty,
    });
  } catch (error) {
    console.error('[notification] Failed to create notification:', error.message);
    return null;
  }
};

const listUserNotifications = async (userId, { limit = 20 } = {}) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipient: userId }).sort({ createdAt: -1 }).limit(limit),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  return { notifications, unreadCount };
};

const markNotificationRead = async ({ userId, notificationId }) => {
  if (!mongoose.Types.ObjectId.isValid(notificationId)) {
    throw new AppError('Invalid notification ID.', 400);
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { $set: { isRead: true } },
    { returnDocument: 'after' }
  );

  if (!notification) {
    throw new AppError('Notification not found.', 404);
  }

  return notification;
};

const markAllNotificationsRead = async (userId) => {
  await Notification.updateMany({ recipient: userId, isRead: false }, { $set: { isRead: true } });
  return { updated: true };
};

module.exports = {
  createNotification,
  listUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
