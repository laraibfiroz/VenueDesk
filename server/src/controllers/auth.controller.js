import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN });
}

function publicUser(user) {
  return user.toJSON();
}

export async function register(req, res) {
  const { name, email, password } = req.validated.body;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new AppError(409, 'DUPLICATE_VALUE', 'A user with that email already exists.');
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email: email.toLowerCase(), passwordHash, role: 'member' });
  res.status(201).json({ data: { user: publicUser(user), token: signToken(user) } });
}

export async function login(req, res) {
  const { email, password } = req.validated.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Invalid email or password');
  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) throw new AppError(401, 'UNAUTHENTICATED', 'Invalid email or password');
  res.json({ data: { user: publicUser(user), token: signToken(user) } });
}

export async function me(req, res) {
  res.json({ data: { user: publicUser(req.user) } });
}
