-- Enable visitors to start their own questionnaire without an invitation link.
-- Each visitor receives a cryptographically random token. Only its SHA-256 hash is stored.
-- Existing admin-only link creation and private invitation links remain unchanged.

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

-- This function accepts no user-supplied IDs or data and returns only a new
-- unguessable access token. Submission data remains accessible only through
-- the token-validated RPC functions.
revoke all on function public.create_planner_submission() from public, anon, authenticated;
grant execute on function public.create_planner_submission() to anon, authenticated;
