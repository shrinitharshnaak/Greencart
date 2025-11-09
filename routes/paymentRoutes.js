const express = require('express');
const router = express.Router();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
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

router.post('/create-checkout-session', auth, async (req, res) => {
  try {
    console.log('Payment Route - Creating checkout session for user:', req.user.id);
    const { cart } = req.body;
    if (!cart || !Array.isArray(cart) || cart.length === 0) {
      console.log('Payment Route - Error: Invalid cart');
      return res.status(400).json({ error: 'Cart is empty or invalid' });
    }

    const lineItems = cart.map(item => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.name,
          images: item.images.map(img => `http://localhost:5000/${img}`),
        },
        unit_amount: Math.round(item.price * 100), // Convert to cents
      },
      quantity: 1,
    }));

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: 'http://localhost:3000/success?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: 'http://localhost:3000/checkout',
      metadata: { userId: req.user.id },
    });

    console.log('Payment Route - Session created:', session.id);
    res.json({ id: session.id });
  } catch (err) {
    console.error('Payment Route - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;