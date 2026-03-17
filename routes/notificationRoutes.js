const express = require('express');
const router = express.Router();
const { 
  getNotifications, 
  deleteNotification 
} = require('../controllers/notificationController');
const { auth } = require('../utils/authMiddleware');

router.get('/', auth, getNotifications);
router.delete('/:id', auth, deleteNotification);

module.exports = router;