import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    priority: {
      type: String,
      enum: ['Normal', 'Important', 'Urgent'],
      default: 'Normal',
    },
    targetAudience: {
      type: String,
      enum: ['all', 'staff', 'customers'],
      default: 'all',
      index: true,
    },
    sendEmailBroadcast: { type: Boolean, default: true },
    createdBy: { type: String, default: 'NEXORA Admin' },
  },
  { timestamps: true }
);

export default mongoose.model('Announcement', announcementSchema);
