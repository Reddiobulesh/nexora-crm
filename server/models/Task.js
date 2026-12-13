import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['Follow-up', 'Call', 'Meeting', 'Appointment', 'Reminder'],
      default: 'Follow-up',
    },
    dueDate: { type: String, required: true, index: true },
    dueTime: { type: String, default: '10:00' },
    durationMinutes: { type: Number, default: 30 },
    meetingType: {
      type: String,
      enum: ['Video Call', 'Phone Call', 'In-Person'],
      default: 'Video Call',
    },
    meetingLink: { type: String, default: '' },
    priority: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'In Progress', 'Completed', 'Overdue', 'Cancelled'],
      default: 'Pending',
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    customerAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CustomerAccount',
      default: null,
      index: true,
    },
    relatedType: { type: String, default: 'Customer' },
    relatedName: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Task', taskSchema);
