create table public.bdposts (
  date date primary key,
  posts jsonb not null check (jsonb_typeof(posts) = 'array')
);
alter table public.bdposts enable row level security;
revoke all on public.bdposts from public, anon, authenticated;
grant select, insert, update on public.bdposts to service_role;

create function public.append_bdpost(p_date date, p_time text, p_img text)
returns boolean language sql security invoker set search_path = '' as $$
  with saved as (
    insert into public.bdposts as existing (date, posts)
    values (p_date, jsonb_build_array(jsonb_build_object('time', p_time, 'img', p_img)))
    on conflict (date) do update set posts = existing.posts || excluded.posts
    where not existing.posts @> excluded.posts
    returning date
  )
  select exists(select 1 from saved);
$$;
revoke execute on function public.append_bdpost(date,text,text) from public, anon, authenticated;
grant execute on function public.append_bdpost(date,text,text) to service_role;
