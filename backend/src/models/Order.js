const { Schema, model } = require('mongoose');

const orderSchema = new Schema(
  {
    // Snapshot of name/price so the order does not change if the product does
    items: [
      {
        _id: false,
        product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        name: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        quantity: { type: Number, required: true, min: 1 },
      },
    ],
    total: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'eur' },
    cart: { type: Schema.Types.ObjectId, ref: 'Cart' },
    // Set when the customer was logged in at checkout; guest orders have no user
    user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    paymentIntentId: { type: String, index: true },
    status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
  },
  { timestamps: true },
);

module.exports = model('Order', orderSchema);
