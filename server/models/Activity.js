import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Call', 'Email', 'Meeting', 'WhatsApp', 'Note', 'Enquiry', 'Appointment', 'Ticket', 'Deal'],
      default: 'Note',
    },
    subject: { type: String, required: true },
    description: { type: String, default: '' },
    relatedType: { type: String, default: 'Customer' },
    relatedId: { type: String, default: '' },
    relatedName: { type: String, default: '' },
    customerAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CustomerAccount',
      default: null,
      index: true,
    },
    performedBy: { type: String, default: 'NEXORA System' },
    visibleToCustomer: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Activity', activitySchema);
