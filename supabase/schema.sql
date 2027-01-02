-- SmartExpense — Supabase Schema & Storage Setup
-- Run this once in Supabase Dashboard -> SQL Editor -> Run
-- NOTE: The live Express backend continues to use MongoDB Atlas for existing
-- auth, groups, expenses, settlements, analytics, and video metadata so
-- nothing in the running app breaks. These tables mirror the schema in
-- Supabase Postgres if you migrate or query from Supabase as well.

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- 1. groups
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  description text not null default '',
  category text not null default 'Friends',
  currency text not null default 'INR',
  created_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. group_members
create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id text,
  name text not null check (char_length(name) between 1 and 80),
  email text not null default '',
  upi_id text not null default '',
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now()
);
create index if not exists idx_group_members_group_id on public.group_members(group_id);

-- 3. expenses
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null default 'Other',
  expense_date timestamptz not null default now(),
  notes text not null default '',
  paid_by_member_id uuid references public.group_members(id) on delete set null,
  paid_by_name text not null,
  split_type text not null default 'equal' check (split_type in ('equal', 'exact', 'percentage')),
  splits jsonb not null default '[]'::jsonb,
  created_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_expenses_group_id on public.expenses(group_id);

-- 4. videos
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '',
  storage_path text not null unique,
  bucket text not null default 'group-videos',
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  duration_sec integer not null default 0 check (duration_sec >= 0),
  uploaded_by_user_id text not null,
  uploaded_by_name text not null,
  views integer not null default 0 check (views >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_videos_group_id on public.videos(group_id);

-- 5. video_likes
create table if not exists public.video_likes (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  user_id text not null,
  created_at timestamptz not null default now(),
  unique (video_id, user_id)
);
create index if not exists idx_video_likes_video_id on public.video_likes(video_id);

-- 6. video_comments
create table if not exists public.video_comments (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  user_id text not null,
  user_name text not null,
  text text not null check (char_length(text) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists idx_video_comments_video_id on public.video_comments(video_id);

-- Enable Row Level Security (RLS) on tables
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.expenses enable row level security;
alter table public.videos enable row level security;
alter table public.video_likes enable row level security;
alter table public.video_comments enable row level security;

-- Create private Storage bucket 'group-videos' (max 100 MB, video MIME types only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'group-videos',
  'group-videos',
  false,
  104857600,
  array['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg', 'video/x-matroska']
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- NOTE: When your Express backend sets SUPABASE_SERVICE_ROLE_KEY in Render,
-- it automatically bypasses RLS to issue private signed upload/read URLs
-- ONLY to verified members of the group. Keep this bucket PRIVATE!
