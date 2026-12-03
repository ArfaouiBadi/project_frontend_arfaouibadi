const { Schema, model } = require('mongoose');

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, default: '', trim: true },
    description: { type: String, default: '' },
    // Prices are stored in cents to avoid floating point errors (Stripe uses cents too)
    price: { type: Number, required: true, min: 0, validate: Number.isInteger },
    category: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, min: 0, default: 0, validate: Number.isInteger },
    image: { type: String, default: '' },
    images: [String],
    specs: [{ _id: false, label: { type: String, required: true }, value: { type: String, required: true } }],
  },
  { timestamps: true },
);

module.exports = model('Product', productSchema);
