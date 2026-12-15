-- Avatars: each learner can pick and edit a cartoon avatar.
--
-- The app draws avatars on the device with DiceBear, so only the learner's
-- choice is stored: a small JSON object like
--   {"style": "critters", "seed": "k3j9x", "parts": {"eyes": "happy"}, "colors": {"body": "#fcd34d"}, "background": "#4cc9f0"}
-- Null means the learner hasn't picked one yet, and the app shows a random
-- avatar seeded by their user id. The app checks every field before drawing.

alter table public.profiles
  add column avatar jsonb
  check (avatar is null or (jsonb_typeof(avatar) = 'object' and pg_column_size(avatar) <= 2048));

comment on column public.profiles.avatar is 'The avatar the learner picked (style, seed, parts, colours), or null for their random one.';
