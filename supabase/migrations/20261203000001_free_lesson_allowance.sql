-- Free lesson allowance: 5 lessons per subject (was 1).
--
-- The app server (lib/actions/lessons.ts) now allows the first five published
-- lessons of each subject for free. This migration updates the independent
-- RLS gate so the data layer agrees: a free learner may read any of the first
-- five published lessons of a subject in curriculum order, and an entitled /
-- campaign / admin learner may read all of them.

create or replace function public.is_free_lesson(p_lesson_id uuid)
returns boolean
language sql stable security definer
set search_path = 'public'
as $$
  with ordered as (
    select l.id,
           row_number() over (
             partition by l.subject_id
             order by t.sort_order asc, l.created_at asc
           ) as rn
    from public.lessons l
    join public.topics t on t.id = l.topic_id and t.published is true
    where l.status = 'published'
  )
  select exists (
    select 1 from ordered o
    where o.id = p_lesson_id and o.rn <= 5
  )
$$;

revoke all on function public.is_free_lesson(uuid) from public, anon;
grant execute on function public.is_free_lesson(uuid) to authenticated, service_role;
