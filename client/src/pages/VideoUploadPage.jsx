import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Upload,
  Film,
  Lock,
  AlertTriangle,
  CheckCircle2,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { formatFileSize, formatDuration } from '../utils/format';
import { useToast } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';

const MAX_BYTES = 100 * 1024 * 1024; // 100 MB
const ACCEPTED_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
  'video/x-matroska',
];

function uploadFileToSignedUrl(signedUrl, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', signedUrl, true);
    xhr.setRequestHeader('Content-Type', file.type || 'video/mp4');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.round((event.loaded / event.total) * 100);
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Storage upload failed (HTTP ${xhr.status}). Please verify your Supabase bucket settings.`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading to Supabase Storage. Check your connection and bucket CORS.'));
    };

    xhr.send(file);
  });
}

export default function VideoUploadPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [groups, setGroups] = useState([]);
  const [storageStatus, setStorageStatus] = useState({ configured: true, bucket: 'group-videos' });
  const [loading, setLoading] = useState(true);

  const [groupId, setGroupId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [durationSec, setDurationSec] = useState(0);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [grpRes, statusRes] = await Promise.all([
          api.get('/groups'),
          api.get('/videos/status'),
        ]);
        if (!active) return;
        const list = grpRes.data.groups || [];
        setGroups(list);
        if (list.length > 0) setGroupId(list[0]._id);
        setStorageStatus(statusRes.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (selected) => {
    setError('');
    if (!selected) return;

    if (!ACCEPTED_TYPES.includes(selected.type)) {
      setError('Unsupported format. Please choose an MP4, WebM, MOV, OGG, or MKV video file.');
      return;
    }

    if (selected.size > MAX_BYTES) {
      setError(`Video is too large (${formatFileSize(selected.size)}). Maximum allowed size is 100 MB.`);
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setDurationSec(0);
    setPreviewUrl(URL.createObjectURL(selected));

    if (!title.trim()) {
      const cleaned = selected.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setTitle(cleaned.slice(0, 120));
    }
  };

  const clearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl('');
    setDurationSec(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!storageStatus.configured) {
      setError(
        'Supabase Storage is not configured on the backend yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env (and Render).'
      );
      return;
    }
    if (!groupId) {
      setError('Please select a group for this video.');
      return;
    }
    if (!file) {
      setError('Please select a video file to upload.');
      return;
    }
    if (title.trim().length < 2) {
      setError('Title must be at least 2 characters.');
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      setStage('Preparing secure Supabase upload link...');
      const urlRes = await api.post('/videos/upload-url', {
        groupId,
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      });
      const { signedUrl, path, bucket } = urlRes.data.upload;

      setStage('Uploading video directly to Supabase Storage...');
      await uploadFileToSignedUrl(signedUrl, file, setProgress);

      setStage('Saving video details to database...');
      const savedRes = await api.post('/videos', {
        groupId,
        title: title.trim(),
        description: description.trim(),
        storagePath: path,
        bucket,
        mimeType: file.type,
        sizeBytes: file.size,
        durationSec,
      });

      showToast('Video uploaded successfully!');
      navigate(`/videos/${savedRes.data.video._id}`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to upload video. Please try again.'));
    } finally {
      setUploading(false);
      setStage('');
    }
  };

  if (loading) return <LoadingSpinner label="Preparing video uploader..." />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link to="/videos" className="btn-secondary py-2 text-xs">
          <ArrowLeft className="h-4 w-4" />
          Back to Videos
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <Lock className="h-3.5 w-3.5" />
          Visible to selected group only
        </span>
      </div>

      <div className="card overflow-hidden">
        <div className="bg-emerald-hero px-6 py-6 text-white">
          <h1 className="font-heading text-2xl font-extrabold">Upload Group Video</h1>
          <p className="mt-1 text-sm text-emerald-100/85">
            Videos are stored in Supabase Storage and linked directly to your selected group in
            MongoDB.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {!storageStatus.configured && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Supabase Storage setup required</p>
                <p className="mt-0.5 leading-relaxed">
                  Uploads will fail until <code>SUPABASE_URL</code>,{' '}
                  <code>SUPABASE_SERVICE_ROLE_KEY</code>, and{' '}
                  <code>SUPABASE_STORAGE_BUCKET</code> (bucket: <code>{storageStatus.bucket}</code>)
                  are configured on the backend server (<code>server/.env</code> or Render).
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {groups.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 p-6 text-center">
              <p className="text-sm font-semibold text-ink">You need a group before uploading.</p>
              <Link to="/groups" className="btn-emerald mt-4 inline-flex">
                Create or Join a Group
              </Link>
            </div>
          ) : (
            <>
              {/* Video File Picker / Preview */}
              <div>
                <label className="label-text">Video File (MP4, WebM, MOV, OGG, MKV — max 100 MB) *</label>
                {!file ? (
                  <label
                    className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 px-6 py-10 text-center transition hover:border-emerald-400 hover:bg-emerald-50/70"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleFileChange(e.dataTransfer.files?.[0]);
                    }}
                  >
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-900 text-emerald-300 shadow-sm">
                      <Film className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-bold text-ink">
                      Click to choose a video or drag &amp; drop here
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Direct upload to Supabase Storage with live progress tracking
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/ogg,video/x-matroska"
                      className="hidden"
                      onChange={(e) => handleFileChange(e.target.files?.[0])}
                    />
                  </label>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-ink">
                    <video
                      src={previewUrl}
                      controls
                      playsInline
                      className="max-h-72 w-full bg-black object-contain"
                      onLoadedMetadata={(e) => {
                        if (Number.isFinite(e.target.duration)) {
                          setDurationSec(Math.round(e.target.duration));
                        }
                      }}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-forest-950 px-4 py-2.5 text-xs text-emerald-100">
                      <span className="truncate font-semibold">
                        {file.name} • {formatFileSize(file.size)}
                        {durationSec > 0 ? ` • ${formatDuration(durationSec)}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={clearFile}
                        disabled={uploading}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 font-semibold text-white hover:bg-rose-500/40 disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        Change
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="label-text" htmlFor="vid-group">
                  Select Group *
                </label>
                <select
                  id="vid-group"
                  className="input-field"
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                  disabled={uploading}
                  required
                >
                  {groups.map((g) => (
                    <option key={g._id} value={g._id}>
                      {g.name} ({g.memberCount} member{g.memberCount === 1 ? '' : 's'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label-text" htmlFor="vid-title">
                  Video Title *
                </label>
                <input
                  id="vid-title"
                  type="text"
                  className="input-field"
                  placeholder="e.g., Goa Beach Sunset Reel, Hotel Tour"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={uploading}
                  required
                />
              </div>

              <div>
                <label className="label-text" htmlFor="vid-desc">
                  Description (optional)
                </label>
                <textarea
                  id="vid-desc"
                  rows={3}
                  className="input-field resize-none"
                  placeholder="Add context, trip day, or highlights for your group members..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={uploading}
                />
              </div>

              {uploading && (
                <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-forest-900">
                    <span>{stage || 'Uploading...'}</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-forest-800 to-emerald-500 transition-all duration-200"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <Link to="/videos" className="btn-secondary">
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={uploading || !file || !storageStatus.configured}
                  className="btn-emerald"
                >
                  {uploading ? (
                    <>Uploading {progress}%...</>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Upload Video
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </form>
      </div>

      <div className="flex items-start gap-2 rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <p>
          Access control: Every video is linked to its group. Only authenticated members of that
          group can watch, like, or comment on it.
        </p>
      </div>
    </div>
  );
}
