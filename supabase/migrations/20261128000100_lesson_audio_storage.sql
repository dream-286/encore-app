-- Lesson audio: a public, read-only bucket.
--
-- Lesson audio is course content, not personal data, so anyone can read it and
-- the app can cache it for offline use. Only the service role (the Supabase
-- dashboard or a deploy script) can upload, replace or delete files: there are
-- no insert, update or delete policies, so signed-in learners cannot write here.
--
-- Suggested layout: <instrument>/<lesson-id>/<step-id>.mp3, e.g.
--   ukulele/smooth-changes-c-am/demo.mp3

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'lesson-audio',
  'lesson-audio',
  true,
  10485760, -- 10 MB per file
  array['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Allow listing the bucket's files (public URLs work without this).
create policy "lesson audio is readable"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'lesson-audio');
