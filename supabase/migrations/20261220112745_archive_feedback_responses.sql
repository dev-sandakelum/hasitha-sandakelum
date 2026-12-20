alter table public.feedback_responses add column archived boolean not null default false;
grant update (archived) on public.feedback_responses to service_role;
create index feedback_by_archive on public.feedback_responses (form_id, archived, id desc);
