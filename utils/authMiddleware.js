const jwt = require('jsonwebtoken');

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

module.exports = { auth };
