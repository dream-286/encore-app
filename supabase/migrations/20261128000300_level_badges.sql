-- Badges for finishing each level of the learning path. Safe to run again.

insert into public.badges (id, name, description, icon, sort_order) values
  ('level-first-strum',     'First strum',     'Finished Level 1, Getting to know your instrument', 'star', 110),
  ('level-chord-collector', 'Chord collector', 'Finished Level 2, Learning chords',                 'star', 120),
  ('level-on-the-beat',     'On the beat',     'Finished Level 3, Rhythm and strumming',            'star', 130),
  ('level-first-song',      'First song',      'Finished Level 4, Playing songs',                   'song', 140),
  ('level-theory-explorer', 'Theory explorer', 'Finished Level 5, Music theory',                    'star', 150),
  ('level-headliner',       'Headliner',       'Finished Level 6, Beyond the basics',               'star', 160)
on conflict (id) do update set
  name = excluded.name, description = excluded.description, icon = excluded.icon, sort_order = excluded.sort_order;
