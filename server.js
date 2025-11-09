const express = require('express');
    const mongoose = require('mongoose');
    const dotenv = require('dotenv');
    const cors = require('cors');
    const path = require('path');
    const cookieParser = require('cookie-parser');
    const rateLimit = require('express-rate-limit');
    const winston = require('winston');
    const userRoutes = require('./routes/userRoutes');
    const productRoutes = require('./routes/productRoutes');
    const orderRoutes = require('./routes/orderRoutes');
    const notificationRoutes = require('./routes/notificationRoutes');

    dotenv.config();

    const logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
      transports: [
        new winston.transports.File({ filename: 'error.log', level: 'error' }),
        new winston.transports.File({ filename: 'combined.log' }),
        new winston.transports.Console()
      ]
    });

    const app = express();

    const limiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 100,
      message: 'Too many requests from this IP, please try again later.'
    });
    app.use(limiter);

    app.use(cors({ credentials: true, origin: 'http://localhost:3000' }));
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(cookieParser());
    app.use('/uploads', express.static(path.join(__dirname, 'Uploads')));

    logger.info('Connecting to MongoDB', { uri: process.env.MONGO_URI });
    mongoose.connect(process.env.MONGO_URI)
      .then(() => logger.info('MongoDB connected'))
      .catch(err => logger.error('MongoDB connection error:', err));

    app.use('/api/users', userRoutes);
    app.use('/api/products', productRoutes);
    app.use('/api/orders', orderRoutes);
    app.use('/api/notifications', notificationRoutes);

    app.get('/', (req, res) => res.send('API running'));

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => logger.info(`Server running on port ${PORT}`));