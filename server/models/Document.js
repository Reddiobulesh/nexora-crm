import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    originalName: { type: String, required: true },
    filename: { type: String, required: true },
    mimeType: { type: String, default: 'application/octet-stream' },
    size: { type: Number, default: 0 },
    category: {
      type: String,
      enum: ['Proposal', 'Contract', 'Invoice', 'Compliance', 'Customer Upload', 'Other'],
      default: 'Customer Upload',
    },
    customerAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CustomerAccount',
      required: true,
      index: true,
    },
    uploadedByRole: {
      type: String,
      enum: ['customer', 'staff'],
      default: 'customer',
    },
    uploadedByName: { type: String, default: '' },
    authorizedForCustomer: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Document', documentSchema);
