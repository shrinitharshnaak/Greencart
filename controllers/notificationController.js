const Notification = require('../models/Notification');

// @desc Get current user's notifications
// @route GET /api/notifications
// @access Private
const getNotifications = async (req, res) => {
  try {
    console.log('Notification - Fetching notifications for user:', req.user.id);
    const notifications = await Notification.find({ user: req.user.id })
      .populate('order', 'status')
      .sort({ createdAt: -1 });
    console.log('Notification - Notifications found:', notifications.length);
    res.json(notifications);
  } catch (err) {
    console.error('Notification - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
};

// @desc Delete notification
// @route DELETE /api/notifications/:id
// @access Private
const deleteNotification = async (req, res) => {
  try {
    console.log('Notification - Deleting notification:', req.params.id);
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      console.log('Notification - Error: Notification not found');
      return res.status(404).json({ error: 'Notification not found' });
    }
    if (notification.user.toString() !== req.user.id) {
      console.log('Notification - Error: Unauthorized');
      return res.status(403).json({ error: 'Unauthorized' });
    }
    await Notification.deleteOne({ _id: req.params.id });
    console.log('Notification - Notification deleted');
    res.json({ message: 'Notification deleted' });
  } catch (err) {
    console.error('Notification - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
};

module.exports = {
  getNotifications,
  deleteNotification
};
