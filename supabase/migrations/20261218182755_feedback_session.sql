alter table public.feedback_responses add column session_hash text;
create unique index feedback_once_per_session
  on public.feedback_responses (form_id, session_hash);

create function public.submit_session_feedback(p_form text, p_rating integer, p_message text, p_session text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if p_session is null or length(p_session) <> 64 then
    raise exception 'Missing session';
  end if;
  perform 1 from public.feedback_forms where id = p_form and not closed for share;
  if not found then return false; end if;
  insert into public.feedback_responses (form_id, rating, message, session_hash)
    values (p_form, p_rating, p_message, p_session)
    on conflict (form_id, session_hash) do nothing;
  return true;
end;
$$;
revoke all on function public.submit_session_feedback(text,integer,text,text) from public, anon, authenticated;
grant execute on function public.submit_session_feedback(text,integer,text,text) to service_role;
