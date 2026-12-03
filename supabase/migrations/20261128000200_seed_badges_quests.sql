-- Starter catalogue of badges and quests. Safe to run again.

insert into public.badges (id, name, description, icon, sort_order) values
  ('first-note',    'First note',     'Finished your first lesson',            'note',   10),
  ('streak-3',      'Warming up',     'Practised 3 days in a row',             'flame',  20),
  ('streak-7',      'Full week',      'Practised 7 days in a row',             'flame',  30),
  ('streak-30',     'Encore!',        'Practised 30 days in a row',            'star',   40),
  ('minutes-60',    'First hour',     'Practised for 60 minutes in total',     'clock',  50),
  ('lessons-10',    'Ten lessons',    'Finished 10 lessons',                   'path',   60),
  ('rest-day-used', 'Well rested',    'Used a rest day and kept your streak',  'moon',   70)
on conflict (id) do update set
  name = excluded.name, description = excluded.description, icon = excluded.icon, sort_order = excluded.sort_order;

insert into public.quests (id, title, description, metric, target, cadence, reward_badge_id, sort_order) values
  ('daily-goal',    'Today''s practice', 'Practise for your daily minutes',  'practice_minutes', 15, 'daily',  null,         10),
  ('weekly-5-days', 'Five-day week',      'Practise on 5 days this week',     'practice_days',     5, 'weekly', null,         20),
  ('weekly-lessons','Lesson hunter',      'Finish 3 lessons this week',       'lessons',           3, 'weekly', null,         30),
  ('first-lesson',  'Your first lesson',  'Finish your very first lesson',    'lessons',           1, 'once',   'first-note', 40),
  ('week-streak',   'Keep it going',      'Reach a 7-day streak',             'streak',            7, 'once',   'streak-7',   50)
on conflict (id) do update set
  title = excluded.title, description = excluded.description, metric = excluded.metric, target = excluded.target,
  cadence = excluded.cadence, reward_badge_id = excluded.reward_badge_id, sort_order = excluded.sort_order;
