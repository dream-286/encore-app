-- Piano's first level ends with "First notes" rather than "First strum".
-- The other five level badges are shared by every instrument. Safe to run again.

insert into public.badges (id, name, description, icon, sort_order) values
  ('level-first-notes', 'First notes', 'Finished Level 1 on piano, Getting to know the keys', 'star', 111)
on conflict (id) do update set
  name = excluded.name, description = excluded.description, icon = excluded.icon, sort_order = excluded.sort_order;
