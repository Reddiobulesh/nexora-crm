import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const customerAccountSchema = new mongoose.Schema(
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
    password: { type: String, required: true, select: false },
    phone: { type: String, default: '' },
    company: { type: String, required: true, trim: true },
    jobTitle: { type: String, default: '' },
    address: { type: String, default: '' },
    industry: { type: String, default: 'Technology' },
    assignedSalesRep: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    customerRecordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    notificationPrefs: {
      enquiryUpdates: { type: Boolean, default: true },
      dealUpdates: { type: Boolean, default: true },
      appointmentReminders: { type: Boolean, default: true },
      ticketUpdates: { type: Boolean, default: true },
    },
    isActive: { type: Boolean, default: true },
    emailVerified: { type: Boolean, default: true },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved',
      index: true,
    },
    otpCodeHash: { type: String, select: false },
    otpExpiresAt: { type: Date, select: false },
    otpPurpose: { type: String, select: false },
    lastLogin: { type: Date, default: null },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

customerAccountSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

customerAccountSchema.methods.comparePassword = async function comparePassword(
  candidate
) {
  return bcrypt.compare(candidate, this.password);
};

export default mongoose.model('CustomerAccount', customerAccountSchema);
