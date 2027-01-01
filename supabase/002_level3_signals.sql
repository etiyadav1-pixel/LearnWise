-- AdHue: lets Level 3 (Signals) save its scores.
-- Run once in Supabase > SQL Editor, after 001. Safe to run again.
-- It does not change or delete any score. Run it before putting the new version of the app online.

begin;

-- 1. Accept '3', the new Level 3. The old Level 3 stays filed under '3a' and '3b', and so does Level 4 today,
--    so old and new results can never be mixed up.
alter table public.level_attempts drop constraint if exists level_attempts_level_check;
alter table public.level_attempts add constraint level_attempts_level_check
  check (level in ('1', '2', '3', '3a', '3b'));

-- 2. Add the new Level 3 to the leaderboard as signals_points. level3_points keeps its meaning ('3a' and '3b', shown
--    as Level 4), so the version of the app that is online now keeps working.
create or replace view public.leaderboard_points
with (security_invoker = true) as
select
  s.student_id,
  s.display_name,
  coalesce(sum(a.points) filter (where a.level = '1'), 0)::int          as level1_points,
  coalesce(sum(a.points) filter (where a.level = '2'), 0)::int          as level2_points,
  coalesce(sum(a.points) filter (where a.level in ('3a', '3b')), 0)::int as level3_points,
  coalesce(sum(a.points), 0)::int                                       as total_points,
  coalesce(sum(a.points) filter (where a.level = '3'), 0)::int          as signals_points
from public.player_stats s
left join public.level_attempts a on a.student_id = s.student_id
group by s.student_id, s.display_name;

-- 3. Only the app's server may read it, as before.
revoke all on public.leaderboard_points from anon, authenticated;
grant select on public.leaderboard_points to service_role;

commit;

-- 4. Tell the Supabase API about the new column straight away.
notify pgrst, 'reload schema';

-- You should see one row that says: ready
select 'ready' as status
where exists (
  select 1 from information_schema.columns
  where table_schema = 'public' and table_name = 'leaderboard_points' and column_name = 'signals_points'
) and exists (
  select 1 from pg_constraint
  where conname = 'level_attempts_level_check' and pg_get_constraintdef(oid) like '%''3''%'
);
