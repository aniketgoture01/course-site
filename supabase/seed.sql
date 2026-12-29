-- Sample content. Run once in the SQL editor after `supabase db push`.
-- Replace the vdocipher_id values with real VdoCipher video IDs.
-- A profile row is needed only for users; courses need none.

with c as (
  insert into courses (slug, title, description, price_paise, gst_percent, is_published)
  values ('sample-course', 'Sample Course',
          'Replace this with your course description.', 99900, 18, true)
  returning id
), m as (
  insert into modules (course_id, title, position)
  select id, 'Module 1: Getting started', 1 from c
  returning id
)
insert into lessons (module_id, title, vdocipher_id, duration_seconds, position, is_preview)
select id, 'Welcome (free preview)', 'REPLACE_WITH_VIDEO_ID', 300, 1, true from m
union all
select id, 'Lesson 2', 'REPLACE_WITH_VIDEO_ID', 600, 2, false from m;

-- Make yourself admin after your first login:
-- update profiles set role = 'admin' where id = '<your auth user id>';
-- Enroll yourself by hand (Phase 3 testing):
-- insert into enrollments (user_id, course_id)
--   select '<your auth user id>', id from courses where slug = 'sample-course';
