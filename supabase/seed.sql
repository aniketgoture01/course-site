-- Sample course: 3 modules, 15 lessons (2 free previews, 13 paid).
-- Applied automatically by `npm run db:reset`; on hosted projects paste it into the SQL editor (staging only).
-- Every video ID below is a placeholder. After uploading to VdoCipher, paste the real IDs in
-- Admin -> Lessons, or update them here. Titles, lengths and the course name are examples too.

do $$
declare
  c uuid; m uuid; mod jsonb; les jsonb; i int; j int;
  -- [lesson title, duration in seconds, is_free_preview]
  plan jsonb := '[
    {"t": "Module 1: Getting started", "lessons": [
      ["Welcome and what you will learn", 300, true],
      ["Raw materials", 624, false],
      ["Tools and setup", 540, false],
      ["Your first project, part 1", 780, false],
      ["Your first project, part 2", 720, false]]},
    {"t": "Module 2: Core techniques", "lessons": [
      ["Technique overview", 420, true],
      ["Technique one", 730, false],
      ["Technique two", 595, false],
      ["Common mistakes", 480, false],
      ["Worked example", 900, false]]},
    {"t": "Module 3: Going further", "lessons": [
      ["Planning a real project", 660, false],
      ["Pricing and costs", 585, false],
      ["Finding customers", 640, false],
      ["Case study", 840, false],
      ["Next steps", 360, false]]}
  ]';
begin
  insert into courses (slug, title, description, price_paise, gst_percent, is_published)
  values ('sample-course', 'Sample Course',
          'Replace this with your course description.', 99900, 18, true)
  returning id into c;

  for i in 0 .. jsonb_array_length(plan) - 1 loop
    mod := plan -> i;
    insert into modules (course_id, title, position)
      values (c, mod ->> 't', i + 1) returning id into m;
    for j in 0 .. jsonb_array_length(mod -> 'lessons') - 1 loop
      les := mod -> 'lessons' -> j;
      insert into lessons (module_id, title, vdocipher_id, duration_seconds, position, is_preview)
        values (m, les ->> 0, 'REPLACE_WITH_VIDEO_ID', (les ->> 1)::int, j + 1, (les ->> 2)::boolean);
    end loop;
  end loop;
end $$;

-- After your first login, make yourself admin:
-- update profiles set role = 'admin' where id = '<your auth user id>';
-- Enroll yourself by hand (Phase 3 testing):
-- insert into enrollments (user_id, course_id)
--   select '<your auth user id>', id from courses where slug = 'sample-course';
