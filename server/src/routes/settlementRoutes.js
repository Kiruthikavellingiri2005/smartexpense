const express = require('express');
const { body, param } = require('express-validator');
const {
  getAllSettlements,
  recordSettlement,
  deleteSettlement,
} = require('../controllers/settlementController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/', getAllSettlements);

router.post(
  '/',
  [
    body('groupId').isMongoId().withMessage('Valid group ID is required.'),
    body('fromMemberId').isMongoId().withMessage('Valid payer is required.'),
    body('toMemberId').isMongoId().withMessage('Valid recipient is required.'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0.'),
    body('method')
      .optional()
      .isIn(['upi_manual', 'cash', 'bank_transfer', 'other'])
      .withMessage('Invalid settlement method.'),
    body('note').optional().trim().isLength({ max: 250 }).withMessage('Note is too long.'),
    body('settledAt').optional().isISO8601().withMessage('Invalid date.'),
  ],
  validateRequest,
  recordSettlement
);

router.delete(
  '/:settlementId',
  [param('settlementId').isMongoId().withMessage('Invalid settlement ID.')],
  validateRequest,
  deleteSettlement
);

module.exports = router;
