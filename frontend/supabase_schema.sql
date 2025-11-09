-- COURSEWISE schema for Supabase
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique not null,
  role text not null check (role in ('student','admin')),
  created_at timestamp default now()
);

create table if not exists exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  score int not null,
  path text not null check (path in ('Science','Art','Design','Civic Tech','Media','General')),
  created_at timestamp default now()
);

create table if not exists saved_courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  course text not null,
  created_at timestamp default now()
);

create table if not exists recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  course text not null,
  created_at timestamp default now()
);

create table if not exists ai_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  feedback text not null,
  created_at timestamp default now()
);

-- Structured AI interview profile (JSON)
create table if not exists ai_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  profile jsonb not null,
  created_at timestamp default now(),
  updated_at timestamp default now()
);

-- Track in-progress exam attempts for autosave and resume
create table if not exists exam_progress (
  id uuid primary key default gen_random_uuid(),
  attempt_id text unique not null,
  user_id uuid references users(id) on delete cascade,
  answers jsonb default '{}'::jsonb,
  flags jsonb default '{}'::jsonb,
  time_left int default 0,
  current_index int default 0,
  updated_at timestamp default now()
);
