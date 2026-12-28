const mongoose = require('mongoose');

const groupMemberSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    name: {
      type: String,
      required: [true, 'Member name is required'],
      trim: true,
      maxlength: [80, 'Member name must be under 80 characters'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    upiId: {
      type: String,
      trim: true,
      default: '',
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Group name is required'],
      trim: true,
      minlength: [2, 'Group name must be at least 2 characters'],
      maxlength: [100, 'Group name must be under 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [400, 'Description must be under 400 characters'],
    },
    category: {
      type: String,
      enum: ['Trip', 'Home', 'Office', 'Event', 'Friends', 'Other'],
      default: 'Friends',
    },
    currency: {
      type: String,
      enum: ['INR'],
      default: 'INR',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: {
      type: [groupMemberSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

groupSchema.index({ 'members.userId': 1 });
groupSchema.index({ 'members.email': 1 });

module.exports = mongoose.model('Group', groupSchema);
