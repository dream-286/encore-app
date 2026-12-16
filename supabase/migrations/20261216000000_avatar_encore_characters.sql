-- Avatars are now Encore's own characters, drawn in the app, instead of
-- Winkfold's. The column is unchanged; the JSON the app saves is now:
--   {"id": "fox", "color": "#4cc9f0"}
-- Older Winkfold or DiceBear choices are ignored by the app, which then shows
-- the learner's random character until they pick one.

comment on column public.profiles.avatar is 'The avatar the learner picked (an Encore character id and optional background colour), or null for their random one.';
