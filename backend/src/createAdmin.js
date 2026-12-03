// Creates (or promotes) the admin account: npm run create-admin
// Reads ADMIN_EMAIL, ADMIN_PASSWORD and optional ADMIN_NAME from the environment / backend/.env
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const { hashPassword } = require('./auth');

const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = 'Administrateur' } = process.env;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 8 characters) in backend/.env');
  process.exit(1);
}

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await User.findOneAndUpdate(
    { email: ADMIN_EMAIL.toLowerCase().trim() },
    { name: ADMIN_NAME, role: 'admin', passwordHash: await hashPassword(ADMIN_PASSWORD) },
    { upsert: true, runValidators: true },
  );
  console.log(`Admin account ready: ${ADMIN_EMAIL}`);
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
