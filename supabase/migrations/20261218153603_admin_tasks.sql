create table public.admin_tasks (
  id uuid primary key,
  title text not null check (length(trim(title)) > 0),
  notes text not null,
  category text not null check (category in ('Study','Work','Personal','Health')),
  status text not null check (status in ('Pending','Completed')),
  date text not null,
  "start" text not null,
  "end" text not null
);
alter table public.admin_tasks enable row level security;
revoke all on public.admin_tasks from public, anon, authenticated;
grant select, insert, update, delete on public.admin_tasks to service_role;
