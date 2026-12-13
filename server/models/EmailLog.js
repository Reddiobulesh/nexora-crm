import mongoose from 'mongoose';

const emailLogSchema = new mongoose.Schema(
  {
    to: { type: String, required: true, index: true },
    subject: { type: String, required: true },
    category: {
      type: String,
      enum: [
        'welcome',
        'otp',
        'approval',
        'announcement',
        'login_alert',
        'password_reset',
        'enquiry',
        'deal',
        'appointment',
        'ticket',
        'campaign',
        'test',
        'general',
      ],
      default: 'general',
    },
    status: {
      type: String,
      enum: ['sent', 'test_mode', 'failed'],
      default: 'sent',
    },
    messageId: { type: String, default: '' },
    error: { type: String, default: '' },
    campaignId: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('EmailLog', emailLogSchema);
