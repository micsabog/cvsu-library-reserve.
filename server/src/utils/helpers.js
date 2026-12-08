import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const pad = (n) => String(n).padStart(2, '0');
export const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const todayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const nowMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes();
export const addDaysStr = (s, n) => { const [y, m, d] = s.split('-').map(Number); return todayStr(new Date(y, m - 1, d + n)); };
export const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const logActivity = (actor, action, details) =>
  ActivityLog.create({ actor, action, details }).catch((e) => console.error('Audit log failed:', e.message));

export const notify = (user, reservation, message) =>
  Notification.create({ user, reservation, message }).catch((e) => console.error('Notify failed:', e.message));
