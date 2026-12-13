import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipientType: {
      type: String,
      enum: ['staff', 'customer'],
      required: true,
      index: true,
    },
    recipientUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    recipientCustomerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CustomerAccount',
      default: null,
      index: true,
    },
    category: { type: String, default: 'General' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
    link: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Notification', notificationSchema);
