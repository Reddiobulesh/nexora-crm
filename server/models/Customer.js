import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: { type: String, default: '' },
    company: { type: String, required: true, trim: true },
    industry: { type: String, default: 'Technology' },
    category: {
      type: String,
      enum: ['Enterprise', 'Mid-Market', 'SMB'],
      default: 'Mid-Market',
    },
    segment: { type: String, default: 'Mid-Market' },
    lifetimeValue: { type: Number, default: 0 },
    satisfactionScore: { type: Number, default: 4.8 },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    portalAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CustomerAccount',
      default: null,
      index: true,
    },
    address: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Customer', customerSchema);
