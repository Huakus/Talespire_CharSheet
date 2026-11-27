-- Shared player notes are independent of character state and private GM notes.
create table public.campaign_player_notes (
  id uuid primary key,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120 and title ~ '[^[:space:]]'),
  content text not null check (char_length(content) between 1 and 20000 and content ~ '[^[:space:]]'),
  revision integer not null default 1 check (revision > 0),
  created_by uuid not null default auth.uid(),
  updated_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Audit UUIDs intentionally survive account deletion; no client-supplied names.
create index campaign_player_notes_campaign_created_idx on public.campaign_player_notes(campaign_id,created_at desc,id);
alter table public.campaign_player_notes enable row level security;
revoke all on public.campaign_player_notes from public,anon,authenticated;
grant select on public.campaign_player_notes to authenticated;
grant insert(id,campaign_id,title,content) on public.campaign_player_notes to authenticated;
grant update(title,content) on public.campaign_player_notes to authenticated;

create policy campaign_player_notes_read on public.campaign_player_notes for select to authenticated
  using (public.is_campaign_member(campaign_id));
create policy campaign_player_notes_create on public.campaign_player_notes for insert to authenticated
  with check (public.is_campaign_member(campaign_id) and created_by=(select auth.uid()) and updated_by=(select auth.uid()));
create policy campaign_player_notes_edit on public.campaign_player_notes for update to authenticated
  using (public.is_campaign_member(campaign_id)) with check (public.is_campaign_member(campaign_id));

create function public.stamp_campaign_player_note_update() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null then raise exception using errcode='42501',message='AUTHENTICATION_REQUIRED'; end if;
  if new.id is distinct from old.id or new.campaign_id is distinct from old.campaign_id
    or new.created_by is distinct from old.created_by or new.created_at is distinct from old.created_at then
    raise exception using errcode='42501',message='PLAYER_NOTE_IDENTITY_IMMUTABLE';
  end if;
  new.revision:=old.revision+1;
  new.updated_by:=auth.uid();
  new.updated_at:=clock_timestamp();
  return new;
end;
$$;
revoke all on function public.stamp_campaign_player_note_update() from public,anon,authenticated;
create trigger campaign_player_notes_stamp before update on public.campaign_player_notes
for each row execute function public.stamp_campaign_player_note_update();

do $$ begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime')
    and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='campaign_player_notes') then
    alter publication supabase_realtime add table public.campaign_player_notes;
  end if;
end $$;
