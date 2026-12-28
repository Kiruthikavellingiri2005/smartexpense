const express = require('express');
const { body, param } = require('express-validator');
const {
  createGroup,
  listGroups,
  getGroupDetails,
  updateGroup,
  deleteGroup,
  addMember,
  updateMember,
  removeMember,
} = require('../controllers/groupController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/', listGroups);

router.post(
  '/',
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Group name must be between 2 and 100 characters.'),
    body('description').optional().trim().isLength({ max: 400 }).withMessage('Description is too long.'),
    body('category')
      .optional()
      .isIn(['Trip', 'Home', 'Office', 'Event', 'Friends', 'Other'])
      .withMessage('Invalid group category.'),
  ],
  validateRequest,
  createGroup
);

router.get(
  '/:groupId',
  [param('groupId').isMongoId().withMessage('Invalid group ID.')],
  validateRequest,
  getGroupDetails
);

router.put(
  '/:groupId',
  [
    param('groupId').isMongoId().withMessage('Invalid group ID.'),
    body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Group name must be 2 to 100 characters.'),
    body('description').optional().trim().isLength({ max: 400 }).withMessage('Description is too long.'),
    body('category')
      .optional()
      .isIn(['Trip', 'Home', 'Office', 'Event', 'Friends', 'Other'])
      .withMessage('Invalid group category.'),
  ],
  validateRequest,
  updateGroup
);

router.delete(
  '/:groupId',
  [param('groupId').isMongoId().withMessage('Invalid group ID.')],
  validateRequest,
  deleteGroup
);

router.post(
  '/:groupId/members',
  [
    param('groupId').isMongoId().withMessage('Invalid group ID.'),
    body('name').optional().trim().isLength({ max: 80 }).withMessage('Member name is too long.'),
    body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Please enter a valid email address.'),
    body('upiId').optional({ values: 'falsy' }).trim().isLength({ max: 100 }).withMessage('UPI ID is too long.'),
  ],
  validateRequest,
  addMember
);

router.put(
  '/:groupId/members/:memberId',
  [
    param('groupId').isMongoId().withMessage('Invalid group ID.'),
    param('memberId').isMongoId().withMessage('Invalid member ID.'),
    body('name').optional().trim().isLength({ min: 1, max: 80 }).withMessage('Invalid member name.'),
    body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Invalid email address.'),
    body('upiId').optional().trim().isLength({ max: 100 }).withMessage('UPI ID is too long.'),
  ],
  validateRequest,
  updateMember
);

router.delete(
  '/:groupId/members/:memberId',
  [
    param('groupId').isMongoId().withMessage('Invalid group ID.'),
    param('memberId').isMongoId().withMessage('Invalid member ID.'),
  ],
  validateRequest,
  removeMember
);

module.exports = router;
