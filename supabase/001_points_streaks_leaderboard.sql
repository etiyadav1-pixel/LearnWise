-- LearnWise: points, daily streak and leaderboard.
-- Run once in Supabase > SQL Editor. Safe to run again: it only adds what is missing.
-- It does not change or delete any existing table, login or password.

-- 1. One row each time a learner finishes a level.
create table if not exists public.level_attempts (
  id           uuid primary key default gen_random_uuid(),
  attempt_key  uuid not null unique,          -- made by the browser, so a retried save is never counted twice
  student_id   uuid not null references auth.users(id) on delete cascade,
  level        text not null check (level in ('1', '2', '3a', '3b')),
  attempt_no   int  not null check (attempt_no >= 1),
  correct      int  not null check (correct >= 0),
  total        int  not null check (total > 0),
  percentage   int  not null check (percentage between 0 and 100),
  points       int  not null check (points >= 0),   -- after the retake reduction
  best_combo   int  not null default 0,
  mastered     text[] not null default '{}',
  to_work_on   text[] not null default '{}',
  completed_at timestamptz not null default now(),
  unique (student_id, level, attempt_no)
);

-- 2. One row per learner: name shown on the leaderboard, and the daily streak.
create table if not exists public.player_stats (
  student_id        uuid primary key references auth.users(id) on delete cascade,
  display_name      text not null,
  daily_streak      int  not null default 0,
  best_daily_streak int  not null default 0,
  last_played_on    date,
  updated_at        timestamptz not null default now()
);

-- 3. Points added up per learner, for the four leaderboard tabs.
create or replace view public.leaderboard_points
with (security_invoker = true) as
select
  s.student_id,
  s.display_name,
  coalesce(sum(a.points) filter (where a.level = '1'), 0)::int          as level1_points,
  coalesce(sum(a.points) filter (where a.level = '2'), 0)::int          as level2_points,
  coalesce(sum(a.points) filter (where a.level in ('3a', '3b')), 0)::int as level3_points,
  coalesce(sum(a.points), 0)::int                                       as total_points
from public.player_stats s
left join public.level_attempts a on a.student_id = s.student_id
group by s.student_id, s.display_name;

-- 4. Only the app's server may read or write these.
alter table public.level_attempts enable row level security;
alter table public.player_stats   enable row level security;
revoke all on public.level_attempts, public.player_stats, public.leaderboard_points from anon, authenticated;
grant select, insert, update, delete on public.level_attempts, public.player_stats to service_role;
grant select on public.leaderboard_points to service_role;

-- 5. Tell the Supabase API about the new tables straight away.
notify pgrst, 'reload schema';

-- You should see one row that says: ready
select 'ready' as status
where to_regclass('public.level_attempts') is not null
  and to_regclass('public.player_stats') is not null
  and to_regclass('public.leaderboard_points') is not null;
