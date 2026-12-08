import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler, HttpError, logActivity } from '../utils/helpers.js';

const sign = (u) => jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
const pub = (u) => ({ id: u._id, studentNumber: u.studentNumber, fullName: u.fullName, email: u.email, role: u.role, course: u.course });

export const register = asyncHandler(async (req, res) => {
  const { studentNumber, fullName, email, course, password } = req.body;
  if (await User.exists({ $or: [{ studentNumber }, { email: email.toLowerCase() }] }))
    throw new HttpError(409, 'That student number or email is already registered');
  const user = await User.create({ studentNumber, fullName, email, course, role: 'student', passwordHash: await bcrypt.hash(password, 12) });
  await logActivity(user._id, 'USER_REGISTERED', `${studentNumber} created an account`);
  res.status(201).json({ token: sign(user), user: pub(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { studentNumber, password } = req.body;
  const user = await User.findOne({ studentNumber }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    throw new HttpError(401, 'Invalid student number or password');
  if (!user.isActive) throw new HttpError(403, 'This account is deactivated. Please see the library desk.');
  await logActivity(user._id, 'USER_LOGIN', `${studentNumber} signed in`);
  res.json({ token: sign(user), user: pub(user) });
});

export const me = (req, res) => res.json({ user: pub(req.user) });
