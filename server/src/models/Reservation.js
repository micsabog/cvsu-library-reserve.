import mongoose from 'mongoose';
import crypto from 'crypto';

const reservationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', required: true },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  endTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  groupSize: { type: Number, default: 1, min: 1 },
  purpose: { type: String, trim: true },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'checked_in', 'completed', 'cancelled', 'no_show'],
    default: 'pending',
  },
  code: { type: String, unique: true, required: true },
  reminded: { type: Boolean, default: false }, // internal flag so reminders are sent once
  createdAt: { type: Date, default: Date.now },
});

reservationSchema.index({ resource: 1, date: 1, startTime: 1 });

// Auto-generate a unique 4-char code (falls back to 6 chars if collisions persist)
reservationSchema.pre('validate', async function () {
  if (this.code) return;
  for (let i = 0; i < 10; i++) {
    const len = i < 6 ? 4 : 6;
    const code = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, len);
    if (!(await this.constructor.exists({ code }))) { this.code = code; return; }
  }
  throw new Error('Could not generate a unique reservation code');
});

export default mongoose.model('Reservation', reservationSchema);
