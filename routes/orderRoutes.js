const express = require('express');
    const router = express.Router();
    const Order = require('../models/Order');
    const Notification = require('../models/Notification');
    const User = require('../models/User');
    const jwt = require('jsonwebtoken');
    const sendEmail = require('../utils/sendEmail');

    const auth = (req, res, next) => {
      const token = req.cookies.token;
      if (!token) {
        return res.status(401).json({ error: 'No token provided' });
      }
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
      } catch (err) {
        res.status(401).json({ error: 'Invalid or expired token' });
      }
    };

    router.post('/', auth, async (req, res) => {
      try {
        const { cart, shipping } = req.body;
        if (!cart || !cart.length || !shipping.address || !shipping.city || !shipping.postalCode || !shipping.country) {
          return res.status(400).json({ error: 'Cart and shipping details are required' });
        }

        const total = cart.reduce((sum, item) => sum + item.price * (item.quantity || 1), 0);
        const order = new Order({
          user: req.user.id,
          products: cart.map(item => ({
            product: item._id,
            name: item.name,
            price: item.price,
            image: item.images[0] || '',
            quantity: item.quantity || 1
          })),
          total,
          shipping
        });

        await order.save();

        const notification = new Notification({
          user: req.user.id,
          order: order._id,
          message: `Your order ${order._id} has been placed with status: Pending`
        });
        await notification.save();

        const user = await User.findById(req.user.id);
        const emailText = `Dear ${user.name},\n\nYour order ${order._id} has been placed successfully.\nTotal: Rs.{item.price}{total}\nStatus: Pending\n\nTrack your order: http://localhost:3000/order-tracking/${order._id}\n\nThank you for shopping with us!\nEco-Friendly Marketplace`;
        await sendEmail(user.email, 'Order Confirmation', emailText);

        res.status(201).json(order);
      } catch (err) {
        res.status(400).json({ error: err.message });
      }
    });

    router.get('/myorders', auth, async (req, res) => {
      try {
        const orders = await Order.find({ user: req.user.id }).populate('products.product', 'name seller').sort({ createdAt: -1 });
        res.json(orders);
      } catch (err) {
        res.status(400).json({ error: err.message });
      }
    });

    router.put('/:id/status', auth, async (req, res) => {
      try {
        const { status } = req.body;
        if (!['Pending', 'Shipped', 'Delivered', 'Cancelled'].includes(status)) {
          return res.status(400).json({ error: 'Invalid status' });
        }

        const order = await Order.findById(req.params.id).populate('products.product', 'seller');
        if (!order) {
          return res.status(404).json({ error: 'Order not found' });
        }

        const isSeller = order.products.some(item => item.product.seller.toString() === req.user.id);
        if (!isSeller) {
          return res.status(403).json({ error: 'Unauthorized: You are not the seller' });
        }

        order.status = status;
        await order.save();

        const notification = new Notification({
          user: order.user,
          order: order._id,
          message: `Your order ${order._id} status updated to: ${status}`
        });
        await notification.save();

        const user = await User.findById(order.user);
        const emailText = `Dear ${user.name},\n\nYour order ${order._id} status has been updated to: ${status}.\nTotal: $${order.total}\nTrack your order: http://localhost:3000/order-tracking/${order._id}\n\nThank you for shopping with us!\nEco-Friendly Marketplace`;
        await sendEmail(user.email, `Order ${order._id} Status Update`, emailText);

        res.json(order);
      } catch (err) {
        res.status(400).json({ error: err.message });
      }
    });

    router.get('/tracking/:id', auth, async (req, res) => {
      try {
        const order = await Order.findById(req.params.id).populate('products.product', 'name images');
        if (!order || order.user.toString() !== req.user.id) {
          return res.status(404).json({ error: 'Order not found' });
        }
        res.json(order);
      } catch (err) {
        res.status(400).json({ error: err.message });
      }
    });

    module.exports = router;