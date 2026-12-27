-- Small change tokens let the authenticated workspace check for updates
-- without repeatedly downloading private records or generating signed URLs.
create table public.admin_changes (
  area text primary key,
  revision uuid not null default gen_random_uuid()
);
alter table public.admin_changes enable row level security;
revoke all on public.admin_changes from public, anon, authenticated;
grant select, insert, update on public.admin_changes to service_role;

create function public.mark_admin_change() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.admin_changes (area) values (tg_argv[0])
    on conflict (area) do update set revision = excluded.revision;
  return null;
end;
$$;
revoke execute on function public.mark_admin_change() from public, anon, authenticated;
grant execute on function public.mark_admin_change() to service_role;

create trigger admin_change after insert or update or delete on public.admin_tasks
  for each row execute function public.mark_admin_change('To-do');
create trigger admin_change after insert or update or delete on public.feedback_forms
  for each row execute function public.mark_admin_change('Feedback');
create trigger admin_change after insert or update or delete on public.feedback_responses
  for each row execute function public.mark_admin_change('Feedback');
create trigger admin_change after insert or update or delete on public.blog_posts
  for each row execute function public.mark_admin_change('Blogs');
create trigger admin_change after insert or update or delete on public.speaker_memories
  for each row execute function public.mark_admin_change('Memories');
create trigger admin_change after insert or update or delete on public.bdposts
  for each row execute function public.mark_admin_change('BD4');

alter table public.site_links add column revision uuid not null default gen_random_uuid();
create function public.revise_site_links() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.revision := gen_random_uuid();
  return new;
end;
$$;
revoke execute on function public.revise_site_links() from public, anon, authenticated;
grant execute on function public.revise_site_links() to service_role;
create trigger revise_links before update on public.site_links
  for each row execute function public.revise_site_links();

create function public.admin_versions() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_object_agg(area, revision), '{}'::jsonb) from (
    select area, revision::text from public.admin_changes
    union all
    select id, revision::text from public.admin_documents
    union all
    select 'Links', revision::text from public.site_links
    union all
    select 'CV', updated_at::text from storage.objects where bucket_id = 'cv' and name = 'current.pdf'
  ) versions;
$$;
revoke execute on function public.admin_versions() from public, anon, authenticated;
grant execute on function public.admin_versions() to service_role;

-- Compare the entire previous row atomically, including notes containing
-- punctuation or line breaks. Never turn a stale edit into an insert.
create function public.change_admin_task(previous jsonb, replacement jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  next_task public.admin_tasks;
begin
  if replacement is null then
    delete from public.admin_tasks t
      where t.id = (previous->>'id')::uuid and to_jsonb(t) = previous;
  else
    next_task := jsonb_populate_record(null::public.admin_tasks, replacement);
    if previous is null then
      insert into public.admin_tasks select next_task.* on conflict (id) do nothing;
    else
      update public.admin_tasks t set title = next_task.title, notes = next_task.notes,
        category = next_task.category, status = next_task.status, date = next_task.date,
        "start" = next_task."start", "end" = next_task."end"
        where t.id = next_task.id and to_jsonb(t) = previous;
    end if;
  end if;
  if found then return true; end if;
  -- The save may already have succeeded before a lost network response.
  return (select to_jsonb(t) from public.admin_tasks t
    where t.id = coalesce(replacement->>'id', previous->>'id')::uuid)
    is not distinct from replacement;
end;
$$;
revoke execute on function public.change_admin_task(jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.change_admin_task(jsonb,jsonb) to service_role;
