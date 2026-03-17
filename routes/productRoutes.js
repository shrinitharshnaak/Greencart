const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const {
  getRecommendations,
  createProduct,
  getProducts,
  searchProducts,
  getProductById,
  addProductReview,
  updateProduct,
  deleteProduct
} = require('../controllers/productController');
const { auth } = require('../utils/authMiddleware');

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

router.get('/recommendations', auth, getRecommendations);
router.post('/', auth, upload.array('images', 5), createProduct);
router.get('/', getProducts);
router.get('/search', searchProducts);
router.get('/:id', getProductById);
router.post('/:id/reviews', auth, addProductReview);
router.put('/:id', auth, upload.array('images', 5), updateProduct);
router.delete('/:id', auth, deleteProduct);

module.exports = router;
