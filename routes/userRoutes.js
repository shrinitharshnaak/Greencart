const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = (req, res, next) => {
  const token = req.cookies.token;
  console.log('Auth Middleware - Token:', token ? 'Present' : 'Missing');
  if (!token) {
    console.log('Auth Middleware - Error: No token provided');
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('Auth Middleware - Decoded:', decoded);
    req.user = decoded;
    next();
  } catch (err) {
    console.error('Auth Middleware - Error:', err.message);
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

router.post('/register', async (req, res) => {
  try {
    console.log('Register Route - Request body:', req.body);
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      console.log('Register Route - Error: Missing required fields');
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      console.log('Register Route - Error: Invalid email format');
      return res.status(400).json({ error: 'Invalid email format' });
    }
    if (password.length < 6) {
      console.log('Register Route - Error: Password too short');
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      console.log('Register Route - Error: Email already exists');
      return res.status(400).json({ error: 'Email already exists' });
    }

    const user = new User({
      name,
      email: normalizedEmail,
      password // Let pre('save') hook handle hashing
    });
    await user.save();
    console.log('Register Route - User created:', user._id);

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.cookie('token', token, {
      httpOnly: true,
      secure: false, // Set to true in production with HTTPS
      sameSite: 'strict'
    });

    res.status(201).json({ message: 'User registered successfully', user: { id: user._id, name, email: normalizedEmail } });
  } catch (err) {
    console.error('Register Route - Error:', err.message);
    res.status(400).json({ error: 'Registration failed: ' + err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    console.log('Login Route - Request body:', req.body);
    const { email, password } = req.body;
    if (!email || !password) {
      console.log('Login Route - Error: Missing email or password');
      return res.status(400).json({ error: 'Email and password are required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      console.log('Login Route - Error: Invalid email format');
      return res.status(400).json({ error: 'Invalid email format' });
    }

    const normalizedEmail = email.toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      console.log('Login Route - Error: User not found');
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.log('Login Route - Error: Invalid password');
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.cookie('token', token, {
      httpOnly: true,
      secure: false, // Set to true in production with HTTPS
      sameSite: 'strict'
    });

    console.log('Login Route - User logged in:', user._id);
    res.json({ message: 'Login successful', user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    console.error('Login Route - Error:', err.message);
    res.status(400).json({ error: 'Login failed: ' + err.message });
  }
});

router.post('/logout', (req, res) => {
  console.log('Logout Route - Clearing token');
  res.clearCookie('token');
  res.json({ message: 'Logout successful' });
});

router.get('/profile', auth, async (req, res) => {
  try {
    console.log('Profile Route - Fetching profile for user:', req.user.id);
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      console.log('Profile Route - Error: User not found');
      return res.status(404).json({ error: 'User not found' });
    }
    console.log('Profile Route - Profile fetched:', user._id);
    res.json(user);
  } catch (err) {
    console.error('Profile Route - Error:', err.message);
    res.status(400).json({ error: 'Failed to fetch profile: ' + err.message });
  }
});

module.exports = router;