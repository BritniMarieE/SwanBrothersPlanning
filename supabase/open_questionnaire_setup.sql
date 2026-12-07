-- Enable open access to the Swan Brothers planning questionnaire.
-- Run this once in the Supabase SQL Editor.
--
-- Visitors can create a draft without a login. The app keeps the returned
-- access token in the visitor's browser session; database rows remain protected
-- by the existing token-only RPCs and table RLS.

create or replace function public.create_planner_submission()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
  v_id uuid;
begin
  v_token := encode(extensions.gen_random_bytes(32), 'hex');

  insert into public.planner_submissions (
    id,
    access_token_hash,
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

-- The function is safe to call publicly because it returns only a fresh
-- random access token for the newly created draft, never another submission.
revoke all on function public.create_planner_submission() from public;
grant execute on function public.create_planner_submission() to anon, authenticated;
