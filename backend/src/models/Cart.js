const { Schema, model } = require('mongoose');

const WEEK = 7 * 24 * 60 * 60 * 1000;

const cartSchema = new Schema(
  {
    items: [
      {
        _id: false,
        product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
      },
    ],
    // TTL index: MongoDB deletes abandoned carts once expiresAt is reached
    expiresAt: { type: Date, default: () => new Date(Date.now() + WEEK), index: { expires: 0 } },
  },
  { timestamps: true },
);

// Every change to the cart pushes its expiration back
cartSchema.pre('save', function () {
  this.expiresAt = new Date(Date.now() + WEEK);
});

module.exports = model('Cart', cartSchema);
