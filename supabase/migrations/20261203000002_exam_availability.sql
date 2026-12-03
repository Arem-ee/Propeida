-- Availability flag for exams (2026-12-03).
--
-- Four exams (waec, scholarship, aptitude, postgraduate) were seeded with
-- subjects but no published questions. The main pickers hide them via a
-- published-question count, but a stale deep link or stored exam id can still
-- reach createSession. This adds one explicit flag that is the single source
-- of truth for "this exam can be practised", and sets it false for the four
-- empty banks. JAMB and UNILORIN stay available.

alter table public.exams
  add column if not exists available boolean not null default true;

update public.exams
  set available = false
  where slug in ('waec', 'scholarship', 'aptitude', 'postgraduate');

-- Keep it honest going forward: an exam is available only if it has at least
-- one published question. Recompute on question status changes would be ideal,
-- but a simple default keeps manual/exam management predictable.
comment on column public.exams.available is
  'Whether this exam can be practised/mocked. False for banks with no published questions.';
