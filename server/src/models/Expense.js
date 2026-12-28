const mongoose = require('mongoose');

const EXPENSE_CATEGORIES = [
  'Food',
  'Travel',
  'Accommodation',
  'Groceries',
  'Utilities',
  'Entertainment',
  'Shopping',
  'Other',
];

const splitShareSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    memberName: {
      type: String,
      required: true,
      trim: true,
    },
    shareAmount: {
      type: Number,
      required: true,
      min: [0, 'Share amount cannot be negative'],
    },
    percentage: {
      type: Number,
      default: null,
      min: [0, 'Percentage cannot be negative'],
      max: [100, 'Percentage cannot exceed 100'],
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [120, 'Title must be under 120 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Expense amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
      max: [100000000, 'Amount exceeds allowed limit'],
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      default: 'Other',
    },
    date: {
      type: Date,
      required: [true, 'Expense date is required'],
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Notes must be under 500 characters'],
    },
    paidBy: {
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
    splitType: {
      type: String,
      enum: ['equal', 'exact', 'percentage'],
      required: true,
      default: 'equal',
    },
    splits: {
      type: [splitShareSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one participant is required',
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

expenseSchema.index({ groupId: 1, date: -1 });

module.exports = mongoose.model('Expense', expenseSchema);
module.exports.EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;
