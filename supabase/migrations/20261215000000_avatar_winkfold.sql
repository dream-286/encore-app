-- Avatars now come from Winkfold's hand-drawn characters instead of DiceBear.
-- The column is unchanged; only the shape of the JSON the app saves is new:
--   {"id": "blocks/sunny-grin", "color": "#4cc9f0"}
-- Older DiceBear choices are ignored by the app, which then shows the
-- learner's random character until they pick one.

comment on column public.profiles.avatar is 'The avatar the learner picked (a Winkfold character id and optional colour), or null for their random one.';
