const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  updateOrderStatus,
  trackOrder
} = require('../controllers/orderController');
const { auth } = require('../utils/authMiddleware');

router.post('/', auth, createOrder);
router.get('/myorders', auth, getMyOrders);
router.put('/:id/status', auth, updateOrderStatus);
router.get('/tracking/:id', auth, trackOrder);

module.exports = router;