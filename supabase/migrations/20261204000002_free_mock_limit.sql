-- Audit follow-up: the free-mock allowance is server configuration, never a
-- caller-supplied number. The RPC keeps its signature for compatibility but
-- reads the limit from app_config, exactly like lib/entitlements.ts does.

create or replace function public.claim_free_mock(
  p_user_id uuid,
  p_exam_id uuid,
  p_limit integer
)
returns uuid
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_claim_id uuid;
  v_used integer;
  v_limit integer;
begin
  if auth.uid() is null or auth.uid() <> p_user_id then
    raise exception 'User ID mismatch';
  end if;

  -- Serialize all claims for this (user, exam) so two concurrent starts
  -- cannot both observe a free slot.
  perform pg_advisory_xact_lock(
    ('x' || substr(md5(p_user_id::text || p_exam_id::text), 1, 16))::bit(64)::bigint
  );

  -- Same lookup as getFreeMockAttempts(): per-exam slug, then __default__, then 1.
  select coalesce(
    nullif(a.value->>e.slug, '')::integer,
    nullif(a.value->>'__default__', '')::integer,
    1
  )
  into v_limit
  from exams e
  left join app_config a on a.key = 'free_mock_attempts'
  where e.id = p_exam_id;

  v_limit := greatest(coalesce(v_limit, 1), 0);

  delete from free_mock_claims
  where user_id = p_user_id
    and exam_id = p_exam_id
    and expires_at <= now();

  select count(*)::integer into v_used
  from (
    select s.id
      from exam_sessions s
     where s.user_id = p_user_id
       and s.exam_id = p_exam_id
       and s.mode = 'mock'
       and exists (select 1 from session_answers sa where sa.session_id = s.id)
    union all
    select c.id
      from free_mock_claims c
     where c.user_id = p_user_id
       and c.exam_id = p_exam_id
       and c.expires_at > now()
  ) used;

  if v_used >= v_limit then
    return null;
  end if;

  insert into free_mock_claims (user_id, exam_id, expires_at)
  values (p_user_id, p_exam_id, now() + interval '10 minutes')
  returning id into v_claim_id;

  return v_claim_id;
end;
$$;
