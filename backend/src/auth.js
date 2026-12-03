const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const httpError = require('./httpError');

const scrypt = (password, salt) =>
  new Promise((resolve, reject) => crypto.scrypt(password, salt, 64, (err, key) => (err ? reject(err) : resolve(key))));

exports.hashPassword = async (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${(await scrypt(password, salt)).toString('hex')}`;
};

exports.verifyPassword = async (password, stored) => {
  const [salt, hash] = stored.split(':');
  const key = await scrypt(password, salt);
  // Constant-time comparison so response time does not leak how much of the hash matched
  return crypto.timingSafeEqual(key, Buffer.from(hash, 'hex'));
};

function secret() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');
  return process.env.JWT_SECRET;
}

exports.signToken = (user) => jwt.sign({ sub: user.id }, secret(), { expiresIn: '7d' });

exports.publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, role: user.role });

// Reads the Bearer token when there is one; guests go through with req.user undefined.
// The role is read from the database, not the token, so a role change applies immediately.
async function optionalAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next();
  const key = secret();
  let payload;
  try {
    payload = jwt.verify(header.slice(7), key);
  } catch {
    throw httpError(401, 'Session expirée, reconnectez-vous');
  }
  req.user = await User.findById(payload.sub);
  if (!req.user) throw httpError(401, 'Compte introuvable, reconnectez-vous');
  next();
}

exports.optionalAuth = optionalAuth;

exports.requireAuth = [
  optionalAuth,
  (req, res, next) => (req.user ? next() : next(httpError(401, 'Connexion requise'))),
];

exports.requireAdmin = [
  ...exports.requireAuth,
  (req, res, next) => (req.user.role === 'admin' ? next() : next(httpError(403, 'Accès réservé aux administrateurs'))),
];
