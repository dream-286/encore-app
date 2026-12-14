-- Row-level security and merge tests. Run with supabase/tests/run.sh.
\set ON_ERROR_STOP on
set client_min_messages = warning;

-- Learners are Clerk user ids, carried in the token's "sub" claim.
create function pg_temp.as_user(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when uid is null then '' else json_build_object('sub', uid, 'role', 'authenticated')::text end, false);
  if uid is null then set role anon; else set role authenticated; end if;
end $$;

create function pg_temp.expect(ok boolean, what text) returns void language plpgsql as $$
begin
  if not ok then raise exception 'FAILED: %', what; end if;
  raise notice 'ok - %', what;
end $$;

set client_min_messages = notice;

-- First sign-in: each learner makes their own profile
select pg_temp.as_user('user_b');
insert into public.profiles default values;
select pg_temp.as_user('user_a');
insert into public.profiles (id) values ('user_a') on conflict (id) do nothing;
insert into public.profiles (id) values ('user_a') on conflict (id) do nothing;
reset role;
select pg_temp.expect((select count(*) from public.profiles) = 2, 'first sign-in creates one profile per learner');

-- Learner A
select pg_temp.as_user('user_a');
update public.profiles set display_name = 'Mia', onboarded = true;
select pg_temp.expect((select display_name from public.profiles) = 'Mia', 'learner can edit their own profile');
update public.profiles set avatar = '{"style": "critters", "seed": "k3j9x", "parts": {"eyes": "happy"}}';
select pg_temp.expect((select avatar ->> 'style' from public.profiles) = 'critters', 'learner can save their avatar');
do $$ begin
  update public.profiles set avatar = '"not an object"';
  raise exception 'an avatar that is not an object was saved';
exception when check_violation then raise notice 'ok - an avatar must be a JSON object';
end $$;
do $$ begin
  insert into public.profiles (id) values ('user_someone_else');
  raise exception 'FAILED: learner created a profile for someone else';
exception when insufficient_privilege then raise notice 'ok - learners cannot create profiles for others';
end $$;
do $$ begin
  delete from public.profiles;
  raise exception 'FAILED: learner deleted a profile directly';
exception when insufficient_privilege then raise notice 'ok - profiles are only deleted through delete_my_account';
end $$;

select public.merge_instrument_progress(
  'ukulele', array['intro'], 1::smallint,
  '{"2026-11-26": 10, "2026-11-27": 5}', array['2026-11-25']::date[], array['first-note', 'not-a-badge'], '2026-11-27T10:00:00Z');

-- A second device with an older edit and some different days
select public.merge_instrument_progress(
  'ukulele', array['smooth-changes-c-am'], 0::smallint,
  '{"2026-11-27": 3, "2026-11-28": 8}', '{}', '{}', '2026-11-26T10:00:00Z');

select pg_temp.expect((select completed_lessons from public.instrument_progress) = array['intro', 'smooth-changes-c-am'], 'lessons merge as a union');
select pg_temp.expect((select rest_days_available from public.instrument_progress) = 1, 'older edit does not overwrite rest days');
select pg_temp.expect((select minutes from public.practice_days where day = '2026-11-27') = 5, 'minutes keep the larger value');
select pg_temp.expect((select count(*) from public.practice_days) = 4, 'practice and rest days stored');
select pg_temp.expect((select count(*) from public.user_badges) = 1, 'unknown badges are ignored');
select pg_temp.expect((select longest_streak from public.learner_streaks) = 3, 'streak view bridges rest days without counting them');

-- Learner B sees nothing of A's
select pg_temp.as_user('user_b');
select pg_temp.expect((select count(*) from public.profiles) = 1, 'learner sees only their own profile');
select pg_temp.expect((select count(*) from public.practice_days) = 0, 'cannot see another learner''s practice');
select pg_temp.expect((select count(*) from public.instrument_progress) = 0, 'cannot see another learner''s progress');
select pg_temp.expect((select count(*) from public.learner_streaks) = 0, 'cannot see another learner''s streaks');
update public.profiles set display_name = 'Hacked' where id = 'user_a';
delete from public.practice_days where user_id = 'user_a';
do $$ begin
  insert into public.practice_days (user_id, instrument, day, minutes)
  values ('user_a', 'ukulele', '2026-11-01', 99);
  raise exception 'FAILED: wrote practice for another learner';
exception when insufficient_privilege then raise notice 'ok - cannot write practice for another learner';
end $$;
do $$ begin
  insert into public.badges (id, name, description) values ('x', 'x', 'x');
  raise exception 'FAILED: learner wrote to the badge catalogue';
exception when insufficient_privilege then raise notice 'ok - catalogue is read-only';
end $$;
select pg_temp.expect((select count(*) from public.quests) = 5, 'quests are readable');
-- B's merge only ever touches B's rows
select public.merge_instrument_progress('ukulele', '{}', 0::smallint, '{"2026-11-28": 4}', '{}', '{}', now());

-- Anonymous visitors
select pg_temp.as_user(null);
select pg_temp.expect((select count(*) from public.badges) = 14, 'anon can read badges');
do $$ begin
  perform count(*) from public.profiles;
  raise exception 'FAILED: anon read profiles';
exception when insufficient_privilege then raise notice 'ok - anon cannot read profiles';
end $$;
do $$ begin
  perform public.merge_instrument_progress('ukulele', '{}', 0::smallint, '{}', '{}', '{}', now());
  raise exception 'FAILED: anon merged progress';
exception when insufficient_privilege then raise notice 'ok - anon cannot write progress';
end $$;
do $$ begin
  insert into storage.objects (bucket_id, name) values ('lesson-audio', 'x.mp3');
  raise exception 'FAILED: anon uploaded audio';
exception when insufficient_privilege then raise notice 'ok - anon cannot upload lesson audio';
end $$;

reset role;
select pg_temp.expect((select display_name from public.profiles where id = 'user_a') = 'Mia', 'another learner''s update changed nothing');
select pg_temp.expect((select count(*) from public.practice_days where user_id = 'user_a') = 4, 'another learner''s delete removed nothing');
select pg_temp.expect((select minutes from public.practice_days where user_id = 'user_b') = 4, 'merge writes to the caller''s own rows');

-- Deleting an account removes everything in it
select pg_temp.as_user('user_a');
select public.delete_my_account();
reset role;
select pg_temp.expect((select count(*) from public.profiles) = 1, 'delete_my_account removes their profile');
select pg_temp.expect((select count(*) from public.practice_days where user_id = 'user_a') = 0, 'and their practice');
select pg_temp.expect((select count(*) from public.user_badges) = 0, 'and their badges');

\echo 'All database tests passed.'
