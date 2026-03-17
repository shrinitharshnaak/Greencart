const Product = require('../models/Product');
const Order = require('../models/Order');
const calculateEcoScore = require('../utils/calculateEcoScore');

// @desc Fetch recommendations
// @route GET /api/products/recommendations
// @access Private
const getRecommendations = async (req, res) => {
  try {
    console.log('Recommendation - Fetching recommendations for user:', req.user.id);
    const orders = await Order.find({ user: req.user.id }).populate('products.product');
    if (orders.length === 0) {
      console.log('Recommendation - No orders, returning random products');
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
          console.log('Recommendation - Skipping product with missing ecoFactors:', item.product?._id);
        }
      });
    });

    const filter = { $or: [] };
    Object.entries(ecoFactorCounts).forEach(([key, values]) => {
      const mostCommon = Object.keys(values).sort((a, b) => values[b] - values[a])[0];
      if (mostCommon) {
        console.log('Recommendation - Adding filter:', key, mostCommon);
        filter.$or.push({ [`ecoFactors.${key}`]: mostCommon });
      }
    });

    if (filter.$or.length === 0) {
      console.log('Recommendation - No valid ecoFactors, returning random products');
      const randomProducts = await Product.find({ seller: { $ne: req.user.id } }).limit(4);
      return res.json(randomProducts);
    }

    const recommendations = await Product.find({
      $and: [
        filter,
        { seller: { $ne: req.user.id } }
      ]
    }).limit(4);

    console.log('Recommendation - Recommendations found:', recommendations.length);
    res.json(recommendations);
  } catch (err) {
    console.error('Recommendation - Detailed Error:', err);
    res.status(400).json({ error: 'Failed to fetch recommendations: ' + err.message });
  }
};

// @desc Create a product
// @route POST /api/products
// @access Private
const createProduct = async (req, res) => {
  try {
    const { name, description, price, ecoFactors } = req.body;
    if (!name || !description || !price || !ecoFactors) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const images = req.files.map(file => `uploads/${file.filename}`);
    const ecoFactorsParsed = typeof ecoFactors === 'string' ? JSON.parse(ecoFactors) : ecoFactors;

    const ecoScore = calculateEcoScore(ecoFactorsParsed);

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
};

// @desc Get all products
// @route GET /api/products
// @access Public
const getProducts = async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    console.error('Error in GET /api/products:', err);
    res.status(400).json({ error: err.message });
  }
};

// @desc Search products
// @route GET /api/products/search
// @access Public
const searchProducts = async (req, res) => {
  try {
    const { query, material, energy, packaging, transport, waste, certified } = req.query;
    console.log('Search - Query:', { query, material, energy, packaging, transport, waste, certified });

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
    console.log('Search - Products found:', products.length);
    res.json(products);
  } catch (err) {
    console.error('Search - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
};

// @desc Get product details
// @route GET /api/products/:id
// @access Public
const getProductById = async (req, res) => {
  try {
    console.log('Product Details - Product ID:', req.params.id);
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      console.log('Product Details - Error: Invalid ID format');
      return res.status(400).json({ error: 'Invalid product ID format' });
    }
    const product = await Product.findById(req.params.id).populate('reviews.user', 'name');
    if (!product) {
      console.log('Product Details - Error: Product not found');
      return res.status(404).json({ error: 'Product not found' });
    }
    console.log('Product Details - Product Found:', !!product);
    res.json(product);
  } catch (err) {
    console.error('Product Details - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
};

// @desc Add review to product
// @route POST /api/products/:id/reviews
// @access Private
const addProductReview = async (req, res) => {
  try {
    console.log('Review - Product ID:', req.params.id, 'User ID:', req.user.id);
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      console.log('Review - Error: Invalid ID format');
      return res.status(400).json({ error: 'Invalid product ID format' });
    }
    const { rating, comment } = req.body;
    if (!rating || !comment || rating < 1 || rating > 5) {
      console.log('Review - Error: Invalid rating or comment');
      return res.status(400).json({ error: 'Rating (1-5) and comment are required' });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      console.log('Review - Error: Product not found');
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
    console.log('Review - Review Added:', review);
    res.status(201).json(product);
  } catch (err) {
    console.error('Review - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
};

// @desc Update product
// @route PUT /api/products/:id
// @access Private
const updateProduct = async (req, res) => {
  try {
    console.log('Edit Product - Product ID:', req.params.id);

    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      console.log('Edit Product - Error: Invalid ID format');
      return res.status(400).json({ error: 'Invalid product ID format' });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      console.log('Edit Product - Error: Product not found');
      return res.status(404).json({ error: 'Product not found' });
    }

    if (product.seller.toString() !== req.user.id) {
      console.log('Edit Product - Error: Unauthorized');
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const { name, description, price, ecoFactors } = req.body;
    if (!name || !description || !price || !ecoFactors) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const ecoFactorsParsed = typeof ecoFactors === 'string' ? JSON.parse(ecoFactors) : ecoFactors;
    const ecoScore = calculateEcoScore(ecoFactorsParsed);

    product.name = name;
    product.description = description;
    product.price = price;
    product.ecoFactors = ecoFactorsParsed;
    product.ecoScore = ecoScore;

    if (req.files && req.files.length > 0) {
      product.images = req.files.map(file => `uploads/${file.filename}`);
    }

    await product.save();
    console.log('Edit Product - Product Updated:', product);
    res.json(product);
  } catch (err) {
    console.error('Edit Product - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
};

// @desc Delete product
// @route DELETE /api/products/:id
// @access Private
const deleteProduct = async (req, res) => {
  try {
    console.log('Delete Product - Product ID:', req.params.id);
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      console.log('Delete Product - Error: Invalid ID format');
      return res.status(400).json({ error: 'Invalid product ID format' });
    }
    const product = await Product.findById(req.params.id);
    if (!product) {
      console.log('Delete Product - Error: Product not found');
      return res.status(404).json({ error: 'Product not found' });
    }
    if (product.seller.toString() !== req.user.id) {
      console.log('Delete Product - Error: Unauthorized');
      return res.status(403).json({ error: 'Unauthorized' });
    }
    await Product.deleteOne({ _id: req.params.id });
    console.log('Delete Product - Product Deleted');
    res.json({ message: 'Product deleted' });
  } catch (err) {
    console.error('Delete Product - Error:', err.message);
    res.status(400).json({ error: err.message });
  }
};

module.exports = {
  getRecommendations,
  createProduct,
  getProducts,
  searchProducts,
  getProductById,
  addProductReview,
  updateProduct,
  deleteProduct
};
