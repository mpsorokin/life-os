-- The app names its built-in habits itself: “gym”, “water”. So an id is text, and it
-- is unique only for one user: everyone has a “gym” of their own.
-- A habit also gets the day it starts from: earlier days do not count as missed.

drop function public.claim_due_reminders(); -- it returns the id of a habit

alter table public.habit_logs
  drop constraint habit_logs_habit_id_user_id_fkey,
  drop constraint habit_logs_pkey;
alter table public.reminders
  drop constraint reminders_habit_id_user_id_fkey;
drop index public.reminders_habit_idx;

alter table public.habits
  drop constraint habits_id_user_id_key,
  drop constraint habits_pkey,
  alter column id drop default, -- ids are made in the app
  alter column id type text using id::text,
  add constraint habits_id_check check (length(id) between 1 and 80),
  add primary key (user_id, id),
  add column since date;
update public.habits set since = created_at::date;
alter table public.habits alter column since set not null;

alter table public.habit_logs
  alter column habit_id type text using habit_id::text,
  add primary key (user_id, habit_id, date),
  -- only your own habit can be marked
  add foreign key (user_id, habit_id) references public.habits (user_id, id) on delete cascade;

alter table public.reminders
  alter column habit_id type text using habit_id::text,
  add foreign key (user_id, habit_id) references public.habits (user_id, id) on delete cascade;
create index reminders_habit_idx on public.reminders (user_id, habit_id);

-- As before, but a habit is found by its user too
create function public.claim_due_reminders()
returns table (reminder_id uuid, user_id uuid, habit_id text, habit_name text)
language sql security definer set search_path = '' as $$
  with due as (
    select r.id, l.now_local::date as today
    from public.reminders r
    join public.habits h
      on h.user_id = r.user_id and h.id = r.habit_id and h.archived_at is null
    cross join lateral (select now() at time zone r.tz as now_local) l
    where r.enabled
      and extract(isodow from l.now_local)::smallint = any (r.days)
      and extract(isodow from l.now_local)::smallint = any (h.days)
      and l.now_local >= l.now_local::date + r.time
      and l.now_local <  l.now_local::date + r.time + interval '10 minutes'
      and r.last_sent_on is distinct from l.now_local::date
      and not exists (
        select 1 from public.habit_logs g
        where g.user_id = h.user_id and g.habit_id = h.id
          and g.date = l.now_local::date and g.value >= h.target)
    for update of r skip locked
  )
  update public.reminders r set last_sent_on = due.today
  from due, public.habits h
  where r.id = due.id and h.user_id = r.user_id and h.id = r.habit_id
  returning r.id, r.user_id, r.habit_id, h.name;
$$;
revoke all on function public.claim_due_reminders() from public, anon, authenticated;
grant execute on function public.claim_due_reminders() to service_role;
