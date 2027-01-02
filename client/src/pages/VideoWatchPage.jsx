import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ThumbsUp,
  Share2,
  MessageSquare,
  Trash2,
  Send,
  Lock,
  Eye,
  Play,
  Video,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatDuration, formatFileSize, getInitials } from '../utils/format';
import { useToast } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';

export default function VideoWatchPage() {
  const { videoId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [video, setVideo] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusCode, setStatusCode] = useState(null);

  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [liking, setLiking] = useState(false);

  const loadVideo = useCallback(async () => {
    setError('');
    setStatusCode(null);
    setLoading(true);
    try {
      const { data } = await api.get(`/videos/${videoId}`);
      setVideo(data.video);
      setRelated(data.relatedVideos || []);
    } catch (err) {
      setStatusCode(err?.response?.status || null);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [videoId]);

  useEffect(() => {
    loadVideo();
  }, [loadVideo]);

  const handleToggleLike = async () => {
    if (!video || liking) return;
    setLiking(true);
    try {
      const { data } = await api.post(`/videos/${video._id}/like`);
      setVideo((prev) => ({
        ...prev,
        likeCount: data.likeCount,
        likedByMe: data.likedByMe,
      }));
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLiking(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: video?.title || 'SmartExpense Group Video',
          text: `Watch "${video?.title}" (group members only)`,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        showToast('Link copied! Note: Only members of this group can view it.');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        showToast('Link copied! Only group members can open this video.');
      } catch {
        showToast('Could not copy automatically. Copy the URL from your browser.', 'error');
      }
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || postingComment) return;
    setPostingComment(true);
    try {
      const { data } = await api.post(`/videos/${video._id}/comments`, {
        text: commentText.trim(),
      });
      setVideo((prev) => ({
        ...prev,
        comments: data.comments,
        commentCount: data.commentCount,
      }));
      setCommentText('');
      showToast('Comment posted.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      const { data } = await api.delete(`/videos/${video._id}/comments/${commentId}`);
      setVideo((prev) => ({
        ...prev,
        comments: data.comments,
        commentCount: data.commentCount,
      }));
      showToast('Comment removed.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteVideo = async () => {
    if (!window.confirm(`Delete "${video.title}" permanently? This removes it from Supabase Storage and the database.`)) {
      return;
    }
    try {
      await api.delete(`/videos/${video._id}`);
      showToast('Video deleted.');
      navigate('/videos', { replace: true });
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading video..." />;

  if (error || !video) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Link to="/videos" className="btn-secondary inline-flex py-2 text-xs">
          <ArrowLeft className="h-4 w-4" />
          Back to Videos
        </Link>
        <div className="card p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="font-heading text-xl font-bold text-ink">
            {statusCode === 403 ? 'Members-Only Video' : 'Video Unavailable'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {statusCode === 403
              ? 'Only members of this group are authorized to view this video.'
              : error || 'The requested video could not be found.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/videos" className="btn-secondary py-2 text-xs">
          <ArrowLeft className="h-4 w-4" />
          Back to Video Feed
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <Lock className="h-3.5 w-3.5" />
          Private to {video.groupName} members
        </span>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Player & Details */}
        <div className="space-y-5 lg:col-span-2">
          <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-black shadow-card">
            {video.videoUrl ? (
              <video
                src={video.videoUrl}
                controls
                autoPlay
                playsInline
                className="aspect-video w-full bg-black object-contain"
              />
            ) : (
              <div className="flex aspect-video flex-col items-center justify-center gap-2 bg-ink px-6 text-center text-slate-300">
                <Video className="h-12 w-12 text-emerald-400/70" />
                <p className="text-sm font-semibold text-white">Video stream unavailable</p>
                <p className="max-w-sm text-xs text-slate-400">
                  Supabase Storage credentials may not be configured on the backend, or this file
                  is missing from the bucket.
                </p>
              </div>
            )}
          </div>

          {/* Title + Action Bar */}
          <div className="card p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/groups/${video.groupId}`}
                className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                {video.groupName}
              </Link>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Eye className="h-3.5 w-3.5" />
                {video.views || 0} view{video.views === 1 ? '' : 's'}
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs text-slate-500">{formatDate(video.createdAt)}</span>
              {video.sizeBytes > 0 && (
                <>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs text-slate-500">{formatFileSize(video.sizeBytes)}</span>
                </>
              )}
            </div>

            <h1 className="mt-3 font-heading text-2xl font-extrabold text-ink">{video.title}</h1>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-y border-slate-100 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-900 text-xs font-bold text-emerald-300">
                  {getInitials(video.uploadedBy?.name)}
                </div>
                <div>
                  <p className="text-sm font-bold text-ink">{video.uploadedBy?.name}</p>
                  <p className="text-xs text-slate-500">Uploaded to {video.groupName}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleLike}
                  disabled={liking}
                  className={
                    video.likedByMe
                      ? 'btn-emerald py-2 text-xs'
                      : 'btn-secondary py-2 text-xs'
                  }
                >
                  <ThumbsUp className={`h-4 w-4 ${video.likedByMe ? 'fill-current' : ''}`} />
                  <span>{video.likedByMe ? 'Liked' : 'Like'}</span>
                  <span className="rounded-full bg-black/10 px-2 py-0.5 text-[11px] font-bold">
                    {video.likeCount || 0}
                  </span>
                </button>

                <button type="button" onClick={handleShare} className="btn-secondary py-2 text-xs">
                  <Share2 className="h-4 w-4" />
                  Share
                </button>

                {video.canDelete && (
                  <button
                    type="button"
                    onClick={handleDeleteVideo}
                    className="btn-danger py-2 text-xs"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                )}
              </div>
            </div>

            {video.description ? (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {video.description}
              </p>
            ) : (
              <p className="mt-4 text-sm italic text-slate-400">No description provided.</p>
            )}
          </div>

          {/* Comments Section */}
          <div className="card p-6">
            <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-ink">
              <MessageSquare className="h-5 w-5 text-emerald-600" />
              Comments ({video.commentCount || 0})
            </h2>

            <form onSubmit={handlePostComment} className="mt-4 flex gap-2.5">
              <input
                type="text"
                className="input-field flex-1"
                placeholder="Write a comment for your group..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={500}
              />
              <button
                type="submit"
                disabled={postingComment || !commentText.trim()}
                className="btn-emerald shrink-0 px-4"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Post</span>
              </button>
            </form>

            <div className="mt-5 divide-y divide-slate-100">
              {video.comments && video.comments.length > 0 ? (
                video.comments.map((c) => {
                  const canDeleteComment =
                    c.userId === user?.id || video.canDelete;
                  return (
                    <div key={c._id} className="flex items-start justify-between gap-3 py-3.5">
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-ink">
                          {getInitials(c.userName)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-ink">{c.userName}</p>
                            <span className="text-[11px] text-slate-400">
                              {formatDate(c.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-slate-700">{c.text}</p>
                        </div>
                      </div>
                      {canDeleteComment && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c._id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete comment"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              ) : (
                <p className="py-6 text-center text-sm text-slate-400">
                  No comments yet. Be the first to comment!
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar: Up Next from Group */}
        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="font-heading text-base font-bold text-ink">
              More from {video.groupName}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">Other clips shared in this group</p>

            <div className="mt-4 space-y-3">
              {related.length > 0 ? (
                related.map((rv) => (
                  <Link
                    key={rv._id}
                    to={`/videos/${rv._id}`}
                    className="group flex gap-3 rounded-xl border border-slate-100 p-2 transition hover:border-emerald-200 hover:bg-emerald-50/40"
                  >
                    <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-ink">
                      {rv.videoUrl ? (
                        <video
                          src={`${rv.videoUrl}#t=0.5`}
                          muted
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-emerald-300/60">
                          <Play className="h-4 w-4" />
                        </div>
                      )}
                      {rv.durationSec > 0 && (
                        <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[10px] font-bold text-white">
                          {formatDuration(rv.durationSec)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-xs font-bold text-ink group-hover:text-emerald-700">
                        {rv.title}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-slate-500">
                        {rv.uploadedBy?.name}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {rv.views || 0} views • {rv.likeCount || 0} likes
                      </p>
                    </div>
                  </Link>
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
                  No other videos in this group yet.
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
