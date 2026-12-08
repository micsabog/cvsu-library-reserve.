import bcrypt from 'bcrypt';
import User from '../models/User.js';
import Resource from '../models/Resource.js';
import Reservation from '../models/Reservation.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import LibrarySettings from '../models/LibrarySettings.js';
import { asyncHandler, HttpError, logActivity, toMin, todayStr, addDaysStr, escapeRx } from '../utils/helpers.js';

/* ---------- Users (admin) ---------- */
export const listUsers = asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.role) q.role = req.query.role;
  if (req.query.search) {
    const rx = new RegExp(escapeRx(String(req.query.search)), 'i');
    q.$or = [{ fullName: rx }, { studentNumber: rx }, { email: rx }];
  }
  res.json(await User.find(q).sort({ createdAt: -1 }).limit(500));
});

export const createUser = asyncHandler(async (req, res) => {
  const { password, ...rest } = req.body;
  if (await User.exists({ $or: [{ studentNumber: rest.studentNumber }, { email: rest.email.toLowerCase() }] }))
    throw new HttpError(409, 'That ID number or email is already registered');
  const user = await User.create({ ...rest, passwordHash: await bcrypt.hash(password, 12) });
  await logActivity(req.user._id, 'USER_CREATED', `${user.studentNumber} created as ${user.role}`);
  res.status(201).json(user);
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'User not found');
  const { password, ...changes } = req.body;
  const isSelf = String(user._id) === String(req.user._id);
  if (isSelf && (changes.isActive === false || (changes.role && changes.role !== 'admin')))
    throw new HttpError(400, 'You cannot deactivate or demote your own account');
  const details = [];
  if (changes.isActive !== undefined && changes.isActive !== user.isActive) details.push(changes.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED');
  if (changes.role && changes.role !== user.role) details.push(`role ${user.role} → ${changes.role}`);
  Object.assign(user, changes);
  if (password) user.passwordHash = await bcrypt.hash(password, 12);
  await user.save();
  const action = details.find((d) => d.startsWith('USER_')) || 'USER_UPDATED';
  await logActivity(req.user._id, action, `${user.studentNumber}${details.length ? `: ${details.join(', ')}` : ''}`);
  res.json(user);
});

/* ---------- Settings ---------- */
export const getSettings = asyncHandler(async (req, res) => res.json(await LibrarySettings.getSingleton()));

export const updateSettings = asyncHandler(async (req, res) => {
  const s = await LibrarySettings.getSingleton();
  Object.assign(s, req.body);
  await s.save();
  await logActivity(req.user._id, 'SETTINGS_UPDATED', JSON.stringify(req.body));
  res.json(s);
});

/* ---------- Notifications ---------- */
export const listNotifications = asyncHandler(async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);
  res.json({ items, unread });
});
export const readAll = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ ok: true });
});
export const readOne = asyncHandler(async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { isRead: true });
  res.json({ ok: true });
});

/* ---------- Activity log ---------- */
export const listLogs = asyncHandler(async (req, res) => {
  res.json(await ActivityLog.find().sort({ timestamp: -1 }).limit(Math.min(Number(req.query.limit) || 200, 1000)).populate('actor', 'fullName studentNumber role'));
});

/* ---------- Reports ---------- */
export const reportSummary = asyncHandler(async (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
  const from = addDaysStr(todayStr(), -days);
  const rows = await Reservation.find({ date: { $gte: from } }).populate('resource', 'name type').lean();

  const byStatus = {}, hours = Array(24).fill(0), perResource = {};
  for (const r of rows) {
    byStatus[r.status] = (byStatus[r.status] || 0) + 1;
    if (['cancelled', 'no_show'].includes(r.status)) continue;
    for (let h = Math.floor(toMin(r.startTime) / 60); h < Math.ceil(toMin(r.endTime) / 60); h++) hours[h]++;
    const key = r.resource?.name || '(deleted)';
    perResource[key] ||= { name: key, type: r.resource?.type, count: 0 };
    perResource[key].count++;
  }
  const attended = (byStatus.completed || 0) + (byStatus.checked_in || 0);
  const noShows = byStatus.no_show || 0;

  const inventoryRows = await Resource.aggregate([{ $group: { _id: { type: '$type', status: '$status' }, count: { $sum: 1 } } }]);
  res.json({
    days, total: rows.length, byStatus,
    noShowRate: attended + noShows ? Math.round((noShows / (attended + noShows)) * 1000) / 10 : 0,
    busiestHours: hours.map((count, hour) => ({ hour, count })).slice(6, 20),
    mostUsed: Object.values(perResource).sort((a, b) => b.count - a.count).slice(0, 10),
    inventory: inventoryRows.map((i) => ({ type: i._id.type, status: i._id.status, count: i.count })),
  });
});
