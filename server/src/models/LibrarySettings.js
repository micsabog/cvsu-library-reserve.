import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema({
  openTime: { type: String, default: '07:00' },
  closeTime: { type: String, default: '18:00' },
  maxHoursPerReservation: { type: Number, default: 2, min: 0.5 },
  maxActiveBookingsPerUser: { type: Number, default: 2, min: 1 },
  gracePeriodMinutes: { type: Number, default: 15, min: 0 },
  advanceBookingDays: { type: Number, default: 7, min: 0 },
});

// Singleton: always returns the one settings document, creating defaults if needed
settingsSchema.statics.getSingleton = async function () {
  return (await this.findOne()) || (await this.create({}));
};

export default mongoose.model('LibrarySettings', settingsSchema);
