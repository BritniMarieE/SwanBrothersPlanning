-- Run this after creating your own admin user in Supabase Authentication.
-- This keeps the admin allowlist private and protects the submission list.

create table if not exists public.planner_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.planner_admins enable row level security;
revoke all on public.planner_admins from anon, authenticated;

create or replace function public.is_planner_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.planner_admins
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_planner_admin() from public, anon;
grant execute on function public.is_planner_admin() to authenticated;

-- Link creation is available only to an authenticated user on the admin allowlist.
create or replace function public.admin_create_planner_submission()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
  v_id uuid;
begin
  if auth.uid() is null or not public.is_planner_admin() then
    raise exception 'Not authorized';
  end if;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');

  insert into public.planner_submissions (
    id,
    token_hash,
    answers,
    current_section,
    status
  )
  values (
    gen_random_uuid(),
    encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex'),
    '{}'::jsonb,
    0,
    'draft'
  )
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'access_token', v_token);
end;
$$;

revoke all on function public.admin_create_planner_submission() from public, anon;
grant execute on function public.admin_create_planner_submission() to authenticated;

-- The admin dashboard receives only the fields it needs, never the token hash.
create or replace function public.admin_list_planner_submissions()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if auth.uid() is null or not public.is_planner_admin() then
    raise exception 'Not authorized';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', id,
        'answers', answers,
        'current_section', current_section,
        'status', status,
        'created_at', created_at,
        'updated_at', updated_at
      )
      order by created_at desc
    ),
    '[]'::jsonb
  )
  into v_result
  from public.planner_submissions;

  return v_result;
end;
$$;

revoke all on function public.admin_list_planner_submissions() from public, anon;
grant execute on function public.admin_list_planner_submissions() to authenticated;

-- The old public link-creation function is no longer needed.
revoke all on function public.create_planner_submission() from public, anon, authenticated;
