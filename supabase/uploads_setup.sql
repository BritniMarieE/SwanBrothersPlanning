-- Private questionnaire asset uploads
-- Run this once in Supabase SQL Editor after deploying the questionnaire changes.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'planner-uploads',
  'planner-uploads',
  false,
  15728640,
  array['image/jpeg','image/png','image/webp','image/gif','image/svg+xml','video/mp4','application/pdf']
)
on conflict (id) do update
set public = false,
    file_size_limit = 15728640,
    allowed_mime_types = excluded.allowed_mime_types;

-- Anonymous questionnaire visitors can upload, but cannot list, read, or delete files.
drop policy if exists "Questionnaire visitors can upload planner assets" on storage.objects;
create policy "Questionnaire visitors can upload planner assets"
on storage.objects
for insert
to anon
with check (bucket_id = 'planner-uploads');

-- Only authenticated Swan Brothers administrators can read files and create signed download links.
drop policy if exists "Planner admins can read planner assets" on storage.objects;
create policy "Planner admins can read planner assets"
on storage.objects
for select
to authenticated
using (bucket_id = 'planner-uploads' and public.is_planner_admin());
