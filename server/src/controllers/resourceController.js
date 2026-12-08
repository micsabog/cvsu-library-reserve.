import Resource from '../models/Resource.js';
import Reservation from '../models/Reservation.js';
import { asyncHandler, HttpError, logActivity, todayStr } from '../utils/helpers.js';

const DEAD = ['cancelled', 'no_show'];
const naturalSort = { locale: 'en', numericOrdering: true };

export const list = asyncHandler(async (req, res) => {
  const filter = req.query.type ? { type: req.query.type } : {};
  res.json(await Resource.find(filter).collation(naturalSort).sort({ name: 1 }));
});

// Live grid: every resource with a free / taken / maintenance state for the chosen slot
export const availability = asyncHandler(async (req, res) => {
  const { type, date, startTime, endTime } = req.query;
  const resources = await Resource.find(type ? { type } : {}).collation(naturalSort).sort({ name: 1 }).lean();
  const busy = await Reservation.find({
    date, status: { $nin: DEAD }, startTime: { $lt: endTime }, endTime: { $gt: startTime },
  }).populate('user', 'fullName').lean();
  const byResource = new Map(busy.map((b) => [String(b.resource), b]));
  const isStaff = ['staff', 'admin'].includes(req.user.role);

  res.json(resources.map((r) => {
    const b = byResource.get(String(r._id));
    return {
      ...r,
      state: r.status === 'maintenance' ? 'maintenance' : b ? 'taken' : 'free',
      ...(isStaff && b ? { occupant: b.user?.fullName, code: b.code, reservationStatus: b.status } : {}),
    };
  }));
});

export const create = asyncHandler(async (req, res) => {
  const resource = await Resource.create(req.body);
  await logActivity(req.user._id, 'RESOURCE_ADDED', `Added ${resource.name} (${resource.type})`);
  res.status(201).json(resource);
});

export const update = asyncHandler(async (req, res) => {
  const resource = await Resource.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!resource) throw new HttpError(404, 'Resource not found');
  await logActivity(req.user._id, 'RESOURCE_UPDATED', `${resource.name} → status ${resource.status}`);
  res.json(resource);
});

export const remove = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) throw new HttpError(404, 'Resource not found');
  const upcoming = await Reservation.exists({
    resource: resource._id, date: { $gte: todayStr() }, status: { $in: ['pending', 'confirmed', 'checked_in'] },
  });
  if (upcoming) throw new HttpError(409, 'This resource has upcoming reservations. Set it to maintenance instead.');
  await resource.deleteOne();
  await logActivity(req.user._id, 'RESOURCE_DELETED', `Deleted ${resource.name}`);
  res.json({ message: 'Resource deleted' });
});
