-- Interview feature schema
create table if not exists public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  subject text not null,
  grade_level text not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  total_score integer,
  trajectory text,
  meta jsonb default '{}'::jsonb
);

create table if not exists public.interview_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.interview_sessions(id) on delete cascade,
  user_id uuid not null,
  question_id text not null,
  prompt text not null,
  topic text not null,
  bloom text not null,
  difficulty integer not null,
  answer text not null,
  correct boolean not null,
  created_at timestamptz not null default now()
);

create table if not exists public.questions (
  id text primary key,
  subject text not null,
  grade_level text not null,
  prompt text not null,
  choices jsonb not null,
  answer text not null,
  topic text not null,
  difficulty integer not null,
  bloom text not null,
  published boolean not null default false,
  created_by uuid,
  reviewed_by uuid,
  review_status text default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.interview_sessions enable row level security;
alter table public.interview_answers enable row level security;
alter table public.questions enable row level security;

-- Policies: user can manage their own sessions and answers
create policy if not exists interview_sessions_user_rw
  on public.interview_sessions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy if not exists interview_answers_user_rw
  on public.interview_answers
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Questions policy: published questions readable by anyone; only admins can write
create policy if not exists questions_read_published
  on public.questions
  for select
  using (published = true);

-- Admin write policy assumed to be managed via service role key in server-side code.
-- If you maintain a profiles table with role='admin', you can add:
-- create policy questions_admin_write on public.questions for all
-- using (exists(select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
-- with check (exists(select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

