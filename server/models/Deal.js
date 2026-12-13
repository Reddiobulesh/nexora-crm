import mongoose from 'mongoose';

const dealSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, default: '' },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    customerAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CustomerAccount',
      default: null,
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    value: { type: Number, required: true, min: 0 },
    stage: {
      type: String,
      enum: ['New Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'],
      default: 'New Lead',
      index: true,
    },
    probability: { type: Number, default: 15, min: 0, max: 100 },
    expectedCloseDate: { type: String, default: '2026-12-30' },
    proposalSummary: { type: String, default: '' },
    visibleToCustomer: { type: Boolean, default: true },
    notes: { type: String, default: '' },
    wonLostReason: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Deal', dealSchema);
