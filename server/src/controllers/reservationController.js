import Reservation from '../models/Reservation.js';
import Resource from '../models/Resource.js';
import User from '../models/User.js';
import LibrarySettings from '../models/LibrarySettings.js';
import { asyncHandler, HttpError, logActivity, notify, toMin, todayStr, nowMin, addDaysStr, escapeRx } from '../utils/helpers.js';

const ACTIVE = ['pending', 'confirmed', 'checked_in'];
const DEAD = ['cancelled', 'no_show'];
const populateAll = (q) => q.populate('user', 'fullName studentNumber course').populate('resource', 'name type floorOrLocation');

/** Central rule engine: library hours, duration, advance window, per-user cap, and double-booking. */
async function assertBookable({ userId, resourceId, date, startTime, endTime, groupSize = 1, excludeId }) {
  const s = await LibrarySettings.getSingleton();
  const resource = await Resource.findById(resourceId);
  if (!resource) throw new HttpError(404, 'Resource not found');
  if (resource.status !== 'available') throw new HttpError(409, `${resource.name} is under maintenance`);
  if (groupSize > resource.capacity) throw new HttpError(400, `${resource.name} fits up to ${resource.capacity} ${resource.capacity === 1 ? 'person' : 'people'}`);

  const start = toMin(startTime), end = toMin(endTime);
  if (end <= start) throw new HttpError(400, 'End time must be after start time');
  if (start < toMin(s.openTime) || end > toMin(s.closeTime)) throw new HttpError(400, `The library is open ${s.openTime} to ${s.closeTime}`);
  if (end - start > s.maxHoursPerReservation * 60) throw new HttpError(400, `Reservations are limited to ${s.maxHoursPerReservation} hour(s)`);

  const today = todayStr();
  if (date < today) throw new HttpError(400, 'You cannot book a past date');
  if (date > addDaysStr(today, s.advanceBookingDays)) throw new HttpError(400, `You can book up to ${s.advanceBookingDays} day(s) ahead`);
  if (date === today && end <= nowMin()) throw new HttpError(400, 'That time slot has already passed');

  const own = excludeId ? { _id: { $ne: excludeId } } : {};
  const activeCount = await Reservation.countDocuments({ user: userId, status: { $in: ACTIVE }, date: { $gte: today }, ...own });
  if (activeCount >= s.maxActiveBookingsPerUser)
    throw new HttpError(409, `You already have ${activeCount} active booking(s). The limit is ${s.maxActiveBookingsPerUser}.`);

  // Overlap: (newStart < existingEnd) AND (newEnd > existingStart); HH:mm strings compare correctly
  const clash = await Reservation.exists({
    resource: resourceId, date, status: { $nin: DEAD },
    startTime: { $lt: endTime }, endTime: { $gt: startTime }, ...own,
  });
  if (clash) throw new HttpError(409, `${resource.name} is already reserved for that time`);
  return resource;
}

const when = (r) => `${r.date} ${r.startTime}-${r.endTime}`;

export const create = asyncHandler(async (req, res) => {
  const { resource: resourceId, date, startTime, endTime, groupSize, purpose } = req.body;
  const resource = await assertBookable({ userId: req.user._id, resourceId, date, startTime, endTime, groupSize });
  const r = await Reservation.create({ user: req.user._id, resource: resourceId, date, startTime, endTime, groupSize, purpose });
  await notify(req.user._id, r._id, `Request received for ${resource.name} on ${when(r)}. Show code ${r.code} at the desk once approved.`);
  await logActivity(req.user._id, 'RESERVATION_CREATED', `${r.code}: ${resource.name} ${when(r)}`);
  res.status(201).json(await populateAll(Reservation.findById(r._id)));
});

export const reschedule = asyncHandler(async (req, res) => {
  const r = await Reservation.findById(req.params.id);
  if (!r) throw new HttpError(404, 'Reservation not found');
  if (String(r.user) !== String(req.user._id) && req.user.role !== 'admin') throw new HttpError(403, 'This is not your reservation');
  if (!['pending', 'confirmed'].includes(r.status)) throw new HttpError(409, `A ${r.status.replace('_', ' ')} reservation cannot be rescheduled`);
  const { date, startTime, endTime } = req.body;
  await assertBookable({ userId: r.user, resourceId: r.resource, date, startTime, endTime, groupSize: r.groupSize, excludeId: r._id });
  Object.assign(r, { date, startTime, endTime, status: 'pending', reminded: false });
  await r.save();
  await notify(r.user, r._id, `Reservation ${r.code} moved to ${when(r)} and is awaiting approval.`);
  await logActivity(req.user._id, 'RESERVATION_RESCHEDULED', `${r.code} → ${when(r)}`);
  res.json(await populateAll(Reservation.findById(r._id)));
});

export const cancel = asyncHandler(async (req, res) => {
  const r = await Reservation.findById(req.params.id);
  if (!r) throw new HttpError(404, 'Reservation not found');
  const isStaff = ['staff', 'admin'].includes(req.user.role);
  if (String(r.user) !== String(req.user._id) && !isStaff) throw new HttpError(403, 'This is not your reservation');
  if (!['pending', 'confirmed'].includes(r.status)) throw new HttpError(409, `A ${r.status.replace('_', ' ')} reservation cannot be cancelled`);
  r.status = 'cancelled';
  await r.save();
  if (String(r.user) !== String(req.user._id)) await notify(r.user, r._id, `Reservation ${r.code} was cancelled by library staff.`);
  await logActivity(req.user._id, 'RESERVATION_CANCELLED', r.code);
  res.json(await populateAll(Reservation.findById(r._id)));
});

export const mine = asyncHandler(async (req, res) => {
  res.json(await populateAll(Reservation.find({ user: req.user._id }).sort({ date: -1, startTime: -1 }).limit(100)));
});

export const list = asyncHandler(async (req, res) => {
  const { status, date, search } = req.query;
  const q = {};
  if (status) q.status = status;
  if (date) q.date = date;
  if (search) {
    const rx = new RegExp(escapeRx(String(search).trim()), 'i');
    const users = await User.find({ $or: [{ fullName: rx }, { studentNumber: rx }] }).select('_id');
    q.$or = [{ code: rx }, { user: { $in: users.map((u) => u._id) } }];
  }
  res.json(await populateAll(Reservation.find(q).sort({ date: -1, startTime: -1 }).limit(300)));
});

const FLOW = {
  approve:  { from: ['pending'], to: 'confirmed', msg: (r) => `Reservation ${r.code} was approved. See you on ${when(r)}!` },
  reject:   { from: ['pending'], to: 'cancelled', msg: (r) => `Reservation ${r.code} was not approved. Please book another slot.` },
  checkin:  { from: ['confirmed'], to: 'checked_in', msg: (r) => `You are checked in for ${r.code}. Enjoy your session.` },
  complete: { from: ['checked_in'], to: 'completed', msg: (r) => `Session ${r.code} is complete. Thank you for using the library.` },
  noshow:   { from: ['pending', 'confirmed'], to: 'no_show', msg: (r) => `Reservation ${r.code} was marked as a no-show and the slot was released.` },
};

export const updateStatus = asyncHandler(async (req, res) => {
  const step = FLOW[req.body.action];
  const r = await Reservation.findById(req.params.id);
  if (!r) throw new HttpError(404, 'Reservation not found');
  if (!step.from.includes(r.status)) throw new HttpError(409, `Cannot ${req.body.action} a reservation that is ${r.status.replace('_', ' ')}`);
  const prev = r.status;
  r.status = step.to;
  await r.save();
  await notify(r.user, r._id, step.msg(r));
  await logActivity(req.user._id, 'STATUS_UPDATED', `${r.code}: ${prev} → ${r.status}`);
  res.json(await populateAll(Reservation.findById(r._id)));
});

export const stats = asyncHandler(async (req, res) => {
  const today = todayStr();
  const [stats = { todays: 0, checkedIn: 0, pending: 0, noShows: 0 }] = await Reservation.aggregate([
    { $group: {
      _id: null,
      todays: { $sum: { $cond: [{ $and: [{ $eq: ['$date', today] }, { $not: [{ $in: ['$status', DEAD] }] }] }, 1, 0] } },
      checkedIn: { $sum: { $cond: [{ $and: [{ $eq: ['$date', today] }, { $eq: ['$status', 'checked_in'] }] }, 1, 0] } },
      pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
      noShows: { $sum: { $cond: [{ $and: [{ $eq: ['$date', today] }, { $eq: ['$status', 'no_show'] }] }, 1, 0] } },
    } },
  ]);
  res.json({ todays: stats.todays, checkedIn: stats.checkedIn, pending: stats.pending, noShows: stats.noShows });
});

/** Frees slots that were never claimed. Runs every minute (server.js) and on demand via POST /reservations/release. */
export async function releaseNoShows() {
  const s = await LibrarySettings.getSingleton();
  const today = todayStr(), now = nowMin();
  const stale = await Reservation.find({ status: { $in: ['pending', 'confirmed'] }, date: { $lte: today } });
  let released = 0;
  for (const r of stale) {
    if (r.date === today && toMin(r.startTime) + s.gracePeriodMinutes >= now) continue;
    const wasConfirmed = r.status === 'confirmed';
    r.status = wasConfirmed ? 'no_show' : 'cancelled';
    await r.save();
    await notify(r.user, r._id, wasConfirmed
      ? `Reservation ${r.code} was released as a no-show after the ${s.gracePeriodMinutes}-minute grace period.`
      : `Reservation ${r.code} expired because it was never approved.`);
    if (wasConfirmed) await logActivity(null, 'AUTO_NO_SHOW', `${r.code} released by grace-period check`);
    released++;
  }
  return released;
}

/** One reminder per confirmed booking, sent within 30 minutes of start. */
export async function sendReminders() {
  const today = todayStr(), now = nowMin();
  const soon = await Reservation.find({ date: today, status: 'confirmed', reminded: false }).populate('resource', 'name');
  for (const r of soon) {
    const diff = toMin(r.startTime) - now;
    if (diff >= 0 && diff <= 30) {
      await notify(r.user, r._id, `Reminder: ${r.resource?.name} starts at ${r.startTime}. Code ${r.code}.`);
      r.reminded = true;
      await r.save();
    }
  }
}

export const release = asyncHandler(async (req, res) => {
  const released = await releaseNoShows();
  await logActivity(req.user._id, 'AUTO_RELEASE_TRIGGERED', `${released} slot(s) released`);
  res.json({ released });
});
