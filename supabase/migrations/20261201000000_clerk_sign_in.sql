-- Sign-in moves from Supabase Auth to Clerk.
--
-- Clerk signs learners in (Google, or an emailed code) and Supabase checks
-- Clerk's session tokens through its third-party auth integration. A learner's
-- id is now their Clerk user id (text like 'user_2abc...'), read from the
-- token's "sub" claim, instead of a Supabase auth.users uuid. Supabase still
-- keeps all the progress, with the same row-level security.
--
-- Accounts made with the old Supabase email sign-in can't sign in any more.
-- Their rows are kept (ids become text) but no Clerk learner can see them.

-- Who is asking: the Clerk user id from the verified token.
create function public.requesting_user_id()
returns text
language sql
stable
set search_path = ''
as $$
  select nullif((select auth.jwt()) ->> 'sub', '')
$$;

grant execute on function public.requesting_user_id() to anon, authenticated;

-- Profiles are no longer created by a trigger on auth.users: the app makes its
-- own on first sign-in (see pullLearner in src/lib/sync/remote.ts).
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

-- Everything that depends on the id columns' type comes down first.
drop view public.learner_streaks;

drop policy "profiles read own" on public.profiles;
drop policy "profiles update own" on public.profiles;
drop policy "progress own" on public.instrument_progress;
drop policy "practice own" on public.practice_days;
drop policy "badges earned own" on public.user_badges;
drop policy "quests own" on public.user_quests;

alter table public.practice_days drop constraint practice_days_user_id_instrument_fkey;
alter table public.instrument_progress drop constraint instrument_progress_user_id_fkey;
alter table public.user_badges drop constraint user_badges_user_id_fkey;
alter table public.user_quests drop constraint user_quests_user_id_fkey;
alter table public.profiles drop constraint profiles_id_fkey;

-- Ids become text, defaulting to the signed-in learner.
alter table public.profiles alter column id drop default;
alter table public.profiles alter column id type text using id::text;
alter table public.profiles alter column id set default public.requesting_user_id();
alter table public.profiles add constraint profiles_id_length check (char_length(id) between 1 and 128);

alter table public.instrument_progress alter column user_id drop default;
alter table public.instrument_progress alter column user_id type text using user_id::text;
alter table public.instrument_progress alter column user_id set default public.requesting_user_id();

alter table public.practice_days alter column user_id drop default;
alter table public.practice_days alter column user_id type text using user_id::text;
alter table public.practice_days alter column user_id set default public.requesting_user_id();

alter table public.user_badges alter column user_id drop default;
alter table public.user_badges alter column user_id type text using user_id::text;
alter table public.user_badges alter column user_id set default public.requesting_user_id();

alter table public.user_quests alter column user_id drop default;
alter table public.user_quests alter column user_id type text using user_id::text;
alter table public.user_quests alter column user_id set default public.requesting_user_id();

alter table public.instrument_progress add constraint instrument_progress_user_id_fkey
  foreign key (user_id) references public.profiles (id) on delete cascade;
alter table public.practice_days add constraint practice_days_user_id_instrument_fkey
  foreign key (user_id, instrument) references public.instrument_progress (user_id, instrument) on delete cascade;
alter table public.user_badges add constraint user_badges_user_id_fkey
  foreign key (user_id) references public.profiles (id) on delete cascade;
alter table public.user_quests add constraint user_quests_user_id_fkey
  foreign key (user_id) references public.profiles (id) on delete cascade;

-- Row-level security, as before, keyed on the Clerk user id.
create policy "profiles read own" on public.profiles
  for select to authenticated using (id = (select public.requesting_user_id()));
create policy "profiles create own" on public.profiles
  for insert to authenticated with check (id = (select public.requesting_user_id()));
create policy "profiles update own" on public.profiles
  for update to authenticated using (id = (select public.requesting_user_id())) with check (id = (select public.requesting_user_id()));
-- Rows are removed by delete_my_account(), never deleted directly.
grant insert on public.profiles to authenticated;

create policy "progress own" on public.instrument_progress
  for all to authenticated using (user_id = (select public.requesting_user_id())) with check (user_id = (select public.requesting_user_id()));
create policy "practice own" on public.practice_days
  for all to authenticated using (user_id = (select public.requesting_user_id())) with check (user_id = (select public.requesting_user_id()));
create policy "badges earned own" on public.user_badges
  for all to authenticated using (user_id = (select public.requesting_user_id())) with check (user_id = (select public.requesting_user_id()));
create policy "quests own" on public.user_quests
  for all to authenticated using (user_id = (select public.requesting_user_id())) with check (user_id = (select public.requesting_user_id()));

-- Delete the signed-in learner's progress. The app then deletes their Clerk user.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid text := public.requesting_user_id();
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '28000';
  end if;
  delete from public.profiles where id = uid; -- cascades to all progress
end;
$$;

-- Same merge rules as before; only where the learner id comes from changed.
create or replace function public.merge_instrument_progress(
  p_instrument text,
  p_completed_lessons text[],
  p_rest_days_available smallint,
  p_practice jsonb,
  p_rest_days_used date[],
  p_badges text[],
  p_edited_at timestamptz
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid text := public.requesting_user_id();
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '28000';
  end if;

  -- A profile is made on first sign-in; make it here too in case this runs first.
  insert into public.profiles (id) values (uid) on conflict (id) do nothing;

  insert into public.instrument_progress as ip (user_id, instrument, completed_lessons, rest_days_available, updated_at)
  values (uid, p_instrument, coalesce(p_completed_lessons, '{}'), coalesce(p_rest_days_available, 0), coalesce(p_edited_at, now()))
  on conflict (user_id, instrument) do update set
    completed_lessons = array(
      select distinct x from unnest(ip.completed_lessons || excluded.completed_lessons) as x order by x
    ),
    rest_days_available = case
      when excluded.updated_at >= ip.updated_at then excluded.rest_days_available
      else ip.rest_days_available end,
    updated_at = greatest(ip.updated_at, excluded.updated_at);

  insert into public.practice_days as pd (user_id, instrument, day, minutes)
  select uid, p_instrument, d.key::date, least(greatest(d.value::int, 0), 1440)
  from jsonb_each_text(coalesce(p_practice, '{}'::jsonb)) as d
  on conflict (user_id, instrument, day) do update set
    minutes = greatest(pd.minutes, excluded.minutes)
  where excluded.minutes > pd.minutes;

  insert into public.practice_days as pd (user_id, instrument, day, rest_day)
  select uid, p_instrument, r, true from unnest(coalesce(p_rest_days_used, '{}')) as r
  on conflict (user_id, instrument, day) do update set rest_day = true
  where not pd.rest_day;

  insert into public.user_badges (user_id, badge_id, instrument)
  select uid, b, p_instrument from unnest(coalesce(p_badges, '{}')) as b
  where exists (select 1 from public.badges where id = b)
  on conflict do nothing;
end;
$$;

-- The streaks view, unchanged.
create view public.learner_streaks
with (security_invoker = true)
as
with covered as (
  select user_id, instrument, day, minutes > 0 as practised
  from public.practice_days
  where minutes > 0 or rest_day
),
runs as (
  select *, day - (row_number() over (partition by user_id, instrument order by day))::int as run_id
  from covered
),
grouped as (
  select user_id, instrument, run_id, max(day) as last_day,
    count(*) filter (where practised) as practised_days
  from runs
  group by user_id, instrument, run_id
)
select user_id, instrument,
  coalesce(max(practised_days) filter (where last_day >= current_date - 1), 0)::int as current_streak,
  coalesce(max(practised_days), 0)::int as longest_streak,
  max(last_day) as last_covered_day
from grouped
group by user_id, instrument;

comment on view public.learner_streaks is 'Current and longest streak per learner and instrument. Rest days bridge a run without adding to it. current_streak uses the database clock, so it can be a day off near midnight in the learner''s time zone.';

grant select on public.learner_streaks to authenticated;
