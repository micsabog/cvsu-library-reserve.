import { z } from 'zod';

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm format');
const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format').refine((s) => !isNaN(Date.parse(s)), 'Invalid date');
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const password = z.string().min(8, 'Password must be at least 8 characters').max(72);
const role = z.enum(['student', 'staff', 'admin', 'viewer']);

export const registerSchema = z.object({
  studentNumber: z.string().trim().min(4).max(30),
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(120),
  course: z.string().trim().max(30).optional(),
  password,
});
export const loginSchema = z.object({ studentNumber: z.string().trim().min(1), password: z.string().min(1) });

export const reservationSchema = z.object({
  resource: objectId,
  date: ymd,
  startTime: hhmm,
  endTime: hhmm,
  groupSize: z.coerce.number().int().min(1).max(50).default(1),
  purpose: z.string().trim().max(120).optional(),
});
export const rescheduleSchema = z.object({ date: ymd, startTime: hhmm, endTime: hhmm });
export const statusSchema = z.object({ action: z.enum(['approve', 'reject', 'checkin', 'complete', 'noshow']) });
export const availabilitySchema = z.object({
  type: z.enum(['computer', 'study_room', 'study_table']).optional(),
  date: ymd, startTime: hhmm, endTime: hhmm,
});

export const resourceSchema = z.object({
  name: z.string().trim().min(1).max(60),
  type: z.enum(['computer', 'study_room', 'study_table']),
  floorOrLocation: z.string().trim().max(100).optional(),
  capacity: z.coerce.number().int().min(1).max(100).default(1),
  status: z.enum(['available', 'maintenance']).default('available'),
  features: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
});

export const userCreateSchema = registerSchema.extend({ role });
export const userUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().optional(),
  course: z.string().trim().max(30).optional(),
  role: role.optional(),
  isActive: z.boolean().optional(),
  password: password.optional(),
});

export const settingsSchema = z.object({
  openTime: hhmm, closeTime: hhmm,
  maxHoursPerReservation: z.coerce.number().min(0.5).max(12),
  maxActiveBookingsPerUser: z.coerce.number().int().min(1).max(20),
  gracePeriodMinutes: z.coerce.number().int().min(0).max(120),
  advanceBookingDays: z.coerce.number().int().min(0).max(60),
}).refine((s) => s.closeTime > s.openTime, { message: 'closeTime must be after openTime', path: ['closeTime'] });
