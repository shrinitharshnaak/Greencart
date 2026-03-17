const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// @desc Register a new user
// @route POST /api/users/register
// @access Public
const registerUser = async (req, res) => {
  try {
    console.log('Register - Request body:', req.body);
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      console.log('Register - Error: Missing required fields');
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      console.log('Register - Error: Invalid email format');
      return res.status(400).json({ error: 'Invalid email format' });
    }
    if (password.length < 6) {
      console.log('Register - Error: Password too short');
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      console.log('Register - Error: Email already exists');
      return res.status(400).json({ error: 'Email already exists' });
    }

    const user = new User({
      name,
      email: normalizedEmail,
      password // Let pre('save') hook handle hashing
    });
    await user.save();
    console.log('Register - User created:', user._id);

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.cookie('token', token, {
      httpOnly: true,
      secure: false, // Set to true in production with HTTPS
      sameSite: 'strict'
    });

    res.status(201).json({ 
      message: 'User registered successfully', 
      user: { id: user._id, name, email: normalizedEmail } 
    });
  } catch (err) {
    console.error('Register - Error:', err.message);
    res.status(400).json({ error: 'Registration failed: ' + err.message });
  }
};

// @desc Login user
// @route POST /api/users/login
// @access Public
const loginUser = async (req, res) => {
  try {
    console.log('Login - Request body:', req.body);
    const { email, password } = req.body;
    if (!email || !password) {
      console.log('Login - Error: Missing email or password');
      return res.status(400).json({ error: 'Email and password are required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      console.log('Login - Error: Invalid email format');
      return res.status(400).json({ error: 'Invalid email format' });
    }

    const normalizedEmail = email.toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      console.log('Login - Error: User not found');
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.log('Login - Error: Invalid password');
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.cookie('token', token, {
      httpOnly: true,
      secure: false, // Set to true in production with HTTPS
      sameSite: 'strict'
    });

    console.log('Login - User logged in:', user._id);
    res.json({ 
      message: 'Login successful', 
      user: { id: user._id, name: user.name, email: user.email } 
    });
  } catch (err) {
    console.error('Login - Error:', err.message);
    res.status(400).json({ error: 'Login failed: ' + err.message });
  }
};

// @desc Logout user
// @route POST /api/users/logout
// @access Private
const logoutUser = (req, res) => {
  console.log('Logout - Clearing token');
  res.clearCookie('token');
  res.json({ message: 'Logout successful' });
};

// @desc Get user profile
// @route GET /api/users/profile
// @access Private
const getUserProfile = async (req, res) => {
  try {
    console.log('Profile - Fetching profile for user:', req.user.id);
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      console.log('Profile - Error: User not found');
      return res.status(404).json({ error: 'User not found' });
    }
    console.log('Profile - Profile fetched:', user._id);
    res.json(user);
  } catch (err) {
    console.error('Profile - Error:', err.message);
    res.status(400).json({ error: 'Failed to fetch profile: ' + err.message });
  }
};

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  getUserProfile
};
