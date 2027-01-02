const express = require('express');
const { body, param } = require('express-validator');
const {
  getStorageStatus,
  createUploadUrl,
  createVideo,
  listVideos,
  getVideoById,
  toggleLike,
  addComment,
  deleteComment,
  deleteVideo,
} = require('../controllers/videoController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/status', getStorageStatus);

router.post(
  '/upload-url',
  [
    body('groupId').isMongoId().withMessage('Please select a valid group.'),
    body('fileName').trim().notEmpty().withMessage('Video file name is required.'),
    body('mimeType').trim().notEmpty().withMessage('Video MIME type is required.'),
    body('sizeBytes').isInt({ gt: 0 }).withMessage('Valid file size is required.'),
  ],
  validateRequest,
  createUploadUrl
);

router.get('/', listVideos);

router.post(
  '/',
  [
    body('groupId').isMongoId().withMessage('Please select a valid group.'),
    body('title')
      .trim()
      .isLength({ min: 2, max: 120 })
      .withMessage('Title must be between 2 and 120 characters.'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description must be under 1000 characters.'),
    body('storagePath').trim().notEmpty().withMessage('Storage path is required.'),
    body('bucket').optional().trim().notEmpty().withMessage('Bucket name cannot be empty.'),
    body('mimeType').trim().notEmpty().withMessage('Video MIME type is required.'),
    body('sizeBytes').isInt({ gt: 0 }).withMessage('Valid file size is required.'),
    body('durationSec').optional().isFloat({ min: 0 }).withMessage('Invalid video duration.'),
  ],
  validateRequest,
  createVideo
);

router.get(
  '/:videoId',
  [param('videoId').isMongoId().withMessage('Invalid video ID.')],
  validateRequest,
  getVideoById
);

router.post(
  '/:videoId/like',
  [param('videoId').isMongoId().withMessage('Invalid video ID.')],
  validateRequest,
  toggleLike
);

router.post(
  '/:videoId/comments',
  [
    param('videoId').isMongoId().withMessage('Invalid video ID.'),
    body('text')
      .trim()
      .isLength({ min: 1, max: 500 })
      .withMessage('Comment must be between 1 and 500 characters.'),
  ],
  validateRequest,
  addComment
);

router.delete(
  '/:videoId/comments/:commentId',
  [
    param('videoId').isMongoId().withMessage('Invalid video ID.'),
    param('commentId').isMongoId().withMessage('Invalid comment ID.'),
  ],
  validateRequest,
  deleteComment
);

router.delete(
  '/:videoId',
  [param('videoId').isMongoId().withMessage('Invalid video ID.')],
  validateRequest,
  deleteVideo
);

module.exports = router;
