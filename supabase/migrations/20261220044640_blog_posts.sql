create table public.blog_posts (
  id uuid primary key,
  author text not null,
  title text not null default '',
  body text not null default '',
  summary text not null default '',
  cover text not null default '',
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  check ((status = 'published') = (published_at is not null)),
  check (status = 'draft' or (length(trim(title)) > 0 and length(trim(body)) > 0))
);
alter table public.blog_posts enable row level security;
revoke all on public.blog_posts from public, anon, authenticated;
grant select, insert, update on public.blog_posts to service_role;
create index blog_published_order on public.blog_posts (published_at desc,id desc)
  where status = 'published';
