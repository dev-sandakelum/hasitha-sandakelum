create table public.site_links (
  id boolean primary key default true check (id),
  destinations jsonb not null check (jsonb_typeof(destinations) = 'object')
);
alter table public.site_links enable row level security;
revoke all on public.site_links from public, anon, authenticated;
grant select, update on public.site_links to service_role;
insert into public.site_links (destinations) values ('{
  "linkedin": "https://www.linkedin.com/in/hasitha-sandakelum/",
  "github": "https://github.com/dev-sandakelum"
}');
