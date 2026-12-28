const express = require('express');
const { body, param } = require('express-validator');
const {
  createExpense,
  listExpenses,
  updateExpense,
  deleteExpense,
} = require('../controllers/expenseController');
const { EXPENSE_CATEGORIES } = require('../models/Expense');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/', listExpenses);

router.post(
  '/',
  [
    body('groupId').isMongoId().withMessage('Valid group ID is required.'),
    body('title').trim().isLength({ min: 2, max: 120 }).withMessage('Title must be between 2 and 120 characters.'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0.'),
    body('category').optional().isIn(EXPENSE_CATEGORIES).withMessage('Invalid expense category.'),
    body('date').optional().isISO8601().withMessage('Invalid expense date.'),
    body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes must be under 500 characters.'),
    body('paidByMemberId').isMongoId().withMessage('Valid payer is required.'),
    body('splitType').isIn(['equal', 'exact', 'percentage']).withMessage('Split type must be equal, exact, or percentage.'),
    body('participants').isArray({ min: 1 }).withMessage('Select at least one participant.'),
  ],
  validateRequest,
  createExpense
);

router.put(
  '/:expenseId',
  [
    param('expenseId').isMongoId().withMessage('Invalid expense ID.'),
    body('title').optional().trim().isLength({ min: 2, max: 120 }).withMessage('Title must be between 2 and 120 characters.'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than 0.'),
    body('category').optional().isIn(EXPENSE_CATEGORIES).withMessage('Invalid expense category.'),
    body('date').optional().isISO8601().withMessage('Invalid expense date.'),
    body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes must be under 500 characters.'),
    body('paidByMemberId').optional().isMongoId().withMessage('Valid payer is required.'),
    body('splitType').optional().isIn(['equal', 'exact', 'percentage']).withMessage('Invalid split type.'),
    body('participants').optional().isArray({ min: 1 }).withMessage('Select at least one participant.'),
  ],
  validateRequest,
  updateExpense
);

router.delete(
  '/:expenseId',
  [param('expenseId').isMongoId().withMessage('Invalid expense ID.')],
  validateRequest,
  deleteExpense
);

module.exports = router;
