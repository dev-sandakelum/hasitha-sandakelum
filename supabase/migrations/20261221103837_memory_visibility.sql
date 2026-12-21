alter table public.speaker_memories
  add column visibility text not null default 'normal'
  check (visibility in ('normal', 'hidden', 'deleting'));
