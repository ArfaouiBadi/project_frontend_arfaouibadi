require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');

const img = (text) => `https://placehold.co/600x400/1e293b/e2e8f0?text=${encodeURIComponent(text)}`;

// Prices in cents
const products = [
  { name: 'Laptop Pro 14"', category: 'Laptops', price: 129900, stock: 8, description: 'Intel Core i7, 16 GB RAM, 512 GB SSD, 14" 2.8K display.' },
  { name: 'Ultrabook Air 13"', category: 'Laptops', price: 89900, stock: 12, description: 'Lightweight 1.1 kg, 8 GB RAM, 256 GB SSD, 15 h battery.' },
  { name: 'Gaming Desktop RTX', category: 'Desktops', price: 179900, stock: 4, description: 'Ryzen 7, RTX graphics, 32 GB RAM, 1 TB NVMe.' },
  { name: '27" 4K Monitor', category: 'Monitors', price: 34900, stock: 15, description: 'IPS panel, USB-C 65 W, HDR400.' },
  { name: 'Mechanical Keyboard', category: 'Accessories', price: 8900, stock: 30, description: 'Hot-swappable switches, RGB backlight, USB-C.' },
  { name: 'Wireless Mouse', category: 'Accessories', price: 3900, stock: 50, description: 'Ergonomic, 4000 DPI, 70 days of battery life.' },
  { name: 'NVMe SSD 1 TB', category: 'Storage', price: 7900, stock: 25, description: 'PCIe 4.0, up to 7000 MB/s read.' },
  { name: 'Noise-Cancelling Headset', category: 'Audio', price: 19900, stock: 0, description: 'Bluetooth 5.3, active noise cancelling, 30 h battery.' },
].map((p) => ({ ...p, image: img(p.name) }));

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await Product.deleteMany({});
  await Product.insertMany(products);
  console.log(`Seeded ${products.length} products`);
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
