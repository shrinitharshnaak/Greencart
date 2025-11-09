const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {
  const token = req.cookies.token;
  console.log('Auth Middleware - Token:', token);
  if (!token) {
    console.log('Auth Middleware - Error: No token provided');
    return res.status(401).json({ error: 'No token' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Auth Middleware - Decoded:', decoded);
    req.user = decoded;
    next();
  } catch (err) {
    console.error('Auth Middleware - Error:', err.message);
    res.status(401).json({ error: 'Invalid token' });
  }
};

router.get('/', auth, async (req, res) => {
  try {
    console.log('Notification Route - Fetching notifications for user:', req.user.id);
    const notifications = await Notification.find({ user: req.user.id })
      .populate('order', 'status')
      .sort({ createdAt: -1 });
    console.log('Notification Route - Notifications found:', notifications.length);
    res.json(notifications);
  } catch (err) {
    console.error('Notification Route - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    console.log('Notification Route - Deleting notification:', req.params.id);
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      console.log('Notification Route - Error: Notification not found');
      return res.status(404).json({ error: 'Notification not found' });
    }
    if (notification.user.toString() !== req.user.id) {
      console.log('Notification Route - Error: Unauthorized');
      return res.status(403).json({ error: 'Unauthorized' });
    }
    await Notification.deleteOne({ _id: req.params.id });
    console.log('Notification Route - Notification deleted');
    res.json({ message: 'Notification deleted' });
  } catch (err) {
    console.error('Notification Route - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;