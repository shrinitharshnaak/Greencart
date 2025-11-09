const express = require('express');
const multer = require('multer');
const path = require('path');
const Product = require('../models/Product');
const Order = require('../models/Order');
const router = express.Router();
const jwt = require('jsonwebtoken');

const storage = multer.diskStorage({
  destination: './uploads/',
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5000000 },
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Images only (jpeg, jpg, png)'));
    }
  }
});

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

router.get('/recommendations', auth, async (req, res) => {
  try {
    console.log('Recommendation Route - Fetching recommendations for user:', req.user.id);
    const orders = await Order.find({ user: req.user.id }).populate('products.product');
    if (orders.length === 0) {
      console.log('Recommendation Route - No orders, returning random products');
      const randomProducts = await Product.find({ seller: { $ne: req.user.id } }).limit(4);
      return res.json(randomProducts);
    }

    const ecoFactorCounts = {
      material: {},
      energy: {},
      packaging: {},
      transport: {},
      waste: {},
      certified: {}
    };

    orders.forEach(order => {
      order.products.forEach(item => {
        if (item.product && item.product.ecoFactors) {
          Object.entries(item.product.ecoFactors).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
              ecoFactorCounts[key][value] = (ecoFactorCounts[key][value] || 0) + 1;
            }
          });
        } else {
          console.log('Recommendation Route - Skipping product with missing ecoFactors:', item.product?._id);
        }
      });
    });

    const filter = { $or: [] };
    Object.entries(ecoFactorCounts).forEach(([key, values]) => {
      const mostCommon = Object.keys(values).sort((a, b) => values[b] - values[a])[0];
      if (mostCommon) {
        console.log('Recommendation Route - Adding filter:', key, mostCommon);
        filter.$or.push({ [`ecoFactors.${key}`]: mostCommon });
      }
    });

    if (filter.$or.length === 0) {
      console.log('Recommendation Route - No valid ecoFactors, returning random products');
      const randomProducts = await Product.find({ seller: { $ne: req.user.id } }).limit(4);
      return res.json(randomProducts);
    }

    const recommendations = await Product.find({
      $and: [
        filter,
        { seller: { $ne: req.user.id } }
      ]
    }).limit(4);

    console.log('Recommendation Route - Recommendations found:', recommendations.length);
    res.json(recommendations);
  } catch (err) {
    console.error('Recommendation Route - Detailed Error:', err);
    res.status(400).json({ error: 'Failed to fetch recommendations: ' + err.message });
  }
});

router.post('/', auth, upload.array('images', 5), async (req, res) => {
  try {
    const { name, description, price, ecoFactors } = req.body;
    if (!name || !description || !price || !ecoFactors) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const images = req.files.map(file => `uploads/${file.filename}`);
    const ecoFactorsParsed = typeof ecoFactors === 'string' ? JSON.parse(ecoFactors) : ecoFactors;

    const weights = {
      material: { recycled: 0.3, organic: 0.2, synthetic: 0.1 },
      energy: { renewable: 0.3, nonrenewable: 0.1 },
      packaging: { biodegradable: 0.2, recyclable: 0.15, plastic: 0.05 },
      transport: { local: 0.2, international: 0.05 },
      waste: { low: 0.2, high: 0.05 },
      certified: { true: 0.1, false: 0 }
    };

    let ecoScore = 0;
    for (const factor in ecoFactorsParsed) {
      if (weights[factor] && weights[factor][ecoFactorsParsed[factor]] !== undefined) {
        ecoScore += weights[factor][ecoFactorsParsed[factor]];
      }
    }

    const product = new Product({
      name,
      description,
      price,
      ecoFactors: ecoFactorsParsed,
      ecoScore,
      images,
      seller: req.user.id
    });
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    console.error('Error in POST /api/products:', err);
    res.status(400).json({ error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    console.error('Error in GET /api/products:', err);
    res.status(400).json({ error: err.message });
  }
});

router.get('/search', async (req, res) => {
  try {
    const { query, material, energy, packaging, transport, waste, certified } = req.query;
    console.log('Search Route - Query:', { query, material, energy, packaging, transport, waste, certified });

    const filter = {};
    if (query) {
      filter.name = { $regex: query, $options: 'i' };
    }
    if (material) filter['ecoFactors.material'] = material;
    if (energy) filter['ecoFactors.energy'] = energy;
    if (packaging) filter['ecoFactors.packaging'] = packaging;
    if (transport) filter['ecoFactors.transport'] = transport;
    if (waste) filter['ecoFactors.waste'] = waste;
    if (certified) filter['ecoFactors.certified'] = certified === 'true';

    const products = await Product.find(filter);
    console.log('Search Route - Products found:', products.length);
    res.json(products);
  } catch (err) {
    console.error('Search Route - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    console.log('Product Details Route - Product ID:', req.params.id);
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      console.log('Product Details Route - Error: Invalid ID format');
      return res.status(400).json({ error: 'Invalid product ID format' });
    }
    const product = await Product.findById(req.params.id).populate('reviews.user', 'name');
    if (!product) {
      console.log('Product Details Route - Error: Product not found');
      return res.status(404).json({ error: 'Product not found' });
    }
    console.log('Product Details Route - Product Found:', !!product);
    res.json(product);
  } catch (err) {
    console.error('Product Details Route - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

router.post('/:id/reviews', auth, async (req, res) => {
  try {
    console.log('Review Route - Product ID:', req.params.id, 'User ID:', req.user.id);
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      console.log('Review Route - Error: Invalid ID format');
      return res.status(400).json({ error: 'Invalid product ID format' });
    }
    const { rating, comment } = req.body;
    if (!rating || !comment || rating < 1 || rating > 5) {
      console.log('Review Route - Error: Invalid rating or comment');
      return res.status(400).json({ error: 'Rating (1-5) and comment are required' });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      console.log('Review Route - Error: Product not found');
      return res.status(404).json({ error: 'Product not found' });
    }

    const review = {
      user: req.user.id,
      rating,
      comment,
      createdAt: new Date()
    };

    product.reviews.push(review);
    await product.save();
    console.log('Review Route - Review Added:', review);
    res.status(201).json(product);
  } catch (err) {
    console.error('Review Route - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

router.put('/:id', auth, upload.array('images', 5), async (req, res) => {
  try {
    console.log('Edit Product Route - Product ID:', req.params.id);
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      console.log('Edit Product Route - Error: Invalid ID format');
      return res.status(400).json({ error: 'Invalid product ID format' });
    }
    const product = await Product.findById(req.params.id);
    if (!product) {
      console.log('Edit Product Route - Error: Product not found');
      return res.status(404).json({ error: 'Product not found' });
    }
    if (product.seller.toString() !== req.user.id) {
      console.log('Edit Product Route - Error: Unauthorized');
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const { name, description, price, ecoFactors } = req.body;
    if (!name || !description || !price || !ecoFactors) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const ecoFactorsParsed = typeof ecoFactors === 'string' ? JSON.parse(ecoFactors) : ecoFactors;

    const weights = {
      material: { recycled: 0.3, organic: 0.2, synthetic: 0.1 },
      energy: { renewable: 0.3, nonrenewable: 0.1 },
      packaging: { biodegradable: 0.2, recyclable: 0.15, plastic: 0.05 },
      transport: { local: 0.2, international: 0.05 },
      waste: { low: 0.2, high: 0.05 },
      certified: { true: 0.1, false: 0 }
    };

    let ecoScore = 0;
    for (const factor in ecoFactorsParsed) {
      if (weights[factor] && weights[factor][ecoFactorsParsed[factor]] !== undefined) {
        ecoScore += weights[factor][ecoFactorsParsed[factor]];
      }
    }

    product.name = name;
    product.description = description;
    product.price = price;
    product.ecoFactors = ecoFactorsParsed;
    product.ecoScore = ecoScore;
    if (req.files && req.files.length > 0) {
      product.images = req.files.map(file => `uploads/${file.filename}`);
    }

    await product.save();
    console.log('Edit Product Route - Product Updated:', product);
    res.json(product);
  } catch (err) {
    console.error('Edit Product Route - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    console.log('Delete Product Route - Product ID:', req.params.id);
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      console.log('Delete Product Route - Error: Invalid ID format');
      return res.status(400).json({ error: 'Invalid product ID format' });
    }
    const product = await Product.findById(req.params.id);
    if (!product) {
      console.log('Delete Product Route - Error: Product not found');
      return res.status(404).json({ error: 'Product not found' });
    }
    if (product.seller.toString() !== req.user.id) {
      console.log('Delete Product Route - Error: Unauthorized');
      return res.status(403).json({ error: 'Unauthorized' });
    }
    await Product.deleteOne({ _id: req.params.id });
    console.log('Delete Product Route - Product Deleted');
    res.json({ message: 'Product deleted' });
  } catch (err) {
    console.error('Delete Product Route - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;