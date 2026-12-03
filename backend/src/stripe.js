const Stripe = require('stripe');

let client;
// Created lazily so the key is read after dotenv has loaded (and tests can set it)
module.exports = () => (client ??= new Stripe(process.env.STRIPE_SECRET_KEY));
