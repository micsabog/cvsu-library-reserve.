import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  type: { type: String, enum: ['computer', 'study_room', 'study_table'], required: true },
  floorOrLocation: { type: String, trim: true },
  capacity: { type: Number, default: 1, min: 1 },
  status: { type: String, enum: ['available', 'maintenance'], default: 'available' },
  features: [{ type: String, trim: true }],
});

export default mongoose.model('Resource', resourceSchema);
