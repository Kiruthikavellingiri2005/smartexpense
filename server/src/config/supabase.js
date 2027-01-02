const { createClient } = require('@supabase/supabase-js');

const DEFAULT_BUCKET = 'group-videos';
const SIGNED_URL_EXPIRY_SECONDS = 60 * 60; // 1 hour

const getBucketName = () => (process.env.SUPABASE_STORAGE_BUCKET || DEFAULT_BUCKET).trim();
const isPublicBucket = () => String(process.env.SUPABASE_STORAGE_PUBLIC || '').toLowerCase() === 'true';

const isSupabaseConfigured = () =>
  Boolean(
    process.env.SUPABASE_URL &&
      process.env.SUPABASE_URL.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY.trim()
  );

let cachedClient = null;
let cachedKey = '';

const getSupabaseClient = () => {
  if (!isSupabaseConfigured()) {
    const err = new Error(
      'Supabase Storage is not configured. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_STORAGE_BUCKET in server/.env (and in Render Environment Variables).'
    );
    err.statusCode = 503;
    throw err;
  }

  const url = process.env.SUPABASE_URL.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY.trim();
  const combined = `${url}|${key}`;

  if (!cachedClient || cachedKey !== combined) {
    cachedClient = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    cachedKey = combined;
  }

  return cachedClient;
};

const createSignedUpload = async (storagePath, bucket = getBucketName()) => {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUploadUrl(storagePath);

  if (error) {
    const err = new Error(`Failed to create Supabase upload URL: ${error.message}`);
    err.statusCode = 502;
    throw err;
  }

  return {
    signedUrl: data.signedUrl,
    token: data.token,
    path: data.path || storagePath,
    bucket,
  };
};

const getPlaybackUrl = async (storagePath, bucket = getBucketName()) => {
  if (!storagePath || !isSupabaseConfigured()) {
    return null;
  }

  const supabase = getSupabaseClient();

  if (isPublicBucket()) {
    const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
    return data?.publicUrl || null;
  }

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(storagePath, SIGNED_URL_EXPIRY_SECONDS);

  if (error) {
    return null;
  }

  return data?.signedUrl || null;
};

const deleteStoredFile = async (storagePath, bucket = getBucketName()) => {
  if (!storagePath || !isSupabaseConfigured()) return;

  const supabase = getSupabaseClient();
  const { error } = await supabase.storage.from(bucket).remove([storagePath]);
  if (error) {
    console.warn(`Could not delete file from Supabase Storage (${storagePath}):`, error.message);
  }
};

module.exports = {
  getBucketName,
  isPublicBucket,
  isSupabaseConfigured,
  getSupabaseClient,
  createSignedUpload,
  getPlaybackUrl,
  deleteStoredFile,
};
