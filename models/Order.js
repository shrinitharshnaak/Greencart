const mongoose = require('mongoose');

    const orderSchema = new mongoose.Schema({
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      products: [
        {
          product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
          name: { type: String, required: true },
          price: { type: Number, required: true },
          image: { type: String },
          quantity: { type: Number, required: true, default: 1 }
        }
      ],
      total: { type: Number, required: true },
      shipping: {
        address: { type: String, required: true },
        city: { type: String, required: true },
        postalCode: { type: String, required: true },
        country: { type: String, required: true }
      },
      status: {
        type: String,
        enum: ['Pending', 'Shipped', 'Delivered', 'Cancelled'],
        default: 'Pending'
      },
      trackingNumber: { type: String },
      trackingUrl: { type: String },
      updatedAt: { type: Date, default: Date.now },
      createdAt: { type: Date, default: Date.now }
    });

    orderSchema.pre('save', function(next) {
      this.updatedAt = Date.now();
      next();
    });

    module.exports = mongoose.model('Order', orderSchema);