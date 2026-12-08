import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as S from '../utils/schemas.js';
import * as auth from '../controllers/authController.js';
import * as res_ from '../controllers/resourceController.js';
import * as rsv from '../controllers/reservationController.js';
import * as misc from '../controllers/miscController.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in 15 minutes.' } });
const staff = authorize('staff', 'admin');
const admin = authorize('admin');
const booker = authorize('student', 'staff', 'admin'); // viewers are read-only

// Auth
router.post('/auth/register', authLimiter, validate(S.registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(S.loginSchema), auth.login);
router.get('/auth/me', authenticate, auth.me);

router.use(authenticate);

// Resources
router.get('/resources', res_.list);
router.get('/resources/availability', validate(S.availabilitySchema, 'query'), res_.availability);
router.post('/resources', admin, validate(S.resourceSchema), res_.create);
router.put('/resources/:id', admin, validate(S.resourceSchema), res_.update);
router.delete('/resources/:id', admin, res_.remove);

// Reservations
router.get('/reservations/mine', rsv.mine);
router.get('/reservations/stats', staff, rsv.stats);
router.post('/reservations/release', staff, rsv.release);
router.get('/reservations', staff, rsv.list);
router.post('/reservations', booker, validate(S.reservationSchema), rsv.create);
router.patch('/reservations/:id/reschedule', booker, validate(S.rescheduleSchema), rsv.reschedule);
router.patch('/reservations/:id/cancel', booker, rsv.cancel);
router.patch('/reservations/:id/status', staff, validate(S.statusSchema), rsv.updateStatus);

// Notifications
router.get('/notifications', misc.listNotifications);
router.patch('/notifications/read-all', misc.readAll);
router.patch('/notifications/:id/read', misc.readOne);

// Settings, reports, users, logs
router.get('/settings', misc.getSettings);
router.put('/settings', admin, validate(S.settingsSchema), misc.updateSettings);
router.get('/reports/summary', authorize('staff', 'admin', 'viewer'), misc.reportSummary);
router.get('/users', admin, misc.listUsers);
router.post('/users', admin, validate(S.userCreateSchema), misc.createUser);
router.patch('/users/:id', admin, validate(S.userUpdateSchema), misc.updateUser);
router.get('/logs', admin, misc.listLogs);

export default router;
