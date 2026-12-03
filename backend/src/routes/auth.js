const router = require('express').Router();
const User = require('../models/User');
const httpError = require('../httpError');
const { hashPassword, verifyPassword, signToken, publicUser, requireAuth } = require('../auth');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normalize = (email) => String(email ?? '').toLowerCase().trim();

// Public sign-up always creates a customer; admins are created with `npm run create-admin`
router.post('/register', async (req, res) => {
  const { name, password } = req.body ?? {};
  const email = normalize(req.body?.email);
  if (typeof name !== 'string' || !name.trim()) throw httpError(400, 'Indiquez votre nom');
  if (!EMAIL.test(email)) throw httpError(400, 'Adresse e-mail invalide');
  if (typeof password !== 'string' || password.length < 8) {
    throw httpError(400, 'Le mot de passe doit contenir au moins 8 caractères');
  }
  if (await User.exists({ email })) throw httpError(409, 'Un compte existe déjà avec cet e-mail');

  const user = await User.create({ name, email, passwordHash: await hashPassword(password) });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', async (req, res) => {
  const user = await User.findOne({ email: normalize(req.body?.email) }).select('+passwordHash');
  // Same message whether the e-mail or the password is wrong, so accounts cannot be enumerated
  if (!user || !(await verifyPassword(String(req.body?.password ?? ''), user.passwordHash))) {
    throw httpError(401, 'E-mail ou mot de passe incorrect');
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', requireAuth, (req, res) => res.json(publicUser(req.user)));

module.exports = router;
