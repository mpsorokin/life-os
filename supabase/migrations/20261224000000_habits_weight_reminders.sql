-- Habits, weight, reminders, push subscriptions

create table public.habits (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (length(trim(name)) between 1 and 80),
  icon        text not null default 'sparkles',
  color       text not null default '#b8432b' check (color ~ '^#[0-9a-f]{6}$'),
  days        smallint[] not null default '{1,2,3,4,5,6,7}'  -- 1 = Monday
              check (cardinality(days) > 0 and days <@ '{1,2,3,4,5,6,7}'::smallint[]),
  target      numeric(8, 2) not null default 1 check (target > 0), -- 1 = a check
  unit        text,
  position    integer not null default 0,
  created_at  timestamptz not null default now(),
  archived_at timestamptz,
  unique (id, user_id)
);
create index habits_user_idx on public.habits (user_id, position);

create table public.habit_logs (
  habit_id uuid not null,
  user_id  uuid not null default auth.uid(),
  date     date not null,
  value    numeric(8, 2) not null default 1 check (value >= 0),
  primary key (habit_id, date),
  -- only your own habit can be marked
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);
create index habit_logs_user_date_idx on public.habit_logs (user_id, date);

create table public.weights (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date    date not null,
  kg      numeric(5, 2) not null check (kg between 20 and 400),
  primary key (user_id, date)
);

create table public.reminders (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid(),
  habit_id     uuid not null,
  time         time not null,
  days         smallint[] not null default '{1,2,3,4,5,6,7}'
               check (cardinality(days) > 0 and days <@ '{1,2,3,4,5,6,7}'::smallint[]),
  tz           text not null,
  enabled      boolean not null default true,
  last_sent_on date,
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);
create index reminders_enabled_idx on public.reminders (time) where enabled;
create index reminders_habit_idx on public.reminders (habit_id, user_id);

create table public.push_subs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
create index push_subs_user_idx on public.push_subs (user_id);

-- An unknown time zone would break sending for everyone, so it is kept out of the table
create function public.check_reminder_tz() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.tz) then
    raise exception 'Unknown time zone: %', new.tz using errcode = '22023';
  end if;
  return new;
end $$;
create trigger reminders_tz before insert or update of tz on public.reminders
  for each row execute function public.check_reminder_tz();

-- Access: everyone sees and changes only their own rows
do $$
declare t text;
begin
  foreach t in array array['habits', 'habit_logs', 'weights', 'reminders', 'push_subs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
  end loop;
end $$;

-- Takes the reminders that are due and marks them as sent at once.
-- A 10-minute window: if Cron misses a minute, the reminder still goes out, but only once.
-- For 23:50–23:59 the margin is shorter: a new day starts after midnight.
create function public.claim_due_reminders()
returns table (reminder_id uuid, user_id uuid, habit_id uuid, habit_name text)
language sql security definer set search_path = '' as $$
  with due as (
    select r.id, l.now_local::date as today
    from public.reminders r
    join public.habits h on h.id = r.habit_id and h.archived_at is null
    cross join lateral (select now() at time zone r.tz as now_local) l
    where r.enabled
      and extract(isodow from l.now_local)::smallint = any (r.days)
      and extract(isodow from l.now_local)::smallint = any (h.days)
      and l.now_local >= l.now_local::date + r.time
      and l.now_local <  l.now_local::date + r.time + interval '10 minutes'
      and r.last_sent_on is distinct from l.now_local::date
      and not exists (
        select 1 from public.habit_logs g
        where g.habit_id = h.id and g.date = l.now_local::date and g.value >= h.target)
    for update of r skip locked
  )
  update public.reminders r set last_sent_on = due.today
  from due, public.habits h
  where r.id = due.id and h.id = r.habit_id
  returning r.id, r.user_id, r.habit_id, h.name;
$$;
revoke all on function public.claim_due_reminders() from public, anon, authenticated;
grant execute on function public.claim_due_reminders() to service_role;
