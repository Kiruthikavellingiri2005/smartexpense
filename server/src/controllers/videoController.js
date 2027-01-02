const crypto = require('crypto');
const path = require('path');
const Video = require('../models/Video');
const { getUserGroups, findAccessibleGroup } = require('../utils/groupAccess');
const {
  isSupabaseConfigured,
  getBucketName,
  createSignedUpload,
  getPlaybackUrl,
  deleteStoredFile,
} = require('../config/supabase');

const ALLOWED_VIDEO_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
  'video/x-matroska',
]);

const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

const EXT_BY_MIME = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/ogg': '.ogv',
  'video/x-matroska': '.mkv',
};

const serializeVideo = async (videoDoc, userIdStr, groupMap, includeComments = false) => {
  const v = typeof videoDoc.toObject === 'function' ? videoDoc.toObject() : videoDoc;
  const videoUrl = await getPlaybackUrl(v.storagePath, v.bucket);
  const likes = Array.isArray(v.likes) ? v.likes : [];
  const comments = Array.isArray(v.comments) ? v.comments : [];
  const likedByMe = likes.some((id) => id.toString() === userIdStr);
  const groupInfo = groupMap?.get(v.groupId.toString());

  return {
    _id: v._id,
    groupId: v.groupId,
    groupName: groupInfo?.name || 'Group',
    title: v.title,
    description: v.description || '',
    storagePath: v.storagePath,
    bucket: v.bucket,
    mimeType: v.mimeType,
    sizeBytes: v.sizeBytes,
    durationSec: v.durationSec || 0,
    videoUrl,
    uploadedBy: v.uploadedBy,
    likeCount: likes.length,
    likedByMe,
    commentCount: comments.length,
    views: v.views || 0,
    createdAt: v.createdAt,
    updatedAt: v.updatedAt,
    ...(includeComments ? { comments } : {}),
  };
};

const getStorageStatus = async (req, res) => {
  res.status(200).json({
    success: true,
    configured: isSupabaseConfigured(),
    bucket: getBucketName(),
    maxFileSizeBytes: MAX_VIDEO_SIZE_BYTES,
    allowedMimeTypes: Array.from(ALLOWED_VIDEO_TYPES),
  });
};

const createUploadUrl = async (req, res, next) => {
  try {
    const { groupId, fileName, mimeType, sizeBytes } = req.body;

    if (!ALLOWED_VIDEO_TYPES.has(mimeType)) {
      return res.status(400).json({
        success: false,
        message: 'Unsupported video format. Please upload MP4, WebM, MOV, OGG, or MKV.',
      });
    }

    const numericSize = Number(sizeBytes);
    if (!Number.isFinite(numericSize) || numericSize <= 0 || numericSize > MAX_VIDEO_SIZE_BYTES) {
      return res.status(400).json({
        success: false,
        message: 'Video file size must be between 1 byte and 100 MB.',
      });
    }

    // Confirm user is a member of the target group
    await findAccessibleGroup(groupId, req.user);

    const rawExt = path.extname(String(fileName || '')).toLowerCase();
    const safeExt = ['.mp4', '.webm', '.mov', '.ogv', '.mkv'].includes(rawExt)
      ? rawExt
      : EXT_BY_MIME[mimeType] || '.mp4';

    const storagePath = `groups/${groupId}/${Date.now()}-${crypto.randomUUID()}${safeExt}`;
    const upload = await createSignedUpload(storagePath, getBucketName());

    return res.status(200).json({
      success: true,
      upload,
    });
  } catch (err) {
    return next(err);
  }
};

const createVideo = async (req, res, next) => {
  try {
    const { groupId, title, description, storagePath, bucket, mimeType, sizeBytes, durationSec } =
      req.body;

    if (!ALLOWED_VIDEO_TYPES.has(mimeType)) {
      return res.status(400).json({
        success: false,
        message: 'Unsupported video format.',
      });
    }

    const group = await findAccessibleGroup(groupId, req.user);

    const expectedPrefix = `groups/${group._id.toString()}/`;
    const cleanPath = String(storagePath || '').trim();
    if (!cleanPath.startsWith(expectedPrefix) || cleanPath.includes('..')) {
      return res.status(400).json({
        success: false,
        message: 'Invalid storage path for this group.',
      });
    }

    const video = await Video.create({
      groupId: group._id,
      title: String(title).trim(),
      description: String(description || '').trim(),
      storagePath: cleanPath,
      bucket: String(bucket || getBucketName()).trim(),
      mimeType,
      sizeBytes: Number(sizeBytes),
      durationSec: Math.max(0, Number(durationSec) || 0),
      uploadedBy: {
        userId: req.user._id,
        name: req.user.name,
        email: req.user.email,
      },
    });

    const groupMap = new Map([[group._id.toString(), group]]);
    const serialized = await serializeVideo(video, req.user._id.toString(), groupMap, true);

    return res.status(201).json({
      success: true,
      message: 'Video uploaded and saved successfully.',
      video: serialized,
    });
  } catch (err) {
    return next(err);
  }
};

const listVideos = async (req, res, next) => {
  try {
    const { groupId, search } = req.query;
    const accessibleGroups = await getUserGroups(req.user);
    const groupMap = new Map(accessibleGroups.map((g) => [g._id.toString(), g]));

    let targetGroupIds = accessibleGroups.map((g) => g._id);
    if (groupId && groupId !== 'all') {
      if (!groupMap.has(String(groupId))) {
        return res.status(403).json({
          success: false,
          message: 'Only group members can view videos from this group.',
        });
      }
      targetGroupIds = [groupId];
    }

    const query = { groupId: { $in: targetGroupIds } };
    if (search && String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { title: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
      ];
    }

    const videos = await Video.find(query).sort({ createdAt: -1 }).lean();
    const userIdStr = req.user._id.toString();

    const serialized = await Promise.all(
      videos.map((v) => serializeVideo(v, userIdStr, groupMap, false))
    );

    return res.status(200).json({
      success: true,
      storageConfigured: isSupabaseConfigured(),
      videos: serialized,
    });
  } catch (err) {
    return next(err);
  }
};

const getVideoById = async (req, res, next) => {
  try {
    const video = await Video.findById(req.params.videoId);
    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found.',
      });
    }

    // Strict group-member authorization check
    const group = await findAccessibleGroup(video.groupId, req.user);

    video.views = (video.views || 0) + 1;
    await video.save();

    const groupMap = new Map([[group._id.toString(), group]]);
    const userIdStr = req.user._id.toString();

    const relatedRaw = await Video.find({
      groupId: group._id,
      _id: { $ne: video._id },
    })
      .sort({ createdAt: -1 })
      .limit(8)
      .lean();

    const [serialized, relatedVideos] = await Promise.all([
      serializeVideo(video, userIdStr, groupMap, true),
      Promise.all(relatedRaw.map((rv) => serializeVideo(rv, userIdStr, groupMap, false))),
    ]);

    const canDelete =
      video.uploadedBy.userId.toString() === userIdStr ||
      group.createdBy.toString() === userIdStr;

    return res.status(200).json({
      success: true,
      video: {
        ...serialized,
        canDelete,
        isGroupCreator: group.createdBy.toString() === userIdStr,
      },
      relatedVideos,
    });
  } catch (err) {
    return next(err);
  }
};

const toggleLike = async (req, res, next) => {
  try {
    const video = await Video.findById(req.params.videoId);
    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found.',
      });
    }

    await findAccessibleGroup(video.groupId, req.user);

    const userIdStr = req.user._id.toString();
    const existingIndex = video.likes.findIndex((id) => id.toString() === userIdStr);

    let likedByMe;
    if (existingIndex >= 0) {
      video.likes.splice(existingIndex, 1);
      likedByMe = false;
    } else {
      video.likes.push(req.user._id);
      likedByMe = true;
    }

    await video.save();

    return res.status(200).json({
      success: true,
      likeCount: video.likes.length,
      likedByMe,
    });
  } catch (err) {
    return next(err);
  }
};

const addComment = async (req, res, next) => {
  try {
    const video = await Video.findById(req.params.videoId);
    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found.',
      });
    }

    await findAccessibleGroup(video.groupId, req.user);

    video.comments.push({
      userId: req.user._id,
      userName: req.user.name,
      text: String(req.body.text).trim(),
    });

    await video.save();

    const added = video.comments[video.comments.length - 1];
    return res.status(201).json({
      success: true,
      message: 'Comment posted.',
      comment: added,
      comments: video.comments,
      commentCount: video.comments.length,
    });
  } catch (err) {
    return next(err);
  }
};

const deleteComment = async (req, res, next) => {
  try {
    const video = await Video.findById(req.params.videoId);
    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found.',
      });
    }

    const group = await findAccessibleGroup(video.groupId, req.user);
    const comment = video.comments.id(req.params.commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found.',
      });
    }

    const userIdStr = req.user._id.toString();
    const canRemove =
      comment.userId.toString() === userIdStr ||
      video.uploadedBy.userId.toString() === userIdStr ||
      group.createdBy.toString() === userIdStr;

    if (!canRemove) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this comment.',
      });
    }

    comment.deleteOne();
    await video.save();

    return res.status(200).json({
      success: true,
      message: 'Comment removed.',
      comments: video.comments,
      commentCount: video.comments.length,
    });
  } catch (err) {
    return next(err);
  }
};

const deleteVideo = async (req, res, next) => {
  try {
    const video = await Video.findById(req.params.videoId);
    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found.',
      });
    }

    const group = await findAccessibleGroup(video.groupId, req.user);
    const userIdStr = req.user._id.toString();

    if (
      video.uploadedBy.userId.toString() !== userIdStr &&
      group.createdBy.toString() !== userIdStr
    ) {
      return res.status(403).json({
        success: false,
        message: 'Only the uploader or group creator can delete this video.',
      });
    }

    await deleteStoredFile(video.storagePath, video.bucket);
    await Video.findByIdAndDelete(video._id);

    return res.status(200).json({
      success: true,
      message: 'Video deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getStorageStatus,
  createUploadUrl,
  createVideo,
  listVideos,
  getVideoById,
  toggleLike,
  addComment,
  deleteComment,
  deleteVideo,
};
