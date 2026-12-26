create table public.admin_documents (
  id text primary key,
  payload text not null,
  revision uuid not null default gen_random_uuid()
);
alter table public.admin_documents enable row level security;
revoke all on public.admin_documents from public, anon, authenticated;
grant select, insert, update on public.admin_documents to service_role;
