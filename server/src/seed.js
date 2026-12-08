import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import User from './models/User.js';
import Resource from './models/Resource.js';
import Reservation from './models/Reservation.js';
import Notification from './models/Notification.js';
import ActivityLog from './models/ActivityLog.js';
import LibrarySettings from './models/LibrarySettings.js';
import { todayStr, addDaysStr } from './utils/helpers.js';

await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cvsu_library_reserve');
await Promise.all([User, Resource, Reservation, Notification, ActivityLog, LibrarySettings].map((m) => m.deleteMany({})));
await LibrarySettings.create({});

const hash = (p) => bcrypt.hash(p, 12);
const people = [
  ['ADMIN-001', 'Maria Elena Reyes', 'admin@cvsu.edu.ph', 'admin', 'Admin@12345', 'Library Admin'],
  ['STAFF-001', 'Jose Antonio Ramos', 'staff@cvsu.edu.ph', 'staff', 'Staff@12345', 'Library Staff'],
  ['VIEWER-001', 'Dr. Lourdes Villanueva', 'viewer@cvsu.edu.ph', 'viewer', 'Viewer@12345', 'Faculty'],
  ['202210123', 'Juan Miguel Dela Cruz', 'juan.delacruz@cvsu.edu.ph', 'student', 'Student@12345', 'BSIT'],
  ['202210456', 'Angelica Mae Santos', 'angelica.santos@cvsu.edu.ph', 'student', 'Student@12345', 'BSCS'],
  ['202211789', 'Mark Anthony Bautista', 'mark.bautista@cvsu.edu.ph', 'student', 'Student@12345', 'BSIT'],
  ['202212034', 'Kristine Joy Mendoza', 'kristine.mendoza@cvsu.edu.ph', 'student', 'Student@12345', 'BSBA'],
  ['202209871', 'Paolo Gabriel Aquino', 'paolo.aquino@cvsu.edu.ph', 'student', 'Student@12345', 'BSEd'],
];
const users = [];
for (const [studentNumber, fullName, email, role, pw, course] of people)
  users.push(await User.create({ studentNumber, fullName, email, role, course, passwordHash: await hash(pw) }));
const students = users.filter((u) => u.role === 'student');

const pcSpecs = ['Core i7', '16GB RAM', 'VS Code', 'Dual Monitor'];
const resources = [];
for (let i = 1; i <= 10; i++)
  resources.push({ name: `PC-${String(i).padStart(2, '0')}`, type: 'computer', floorOrLocation: '2nd Floor - E-Library Wing', capacity: 1,
    features: i <= 5 ? pcSpecs : ['Core i5', '8GB RAM', 'MS Office', 'Internet Access'], status: i === 9 ? 'maintenance' : 'available' });
for (let i = 1; i <= 4; i++)
  resources.push({ name: `Study Room ${i}`, type: 'study_room', floorOrLocation: '3rd Floor - Collaboration Wing', capacity: i <= 2 ? 6 : 10,
    features: ['Whiteboard', 'AC', 'Power Outlets'] });
for (let i = 1; i <= 3; i++)
  resources.push({ name: `Quiet Table ${i}`, type: 'study_table', floorOrLocation: '1st Floor - Reading Area', capacity: 4, features: ['Quiet Zone', 'Power Outlets'] });
const R = await Resource.insertMany(resources);
const by = (n) => R.find((r) => r.name === n)._id;

const today = todayStr(), tomorrow = addDaysStr(today, 1);
const sample = [
  [0, 'PC-01', today, '08:00', '09:00', 'completed', 'Coding / Capstone'],
  [1, 'PC-02', today, '09:00', '10:00', 'checked_in', 'Thesis Research'],
  [2, 'PC-03', today, '13:00', '14:00', 'confirmed', 'Online Class'],
  [3, 'Study Room 1', today, '14:00', '16:00', 'pending', 'Group Study'],
  [4, 'PC-05', today, '07:00', '08:00', 'no_show', 'Research'],
  [0, 'PC-04', tomorrow, '10:00', '11:00', 'pending', 'Capstone'],
  [1, 'Quiet Table 2', tomorrow, '09:00', '10:30', 'confirmed', 'Review for exams'],
];
for (const [u, res, date, startTime, endTime, status, purpose] of sample) {
  const r = await Reservation.create({ user: students[u]._id, resource: by(res), date, startTime, endTime, status, purpose,
    groupSize: res.startsWith('Study Room') ? 4 : 1 });
  await Notification.create({ user: students[u]._id, reservation: r._id, message: `Reservation ${r.code} for ${res} is ${status.replace('_', ' ')}.` });
}

// Historical data so the reports have something to show
const pcs = R.filter((r) => r.type === 'computer' && r.status === 'available');
const weights = [8, 9, 10, 11, 13, 13, 14, 15, 9, 10, 8]; // peak around late morning / early afternoon
for (let i = 0; i < 90; i++) {
  const h = weights[Math.floor(Math.random() * weights.length)];
  const pick = Math.random() < 0.8 ? pcs[Math.floor(Math.random() ** 1.5 * pcs.length)] : R[10 + Math.floor(Math.random() * 7)];
  const date = addDaysStr(today, -(1 + Math.floor(Math.random() * 27)));
  const startTime = `${String(h).padStart(2, '0')}:00`;
  const clash = await Reservation.exists({ resource: pick._id, date, startTime });
  if (clash) continue;
  await Reservation.create({ user: students[Math.floor(Math.random() * students.length)]._id, resource: pick._id, date, startTime,
    endTime: `${String(h + 1).padStart(2, '0')}:00`, status: Math.random() < 0.12 ? 'no_show' : 'completed', purpose: 'Self-study' });
}

await ActivityLog.create({ actor: users[0]._id, action: 'SEED_COMPLETED', details: 'Sample data loaded' });
console.log(`Seeded ${users.length} users, ${R.length} resources, reservations and settings.`);
await mongoose.disconnect();
