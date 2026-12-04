-- Audit fixes (2026-12-04).
--
-- One migration for the database-level bugs found in the full-codebase audit:
-- answer injection, post-deadline answers, the broken referral claim, payment
-- replay/refund/renewal semantics, missing RLS, username uniqueness, the free
-- question pool, free-mock claims and squad bookkeeping.

-- ---------------------------------------------------------------------------
-- 1. Session answers keep their served order (warm-up first, then the paper).
-- ---------------------------------------------------------------------------
alter table public.session_answers
  add column if not exists position integer;

-- The learner role has column-level SELECT: expose the served order (it
-- reveals no answer) so resume/replay can read it with the user client.
grant select (position) on table public.session_answers to authenticated;

-- ---------------------------------------------------------------------------
-- 2. question_reviews was created without RLS: its admin-only policy was inert
--    and every signed-in user could read all review history.
-- ---------------------------------------------------------------------------
alter table public.question_reviews enable row level security;

-- ---------------------------------------------------------------------------
-- 3. The legacy (user_id, subject_id) mastery index blocks a second exam path.
--    The exam-scoped expression index added in 20261105000002 supersedes it.
-- ---------------------------------------------------------------------------
drop index if exists public.learner_mastery_subject_unique;

-- ---------------------------------------------------------------------------
-- 4. Usernames: case-insensitive uniqueness, format guard, availability RPC.
-- ---------------------------------------------------------------------------
-- Rename case-insensitive duplicates first (keep the smallest id), otherwise
-- the unique index cannot be created.
do $$
declare
  r record;
  v_suffix integer;
  v_candidate text;
begin
  for r in
    select p.id, p.username
    from public.profiles p
    where exists (
      select 1
      from public.profiles q
      where lower(q.username) = lower(p.username)
        and q.id < p.id
    )
  loop
    v_suffix := 1;
    loop
      v_candidate := left(r.username, 25) || '_' || v_suffix;
      exit when not exists (
        select 1 from public.profiles where lower(username) = lower(v_candidate)
      );
      v_suffix := v_suffix + 1;
    end loop;
    update public.profiles set username = v_candidate where id = r.id;
  end loop;
end $$;

create unique index if not exists profiles_username_lower_unique
  on public.profiles (lower(username));

create or replace function public.guard_username_format()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- Only the username itself is constrained: other profile updates on a
  -- legacy row must keep working.
  if new.username is distinct from old.username
     and new.username !~ '^[A-Za-z0-9_-]{2,30}$' then
    raise exception 'Username must be 2-30 letters, numbers, dashes or underscores'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_username_format on public.profiles;
create trigger guard_username_format
  before update on public.profiles
  for each row execute function public.guard_username_format();

create or replace function public.username_available(p_username text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text := btrim(coalesce(p_username, ''));
begin
  if v_username !~ '^[A-Za-z0-9_-]{2,30}$' then
    return false;
  end if;
  return not exists (
    select 1
    from public.profiles
    where lower(username) = lower(v_username)
      and id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
  );
end;
$$;

revoke all on function public.username_available(text) from public, anon;
grant execute on function public.username_available(text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 5. Referral claims: the profile guard rejected claim_referral's own update.
--    A transaction-local flag lets that one server-side write through.
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  -- claim_referral() sets this for its own transaction only; clients cannot
  -- set a transaction-local GUC on a request they do not control.
  if new.referred_by is distinct from old.referred_by
     and coalesce(current_setting('propeida.referral_claim', true), '') = 'on' then
    -- Allow the one column, keep every other guard intact.
    if new.id is distinct from old.id
      or new.is_admin is distinct from old.is_admin
      or new.ai_features_enabled is distinct from old.ai_features_enabled
      or new.referral_code is distinct from old.referral_code then
      raise exception 'profile privilege columns are server-managed'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if new.id is distinct from old.id
    or new.is_admin is distinct from old.is_admin
    or new.ai_features_enabled is distinct from old.ai_features_enabled
    or new.referral_code is distinct from old.referral_code
    or new.referred_by is distinct from old.referred_by then
    raise exception 'profile privilege columns are server-managed'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.claim_referral(p_referrer_id uuid, p_referred_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
  v_existing uuid;
begin
  if auth.uid() is null or auth.uid() <> p_referred_id then
    raise exception 'Authentication required';
  end if;

  select username into v_username
  from profiles
  where id = p_referrer_id;
  if v_username is null then
    raise exception 'Invalid referral code';
  end if;

  select referred_by into v_existing
  from profiles
  where id = p_referred_id;
  if v_existing is not null then
    raise exception 'Already referred by someone';
  end if;

  -- The unique(referred_id) constraint is the arbiter for concurrent claims.
  insert into referrals (referrer_id, referred_id, status)
  values (p_referrer_id, p_referred_id, 'pending');

  perform set_config('propeida.referral_claim', 'on', true);
  update profiles
  set referred_by = p_referrer_id
  where id = p_referred_id;
  perform set_config('propeida.referral_claim', 'off', true);

  return v_username;
end;
$$;

revoke all on function public.claim_referral(uuid, uuid) from public, anon;
grant execute on function public.claim_referral(uuid, uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 6. Payments: a replay must not re-arm a refund or a term, a genuine renewal
--    must extend an active term, and a refund must not kill a newer purchase.
-- ---------------------------------------------------------------------------
create or replace function public.process_payment(
  p_user_id uuid,
  p_reference text,
  p_amount integer,
  p_product text,
  p_customer_email text default null
)
returns void
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_referral_id uuid;
  v_referrer_id uuid;
  v_expires_at timestamptz;
  v_previous_status text;
begin
  -- Serialize deliveries for the same reference: the webhook and the verify
  -- route can process the same payment at once, and only one may extend.
  perform pg_advisory_xact_lock(hashtext(p_reference));

  select status into v_previous_status
  from payments
  where paystack_reference = p_reference;

  -- A refunded reference is closed forever: a replayed charge.success must
  -- not turn the refund back into access.
  if v_previous_status = 'refunded' then
    return;
  end if;

  v_expires_at := case p_product
    when 'putme_pro_weekly' then now() + interval '7 days'
    when 'jamb_pro_weekly' then now() + interval '7 days'
    when 'putme_pro' then now() + interval '30 days'
    when 'jamb_pro' then now() + interval '30 days'
    when 'putme_pro_yearly' then now() + interval '365 days'
    when 'jamb_pro_yearly' then now() + interval '365 days'
    when 'jamb_lifetime' then null
    when 'jamb_premium_ai' then now() + interval '30 days'
    else now() + interval '30 days'
  end;

  insert into payments (user_id, paystack_reference, amount, status, product, verified_at)
  values (p_user_id, p_reference, p_amount, 'success', p_product, now())
  on conflict (paystack_reference) do update set
    status = 'success',
    verified_at = now()
  where payments.status is distinct from 'success';

  -- An already-successful reference is a replay: keep the original term.
  if v_previous_status = 'success' then
    return;
  end if;

  -- A genuinely new payment extends an active paid term instead of being
  -- silently discarded. A trial or admin grant is replaced from now.
  insert into entitlements (user_id, product, status, granted_at, expires_at, source)
  values (p_user_id, p_product::product_type, 'active', now(), v_expires_at, 'payment')
  on conflict (user_id, product) do update set
    status = 'active',
    granted_at = case
      when entitlements.status = 'active'
        and entitlements.expires_at is not null
        and entitlements.expires_at > now()
        and entitlements.source = 'payment'
        then entitlements.granted_at
      else now()
    end,
    expires_at = case
      when entitlements.status = 'active'
        and entitlements.expires_at is not null
        and entitlements.expires_at > now()
        and entitlements.source = 'payment'
        and v_expires_at is not null
        then entitlements.expires_at + (v_expires_at - now())
      else v_expires_at
    end,
    source = 'payment';

  select id, referrer_id into v_referral_id, v_referrer_id
  from referrals
  where referred_id = p_user_id
    and status = 'pending'
  limit 1;

  if found then
    update referrals
    set status = 'verified'
    where id = v_referral_id;

    begin
      perform grant_referral_reward(v_referrer_id);

      update referrals
      set reward_granted_at = now()
      where id = v_referral_id;
    exception when others then
      raise warning 'grant_referral_reward failed for referral %', v_referral_id;
    end;
  end if;
end;
$$;

create or replace function public.process_refund(p_reference text)
returns text
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_user_id uuid;
  v_product text;
  v_status text;
  v_verified_at timestamptz;
  v_newer boolean;
begin
  -- Serialize concurrent refund deliveries for the same payment.
  select user_id, product, status, verified_at
    into v_user_id, v_product, v_status, v_verified_at
  from payments
  where paystack_reference = p_reference
  for update;

  if not found then
    return 'not_found';
  end if;

  -- Did the learner buy this product again after the refunded payment? Then
  -- the current entitlement belongs to the newer payment, not this refund.
  select exists (
    select 1
    from payments p2
    where p2.user_id = v_user_id
      and p2.product = v_product
      and p2.paystack_reference <> p_reference
      and p2.status = 'success'
      and p2.verified_at > coalesce(v_verified_at, '-infinity'::timestamptz)
  ) into v_newer;

  if v_status = 'refunded' then
    if not v_newer then
      update entitlements
         set status = 'expired',
             expires_at = now()
       where user_id = v_user_id
         and product = v_product
         and status = 'active';
    end if;
    return 'already_refunded';
  end if;

  update payments
     set status = 'refunded'
   where paystack_reference = p_reference;

  if v_newer then
    return 'refunded_superseded';
  end if;

  update entitlements
     set status = 'expired',
         expires_at = now()
   where user_id = v_user_id
     and product = v_product
     and status = 'active';

  return 'refunded';
end;
$$;

revoke all on function public.process_refund(text) from public, anon, authenticated;
grant execute on function public.process_refund(text) to service_role;

-- ---------------------------------------------------------------------------
-- 7. Answers: only questions served in the session, and never after time.
-- ---------------------------------------------------------------------------
create or replace function public.record_session_extended_answer(
  p_session_id uuid,
  p_question_id uuid,
  p_text_answer text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from exam_sessions
    where id = p_session_id
      and user_id = auth.uid()
      and status = 'in_progress'
  ) then
    raise exception 'Session is not open';
  end if;

  -- The question must be part of this paper: otherwise a learner could
  -- attach practiced questions to a mock and inflate the score.
  if not exists (
    select 1
    from session_answers
    where session_id = p_session_id
      and question_id = p_question_id
  ) then
    raise exception 'Question is not part of this session';
  end if;

  insert into session_answers (session_id, question_id, selected_answer, text_answer, is_correct)
  values (p_session_id, p_question_id, null, nullif(btrim(p_text_answer), ''), null)
  on conflict (session_id, question_id) do update
    set text_answer = excluded.text_answer,
        selected_answer = null,
        is_correct = null;
end;
$$;

revoke all on function public.record_session_extended_answer(uuid, uuid, text) from public, anon;
grant execute on function public.record_session_extended_answer(uuid, uuid, text) to authenticated, service_role;

-- Keep the live contract: returns void and grades against question_answers
-- (the answer columns on questions are locked). Only the deadline check is new.
create or replace function public.record_session_answer(
  p_session_id uuid,
  p_question_id uuid,
  p_selected_answer text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_correct_answer text;
  v_is_correct boolean;
  v_code text;
  v_mode text;
  v_started_at timestamptz;
  v_time_limit integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_selected_answer not in ('a', 'b', 'c', 'd', 'e') then
    raise exception 'Invalid answer';
  end if;

  select es.mode, es.started_at, es.time_limit_seconds
    into v_mode, v_started_at, v_time_limit
  from exam_sessions es
  where es.id = p_session_id
    and es.user_id = auth.uid()
    and es.status = 'in_progress';

  if not found then
    raise exception 'Active session not found';
  end if;

  -- The batch sync route writes through this function, so the deadline has
  -- to be enforced here, not only in the server action.
  if v_mode = 'mock'
     and v_time_limit is not null
     and now() > v_started_at + make_interval(secs => v_time_limit) then
    raise exception 'Time has expired for this session';
  end if;

  select qa.correct_answer into v_correct_answer
  from exam_sessions es
  join session_answers sa on sa.session_id = es.id and sa.question_id = p_question_id
  join question_answers qa on qa.question_id = sa.question_id
  where es.id = p_session_id
    and es.user_id = auth.uid()
    and es.status = 'in_progress';

  if not found then
    raise exception 'Active session question not found';
  end if;

  v_is_correct := (p_selected_answer = v_correct_answer);

  if not v_is_correct then
    select qm.misconception_code into v_code
    from question_misconceptions qm
    where qm.question_id = p_question_id
      and qm.option_key = p_selected_answer
    limit 1;
  end if;

  update session_answers
  set selected_answer = p_selected_answer,
      is_correct = v_is_correct,
      misconception_code = v_code
  where session_id = p_session_id and question_id = p_question_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. The global free pool must never contain a school-specific (paid) item.
-- ---------------------------------------------------------------------------
delete from public.user_free_questions ufq
using public.questions q
join public.exams e on e.id = q.exam_id
where ufq.question_id = q.id
  and e.school_id is not null;

create or replace function public.ensure_free_question_pool(p_user_id uuid)
returns setof uuid
language plpgsql
security definer
set search_path = 'public'
as $$
begin
  if p_user_id <> auth.uid() then
    raise exception 'User ID mismatch';
  end if;

  if exists (select 1 from user_free_questions where user_id = p_user_id) then
    return query select question_id from user_free_questions
    where user_id = p_user_id
    order by assigned_at;
    return;
  end if;

  insert into user_free_questions (user_id, question_id)
  select p_user_id, q.id
  from (
    select q.id
    from questions q
    join exams e on e.id = q.exam_id
    where q.status = 'published'
      and q.response_type = 'mcq'
      and e.school_id is null
    order by random()
    limit 50
  ) q;

  return query select question_id from user_free_questions
  where user_id = p_user_id
  order by assigned_at;
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. Free-mock claims expire, so a crashed start cannot consume an attempt.
-- ---------------------------------------------------------------------------
alter table public.free_mock_claims
  add column if not exists expires_at timestamptz not null default now() + interval '10 minutes';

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
begin
  if auth.uid() is null or auth.uid() <> p_user_id then
    raise exception 'User ID mismatch';
  end if;

  -- Serialize all claims for this (user, exam) so two concurrent starts
  -- cannot both observe a free slot.
  perform pg_advisory_xact_lock(
    ('x' || substr(md5(p_user_id::text || p_exam_id::text), 1, 16))::bit(64)::bigint
  );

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

  if v_used >= greatest(p_limit, 0) then
    return null;
  end if;

  insert into free_mock_claims (user_id, exam_id, expires_at)
  values (p_user_id, p_exam_id, now() + interval '10 minutes')
  returning id into v_claim_id;

  return v_claim_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 10. Leaving a squad must actually delete an emptied squad.
-- ---------------------------------------------------------------------------
create or replace function public.leave_my_squad()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_squad uuid;
begin
  if v_user is null then
    raise exception 'authenticated session required' using errcode = '42501';
  end if;

  delete from squad_members
  where user_id = v_user
  returning squad_id into v_squad;

  -- The previous CTE read the pre-delete snapshot, so the last member never
  -- saw an empty squad. This statement runs after the delete.
  if v_squad is not null
     and not exists (select 1 from squad_members where squad_id = v_squad) then
    delete from squads where id = v_squad;
  end if;
end;
$$;

revoke all on function public.leave_my_squad() from public, anon, authenticated;
grant execute on function public.leave_my_squad() to authenticated;

-- ---------------------------------------------------------------------------
-- 11. One mock window per squad, checked and inserted under a lock.
-- ---------------------------------------------------------------------------
create or replace function public.create_squad_mock_window(
  p_squad_id uuid,
  p_exam_id uuid,
  p_created_by uuid,
  p_starts_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('squad-mock-window:' || p_squad_id::text));

  if exists (
    select 1
    from squad_mock_windows
    where squad_id = p_squad_id
      and starts_at >= now() - interval '1 hour'
  ) then
    raise exception 'Squad already has a mock window';
  end if;

  insert into squad_mock_windows (squad_id, exam_id, created_by, starts_at)
  values (p_squad_id, p_exam_id, p_created_by, p_starts_at)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.create_squad_mock_window(uuid, uuid, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.create_squad_mock_window(uuid, uuid, uuid, timestamptz) to service_role;
