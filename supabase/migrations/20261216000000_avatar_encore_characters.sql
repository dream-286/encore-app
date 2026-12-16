-- Avatars are now Encore's own faces, drawn in the app, instead of
-- Winkfold's. The column is unchanged; the JSON the app saves is now:
--   {"id": "headphones", "color": "#4cc9f0"}
-- Older Winkfold or DiceBear choices are ignored by the app, which then shows
-- the learner's random face until they pick one.

comment on column public.profiles.avatar is 'The avatar the learner picked (an Encore face id and optional colour), or null for their random one.';
