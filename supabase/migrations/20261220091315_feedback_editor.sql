-- Existing form IDs start at version zero and use the original definitions.
alter table public.feedback_forms
  add column draft jsonb,
  add column live jsonb,
  add column published boolean not null default false,
  add column revision integer not null default 0,
  add column live_version integer not null default 0;
update public.feedback_forms set published = true where id in ('example', 'birthday-2027');
grant insert on public.feedback_forms to service_role;

alter table public.feedback_responses
  alter column rating drop not null,
  add column form_version integer,
  add column answers jsonb;

create function public.submit_versioned_feedback(
  p_form text, p_version integer, p_session text, p_rating integer, p_answers jsonb
) returns text language plpgsql security invoker set search_path = '' as $$
declare
  current_form public.feedback_forms%rowtype;
begin
  if p_session is null or length(p_session) <> 64 or jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception 'Invalid response';
  end if;
  select * into current_form from public.feedback_forms where id = p_form for share;
  if not found or not current_form.published or current_form.closed then return 'closed'; end if;
  if current_form.live_version is distinct from p_version then return 'outdated'; end if;
  insert into public.feedback_responses (form_id, form_version, rating, message, answers, session_hash)
    values (p_form, p_version, p_rating, 'Structured feedback', p_answers, p_session)
    on conflict (form_id, session_hash) do nothing;
  return 'saved';
end;
$$;
revoke all on function public.submit_versioned_feedback(text,integer,text,integer,jsonb) from public, anon, authenticated;
grant execute on function public.submit_versioned_feedback(text,integer,text,integer,jsonb) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('feedback-images', 'feedback-images', false, 4194304, array['image/webp']);
