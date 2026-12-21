create table public.speaker_memories (
  id uuid primary key,
  caption text not null default '' check (char_length(caption) <= 240),
  created_at timestamptz not null default now(),
  published_at timestamptz,
  featured_at timestamptz,
  check (published_at is null or btrim(caption) <> ''),
  check (featured_at is null or published_at is not null)
);

alter table public.speaker_memories enable row level security;
revoke all on public.speaker_memories from public, anon, authenticated;
grant select, insert, update, delete on public.speaker_memories to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('speaker-memories', 'speaker-memories', false, 4194304, array['image/webp']);
