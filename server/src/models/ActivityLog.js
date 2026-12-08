import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true },
  details: String,
  timestamp: { type: Date, default: Date.now, index: true },
});

export default mongoose.model('ActivityLog', activityLogSchema);
