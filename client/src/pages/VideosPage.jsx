import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Video,
  Upload,
  Search,
  Play,
  ThumbsUp,
  MessageSquare,
  Eye,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { formatDate, formatDuration, getInitials } from '../utils/format';
import { ScrollReveal } from '../components/MotionPrimitives';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function VideosPage() {
  const [videos, setVideos] = useState([]);
  const [groups, setGroups] = useState([]);
  const [groupFilter, setGroupFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [storageConfigured, setStorageConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadVideos = useCallback(async () => {
    setError('');
    try {
      const [grpRes, vidRes] = await Promise.all([
        api.get('/groups'),
        api.get('/videos', {
          params: {
            groupId: groupFilter,
            search: search.trim() || undefined,
          },
        }),
      ]);
      setGroups(grpRes.data.groups || []);
      setVideos(vidRes.data.videos || []);
      setStorageConfigured(vidRes.data.storageConfigured !== false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [groupFilter, search]);

  useEffect(() => {
    const timer = setTimeout(loadVideos, 200);
    return () => clearTimeout(timer);
  }, [loadVideos]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-emerald-hero rounded-3xl p-6 text-white shadow-card sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Lock className="h-3.5 w-3.5" />
              Private to Group Members Only
            </span>
            <h1 className="mt-3 font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
              Group Videos
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-emerald-100/85">
              Watch trip memories, receipts walkthroughs, and shared moments uploaded inside your
              groups. Stored securely in Supabase Storage.
            </p>
          </div>
          <Link to="/videos/upload" className="btn-primary shrink-0 px-6 py-3">
            <Upload className="h-4 w-4" />
            Upload Video
          </Link>
        </div>
      </div>

      {/* Supabase Setup Notice (if not configured yet) */}
      {!storageConfigured && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Supabase Storage is not configured yet</p>
            <p className="mt-0.5 text-xs leading-relaxed">
              Add <code>SUPABASE_URL</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code>, and{' '}
              <code>SUPABASE_STORAGE_BUCKET</code> to your backend environment (Render &amp;{' '}
              <code>server/.env</code>) to enable real video uploads and playback.
            </p>
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="card grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            className="input-field pl-10"
            placeholder="Search videos by title or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="input-field"
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
        >
          <option value="all">All My Groups</option>
          {groups.map((g) => (
            <option key={g._id} value={g._id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* YouTube-Style Video Grid */}
      {loading ? (
        <LoadingSpinner label="Loading group videos..." />
      ) : videos.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((video, idx) => (
            <ScrollReveal key={video._id} delay={idx * 0.04}>
              <Link
                to={`/videos/${video._id}`}
                className="card-lift group flex h-full flex-col overflow-hidden"
              >
                {/* 16:9 Thumbnail / Preview */}
                <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-ink via-forest-900 to-forest-800">
                  {video.videoUrl ? (
                    <video
                      src={`${video.videoUrl}#t=0.5`}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-emerald-300/60">
                      <Video className="h-12 w-12" />
                    </div>
                  )}

                  {/* Subtle Overlay + Play Icon */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition duration-300 group-hover:bg-black/40">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-ink shadow-lg transition-transform duration-200 group-hover:scale-110">
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </span>
                  </div>

                  {/* Group Pill */}
                  <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 backdrop-blur-sm">
                    {video.groupName}
                  </span>

                  {/* Duration Badge */}
                  {video.durationSec > 0 && (
                    <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/80 px-2 py-0.5 text-[11px] font-bold text-white">
                      {formatDuration(video.durationSec)}
                    </span>
                  )}
                </div>

                {/* Card Details */}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-900 text-xs font-bold text-emerald-300">
                      {getInitials(video.uploadedBy?.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="line-clamp-2 font-heading text-sm font-bold text-ink group-hover:text-emerald-700">
                        {video.title}
                      </h2>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {video.uploadedBy?.name} • {formatDate(video.createdAt)}
                      </p>
                    </div>
                  </div>

                  {video.description && (
                    <p className="mt-2.5 line-clamp-2 text-xs text-slate-600">
                      {video.description}
                    </p>
                  )}

                  <div className="mt-auto flex items-center gap-4 border-t border-slate-100 pt-3 text-xs font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {video.views || 0}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ThumbsUp className="h-3.5 w-3.5" />
                      {video.likeCount || 0}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5" />
                      {video.commentCount || 0}
                    </span>
                  </div>
                </div>
              </Link>
            </ScrollReveal>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Video}
          title="No videos shared yet"
          description={
            groups.length === 0
              ? 'Create a group first, then upload trip videos or shared clips for your members.'
              : 'Upload your first group video to start building your private YouTube-style feed.'
          }
          action={
            <Link to={groups.length === 0 ? '/groups' : '/videos/upload'} className="btn-emerald">
              <Upload className="h-4 w-4" />
              {groups.length === 0 ? 'Go to Groups' : 'Upload First Video'}
            </Link>
          }
        />
      )}
    </div>
  );
}
