-- Owner-run verification; all fixture data is rolled back.
begin;
-- Reuse registered identities without creating accounts or bypassing invitations.
create temporary table note_test_users on commit drop as select id,row_number() over(order by id) n from auth.users order by id limit 4;
do $$ begin
  if (select count(*) from note_test_users)<4 then raise exception 'TEST_REQUIRES_FOUR_REGISTERED_USERS'; end if;
  perform set_config('notes_test.actor1',(select id::text from note_test_users where n=1),true);
  perform set_config('notes_test.actor2',(select id::text from note_test_users where n=2),true);
  perform set_config('notes_test.actor3',(select id::text from note_test_users where n=3),true);
  perform set_config('notes_test.actor4',(select id::text from note_test_users where n=4),true);
end $$;
insert into public.campaigns(id,name,owner_user_id) values
('a35e91a5-27ef-4bcb-a56b-000000000011','Disposable player notes test',current_setting('notes_test.actor4')::uuid),
('a35e91a5-27ef-4bcb-a56b-000000000012','Disposable isolated campaign',current_setting('notes_test.actor3')::uuid);
insert into public.campaign_members(campaign_id,user_id,role) values
('a35e91a5-27ef-4bcb-a56b-000000000011',current_setting('notes_test.actor1')::uuid,'player'),
('a35e91a5-27ef-4bcb-a56b-000000000011',current_setting('notes_test.actor2')::uuid,'player'),
('a35e91a5-27ef-4bcb-a56b-000000000012',current_setting('notes_test.actor3')::uuid,'owner')
on conflict(campaign_id,user_id) do update set role=excluded.role;

set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('notes_test.actor1'),true);
insert into public.campaign_player_notes(id,campaign_id,title,content) values
('a35e91a5-27ef-4bcb-a56b-000000000021','a35e91a5-27ef-4bcb-a56b-000000000011','Primera sesión','Texto de prueba');
do $$ begin
  if not exists(select 1 from public.campaign_player_notes where id='a35e91a5-27ef-4bcb-a56b-000000000021' and revision=1 and created_by=auth.uid()) then raise exception 'Creation or server attribution failed'; end if;
  begin
    insert into public.campaign_player_notes(id,campaign_id,title,content) values(gen_random_uuid(),'a35e91a5-27ef-4bcb-a56b-000000000011','', 'text');
    raise exception 'Blank title was accepted';
  exception when check_violation then null; end;
  begin
    insert into public.campaign_player_notes(id,campaign_id,title,content) values(gen_random_uuid(),'a35e91a5-27ef-4bcb-a56b-000000000011','text',repeat('x',20001));
    raise exception 'Oversized content was accepted';
  exception when check_violation then null; end;
end $$;
select set_config('request.jwt.claim.sub',current_setting('notes_test.actor2'),true);
update public.campaign_player_notes set title='Editada por otro jugador',content='Edición compartida' where id='a35e91a5-27ef-4bcb-a56b-000000000021' and revision=1;
do $$ declare affected integer; begin
  if not exists(select 1 from public.campaign_player_notes where id='a35e91a5-27ef-4bcb-a56b-000000000021' and revision=2 and updated_by=auth.uid() and created_by=current_setting('notes_test.actor1')::uuid) then raise exception 'Cross-player edit or audit failed'; end if;
  update public.campaign_player_notes set content='Stale overwrite' where id='a35e91a5-27ef-4bcb-a56b-000000000021' and revision=1;
  get diagnostics affected=row_count;if affected<>0 then raise exception 'Stale overwrite accepted'; end if;
  begin
    update public.campaign_player_notes set revision=99 where id='a35e91a5-27ef-4bcb-a56b-000000000021';
    raise exception 'Client changed revision';
  exception when insufficient_privilege then null; end;
  begin
    update public.campaign_player_notes set campaign_id='a35e91a5-27ef-4bcb-a56b-000000000012' where id='a35e91a5-27ef-4bcb-a56b-000000000021';
    raise exception 'Client moved a note to another campaign';
  exception when insufficient_privilege then null; end;
  begin
    delete from public.campaign_player_notes where id='a35e91a5-27ef-4bcb-a56b-000000000021';
    raise exception 'Unexpected delete privilege';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub',current_setting('notes_test.actor3'),true);
do $$ declare affected integer; begin
  if exists(select 1 from public.campaign_player_notes) then raise exception 'Non-member read another campaign'; end if;
  update public.campaign_player_notes set content='Unauthorized edit' where id='a35e91a5-27ef-4bcb-a56b-000000000021';
  get diagnostics affected=row_count;if affected<>0 then raise exception 'Non-member edited note'; end if;
  begin
    insert into public.campaign_player_notes(id,campaign_id,title,content) values(gen_random_uuid(),'a35e91a5-27ef-4bcb-a56b-000000000011','Unauthorized','text');
    raise exception 'Non-member created note';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  if has_table_privilege('anon','public.campaign_player_notes','select') or has_any_column_privilege('anon','public.campaign_player_notes','insert') or has_any_column_privilege('anon','public.campaign_player_notes','update') then raise exception 'Anonymous privileges exposed'; end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='campaign_player_notes') then raise exception 'Realtime publication missing'; end if;
end $$;
rollback;
select 'campaign_player_notes: passed; fixtures rolled back' as verification;
