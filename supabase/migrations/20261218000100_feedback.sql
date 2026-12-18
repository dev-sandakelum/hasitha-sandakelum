create table public.feedback_forms (
  id text primary key,
  closed boolean not null default false
);
insert into public.feedback_forms (id) values ('example'), ('birthday-2027');

create table public.feedback_responses (
  id bigint generated always as identity primary key,
  form_id text not null references public.feedback_forms(id),
  rating integer not null check (rating between 1 and 5),
  message text not null check (length(trim(message)) between 1 and 10000),
  received_at timestamptz not null default now()
);
create index feedback_by_form on public.feedback_responses (form_id, id desc);

alter table public.feedback_forms enable row level security;
alter table public.feedback_responses enable row level security;
revoke all on public.feedback_forms, public.feedback_responses from public, anon, authenticated;
grant select, update on public.feedback_forms to service_role;
grant select, insert on public.feedback_responses to service_role;
grant usage on sequence public.feedback_responses_id_seq to service_role;

-- Serialize submissions with the owner's close/reopen operation.
create function public.submit_feedback(p_form text, p_rating integer, p_message text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.feedback_forms where id = p_form and not closed for share;
  if not found then return false; end if;
  insert into public.feedback_responses (form_id, rating, message)
    values (p_form, p_rating, p_message);
  return true;
end;
$$;
revoke all on function public.submit_feedback(text,integer,text) from public, anon, authenticated;
grant execute on function public.submit_feedback(text,integer,text) to service_role;
