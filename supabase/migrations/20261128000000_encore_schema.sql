-- Encore: learner accounts, progress, streaks, quests and badges.
--
-- Each learner signs in with their own account (Supabase Auth, email code) and
-- owns their own rows. Every table has row-level security: a learner can only
-- see and change their own data. The badge and quest catalogue is read-only.

-- ---------------------------------------------------------------------------
-- Profiles: one per signed-in learner
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  instrument text not null default 'ukulele' check (instrument in ('ukulele', 'guitar', 'piano', 'drums')),
  starting_level text not null default 'new' check (starting_level in ('new', 'some', 'songs')),
  goals text[] not null default '{}' check (cardinality(goals) <= 10),
  daily_minutes smallint not null default 15 check (daily_minutes in (5, 10, 15, 20)),
  onboarded boolean not null default false,
  started_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'One row per learner, created when they sign up.';

-- Create the profile row when someone signs up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Progress, kept per instrument so a second instrument starts fresh
-- ---------------------------------------------------------------------------

create table public.instrument_progress (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  instrument text not null check (instrument in ('ukulele', 'guitar', 'piano', 'drums')),
  completed_lessons text[] not null default '{}',
  -- Rest days earned and not yet spent: earn 1 per 7-day streak, hold up to 2.
  rest_days_available smallint not null default 0 check (rest_days_available between 0 and 2),
  -- When the learner last changed this on a device (not when it was synced),
  -- so the newer edit wins. Set by merge_instrument_progress(), not a trigger.
  updated_at timestamptz not null default now(),
  primary key (user_id, instrument)
);

-- One row per day practised or covered by a rest day. Streaks are worked out
-- from these rows (see learner_streaks below and src/lib/progress/streak.ts).
create table public.practice_days (
  user_id uuid not null default auth.uid(),
  instrument text not null check (instrument in ('ukulele', 'guitar', 'piano', 'drums')),
  day date not null,
  minutes integer not null default 0 check (minutes between 0 and 1440),
  rest_day boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, instrument, day),
  foreign key (user_id, instrument) references public.instrument_progress (user_id, instrument) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Quests and badges: a shared catalogue, plus what each learner has done
-- ---------------------------------------------------------------------------

create table public.badges (
  id text primary key,
  name text not null,
  description text not null,
  icon text,
  instrument text check (instrument in ('ukulele', 'guitar', 'piano', 'drums')),
  sort_order integer not null default 0
);

create table public.quests (
  id text primary key,
  title text not null,
  description text not null,
  -- What counts towards it.
  metric text not null check (metric in ('practice_minutes', 'practice_days', 'lessons', 'streak')),
  target integer not null check (target > 0),
  cadence text not null default 'once' check (cadence in ('daily', 'weekly', 'once')),
  instrument text check (instrument in ('ukulele', 'guitar', 'piano', 'drums')),
  reward_badge_id text references public.badges (id),
  active boolean not null default true,
  sort_order integer not null default 0
);

create table public.user_badges (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  badge_id text not null references public.badges (id),
  instrument text not null check (instrument in ('ukulele', 'guitar', 'piano', 'drums')),
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id, instrument)
);

create table public.user_quests (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  quest_id text not null references public.quests (id),
  -- Start of the daily or weekly window this row counts; started_on for 'once'.
  period_start date not null,
  progress integer not null default 0 check (progress >= 0),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, quest_id, period_start)
);

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger practice_days_touch before update on public.practice_days for each row execute function public.touch_updated_at();
create trigger user_quests_touch before update on public.user_quests for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security: every learner sees and changes only their own rows
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.instrument_progress enable row level security;
alter table public.practice_days enable row level security;
alter table public.badges enable row level security;
alter table public.quests enable row level security;
alter table public.user_badges enable row level security;
alter table public.user_quests enable row level security;

create policy "profiles read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- Rows are created by the sign-up trigger and removed by delete_my_account().

create policy "progress own" on public.instrument_progress
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "practice own" on public.practice_days
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "badges earned own" on public.user_badges
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "quests own" on public.user_quests
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Catalogue: anyone can read, only the service role can write.
create policy "badges readable" on public.badges for select to anon, authenticated using (true);
create policy "quests readable" on public.quests for select to anon, authenticated using (active);

revoke all on public.badges, public.quests from anon, authenticated;
grant select on public.badges, public.quests to anon, authenticated;
revoke all on public.profiles, public.instrument_progress, public.practice_days, public.user_badges, public.user_quests from anon;
revoke insert, delete on public.profiles from authenticated;

-- ---------------------------------------------------------------------------
-- Functions the app calls
-- ---------------------------------------------------------------------------

-- Delete the signed-in learner's account and everything in it.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '28000';
  end if;
  delete from auth.users where id = uid; -- cascades to the profile and all progress
end;
$$;

-- Merge a device's progress for one instrument into the signed-in learner's
-- account. Merging happens here so two devices never overwrite each other:
-- practice minutes per day keep the larger value; lessons, rest days used and
-- badges are unions; rest days available follow the newer edit.
-- Runs as the caller, so row-level security still applies.
create function public.merge_instrument_progress(
  p_instrument text,
  p_completed_lessons text[],
  p_rest_days_available smallint,
  p_practice jsonb,          -- {"2026-11-28": 12, ...}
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
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '28000';
  end if;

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

revoke execute on function public.delete_my_account(),
  public.merge_instrument_progress(text, text[], smallint, jsonb, date[], text[], timestamptz),
  public.handle_new_user()
  from public, anon;
grant execute on function public.delete_my_account(),
  public.merge_instrument_progress(text, text[], smallint, jsonb, date[], text[], timestamptz)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Streaks. The app works these out on the device with the same rules
-- (src/lib/progress/streak.ts); this view is for reports and future features.
-- ---------------------------------------------------------------------------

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
