const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  ecoFactors: {
    material: { type: String, enum: ['recycled', 'organic', 'synthetic'], required: true },
    energy: { type: String, enum: ['renewable', 'nonrenewable'], required: true },
    packaging: { type: String, enum: ['biodegradable', 'recyclable', 'plastic'], required: true },
    transport: { type: String, enum: ['local', 'international'], required: true },
    waste: { type: String, enum: ['low', 'high'], required: true },
    certified: { type: Boolean, required: true }
  },
  ecoScore: { type: Number, required: true },
  images: [{ type: String }],
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reviews: [
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      rating: { type: Number, required: true, min: 1, max: 5 },
      comment: { type: String, required: true },
      createdAt: { type: Date, default: Date.now }
    }
  ]
});

module.exports = mongoose.model('Product', productSchema);