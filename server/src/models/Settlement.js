const mongoose = require('mongoose');

const settlementSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true,
    },
    fromMember: {
      memberId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
      },
      memberName: {
        type: String,
        required: true,
        trim: true,
      },
    },
    toMember: {
      memberId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
      },
      memberName: {
        type: String,
        required: true,
        trim: true,
      },
    },
    amount: {
      type: Number,
      required: [true, 'Settlement amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    method: {
      type: String,
      enum: ['upi_manual', 'cash', 'bank_transfer', 'other'],
      default: 'upi_manual',
    },
    note: {
      type: String,
      trim: true,
      default: '',
      maxlength: [250, 'Note must be under 250 characters'],
    },
    // Payment verification is intentionally not automated in this MVP
    verified: {
      type: Boolean,
      default: false,
    },
    settledAt: {
      type: Date,
      default: Date.now,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

settlementSchema.index({ groupId: 1, settledAt: -1 });

module.exports = mongoose.model('Settlement', settlementSchema);
