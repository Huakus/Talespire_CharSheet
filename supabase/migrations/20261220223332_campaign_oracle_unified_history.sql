-- The campaign owns the history; the active holder moderates it.
alter table public.campaign_oracle_requests add column archived_at timestamptz, add column deleted_at timestamptz;
create index campaign_oracle_history_recent_idx on public.campaign_oracle_requests(campaign_id,created_at desc,id desc) where deleted_at is null;
CREATE OR REPLACE FUNCTION public.oracle_routed_requests(p_campaign uuid, p_client uuid, p_action text, p_request uuid DEFAULT NULL::uuid, p_token uuid DEFAULT NULL::uuid, p_label text DEFAULT NULL::text, p_question text DEFAULT NULL::text, p_answer text DEFAULT NULL::text, p_sources jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  who uuid := auth.uid();
  mine boolean;
  t timestamptz := clock_timestamp();
  changed integer;
  result jsonb;
begin
  if who is null or p_client is null or not coalesce(public.is_campaign_member(p_campaign),false) then
    raise exception 'Acceso al Oraculo no autorizado' using errcode='42501';
  end if;
  if p_action in ('claim','claim_with_context','reject','edit','archive','delete') then
    perform 1 from public.campaign_oracle_channel where campaign_id=p_campaign for update;
  end if;
  select exists(select 1 from public.campaign_oracle_channel where campaign_id=p_campaign
    and holder_id=who and holder_client=p_client and holder_until>clock_timestamp()) into mine;
  if p_action='list' then
    select coalesce(jsonb_agg(to_jsonb(q) order by created_at desc),'[]'::jsonb) into result from (
      select id,requester_label,question,case when rejected_at is not null then 'rejected' else status end as status,
        answer,sources,created_at,claimed_at,reply_to,true as inbox
      from public.campaign_oracle_requests
      where campaign_id=p_campaign and archived_at is null and deleted_at is null
        and ((mine and rejected_at is null and (status='pending' or (status='working' and claimed_at<t-interval '6 minutes')))
        or (worker_id=who and worker_client=p_client))
      order by (rejected_at is null and status in ('pending','working')) desc,created_at desc limit 60
    ) q;
    return result;
  elsif p_action in ('edit','archive','delete') and mine then
    if p_action='edit' then
      if p_question is null or char_length(btrim(p_question)) not between 1 and 600 then return 'false'::jsonb; end if;
      update public.campaign_oracle_requests set question=btrim(p_question)
      where campaign_id=p_campaign and id=p_request and deleted_at is null and archived_at is null and rejected_at is null and status='pending';
    elsif p_action='archive' then
      update public.campaign_oracle_requests set archived_at=t
      where campaign_id=p_campaign and id=p_request and deleted_at is null and archived_at is null and status<>'working';
    else
      update public.campaign_oracle_requests r set deleted_at=t
      where campaign_id=p_campaign and id=p_request and deleted_at is null and status<>'working'
        and not exists (select 1 from public.campaign_oracle_requests c where c.reply_to=r.id and c.deleted_at is null
          and c.archived_at is null and c.rejected_at is null and c.status in ('pending','working'));
    end if;
  elsif p_action='ask' then
    insert into public.campaign_oracle_requests(campaign_id,requester_id,requester_label,question)
      values(p_campaign,who,btrim(p_label),btrim(p_question));
    return 'true'::jsonb;
  elsif p_action in ('claim','claim_with_context') and mine and p_token is not null then
    update public.campaign_oracle_requests set status='working',claim_token=p_token,claimed_at=t,worker_id=who,worker_client=p_client
      where campaign_id=p_campaign and id=p_request and archived_at is null and deleted_at is null and rejected_at is null
        and (reply_to is null or p_action='claim_with_context')
        and (status='pending' or (status='working' and claimed_at<t-interval '6 minutes'));
  elsif p_action='reject' and mine then
    update public.campaign_oracle_requests set rejected_at=t,worker_id=who,worker_client=p_client
      where campaign_id=p_campaign and id=p_request and archived_at is null and deleted_at is null and rejected_at is null and status='pending';
  elsif p_action='finish' then
    -- A handoff only changes new claims; a previous canalizer can finish their own claim.
    if p_sources is null or jsonb_typeof(p_sources)<>'array' or jsonb_array_length(p_sources)>12 then return 'false'::jsonb; end if;
    if exists(select 1 from jsonb_array_elements(p_sources) s where jsonb_typeof(s)<>'object'
      or jsonb_typeof(s->'title') is distinct from 'string' or length(s->>'title')>300
      or coalesce(jsonb_typeof(s->'chapterNumber'),'') not in ('null','number')
      or (jsonb_typeof(s->'chapterNumber')='number' and (s->>'chapterNumber') !~ '^[1-9][0-9]{0,8}$')) then return 'false'::jsonb; end if;
    update public.campaign_oracle_requests set status='answered',claim_token=null,answer=p_answer,sources=p_sources,answered_at=t
      where campaign_id=p_campaign and id=p_request and archived_at is null and deleted_at is null and status='working'
        and worker_id=who and worker_client=p_client and claim_token=p_token;
  elsif p_action='release' then
    update public.campaign_oracle_requests set status='pending',claim_token=null,claimed_at=null,worker_id=null,worker_client=null
      where campaign_id=p_campaign and id=p_request and archived_at is null and deleted_at is null and status='working'
        and worker_id=who and worker_client=p_client and claim_token=p_token;
  else
    return 'false'::jsonb;
  end if;
  get diagnostics changed = row_count;
  if p_action='claim_with_context' and changed=1 then
    select case when p.id is null then null else jsonb_build_object('question',p.question,'answer',p.answer) end into result
      from public.campaign_oracle_requests r left join public.campaign_oracle_requests p
        on p.id=r.reply_to and p.campaign_id=r.campaign_id and p.deleted_at is null and p.status='answered'
      where r.campaign_id=p_campaign and r.id=p_request;
    return jsonb_build_object('claimed',true,'prior',result,'question',(select r.question from public.campaign_oracle_requests r where r.id=p_request and r.campaign_id=p_campaign));
  end if;
  return to_jsonb(changed=1);
end;
$function$;

create or replace function public.oracle_ask_shared(p_campaign uuid,p_label text,p_question text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not coalesce(public.is_campaign_member(p_campaign),false) then raise exception 'Acceso al Oraculo no autorizado' using errcode='42501'; end if;
  insert into public.campaign_oracle_requests(campaign_id,requester_id,requester_label,question)
  values(p_campaign,auth.uid(),btrim(p_label),btrim(p_question));
end; $$;
create or replace function public.oracle_ask_followup(p_campaign uuid,p_parent uuid,p_label text,p_question text)
returns void language plpgsql security definer set search_path='' as $$
declare parent uuid;
begin
  if auth.uid() is null or not coalesce(public.is_campaign_member(p_campaign),false) then raise exception 'Acceso al Oraculo no autorizado' using errcode='42501'; end if;
  -- Match moderation lock order: channel, then original request.
  perform 1 from public.campaign_oracle_channel where campaign_id=p_campaign for share;
  select id into parent from public.campaign_oracle_requests
    where id=p_parent and campaign_id=p_campaign and deleted_at is null and archived_at is null and status='answered' for share;
  if parent is null then raise exception 'La respuesta original no esta disponible' using errcode='22023'; end if;
  insert into public.campaign_oracle_requests(campaign_id,requester_id,requester_label,question,reply_to)
  values(p_campaign,auth.uid(),btrim(p_label),btrim(p_question),parent);
end; $$;
create or replace function public.oracle_shared_history(p_campaign uuid,p_before timestamptz default null,p_before_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if auth.uid() is null or not coalesce(public.is_campaign_member(p_campaign),false) then raise exception 'Acceso al historial no autorizado' using errcode='42501'; end if;
  if (p_before is null) <> (p_before_id is null) then raise exception 'Cursor incompleto' using errcode='22023'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(q) order by answered_at desc,id desc),'[]') from (
    select r.id,r.requester_label,r.question,r.answer,r.sources,r.answered_at,r.reply_to,p.question as prior_question
      from public.campaign_oracle_requests r left join public.campaign_oracle_requests p
        on p.id=r.reply_to and p.campaign_id=r.campaign_id and p.deleted_at is null
      where r.campaign_id=p_campaign and r.deleted_at is null and r.archived_at is null and r.status='answered'
        and (p_before is null or (r.answered_at,r.id)<(p_before,p_before_id))
      order by r.answered_at desc,r.id desc limit 26
  ) q);
end; $$;
create function public.oracle_campaign_history(p_campaign uuid,p_before timestamptz default null,p_before_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if auth.uid() is null or not coalesce(public.is_campaign_member(p_campaign),false) then raise exception 'Acceso al historial no autorizado' using errcode='42501'; end if;
  if (p_before is null) <> (p_before_id is null) then raise exception 'Cursor incompleto' using errcode='22023'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(q) order by created_at desc,id desc),'[]') from (
    select r.id,r.requester_label,r.question,r.answer,r.sources,r.answered_at,r.created_at,r.claimed_at,r.archived_at,
      case when r.rejected_at is not null then 'rejected' else r.status end as status,r.reply_to,p.question as prior_question
      from public.campaign_oracle_requests r left join public.campaign_oracle_requests p
        on p.id=r.reply_to and p.campaign_id=r.campaign_id and p.deleted_at is null
      where r.campaign_id=p_campaign and r.deleted_at is null
        and (p_before is null or (r.created_at,r.id)<(p_before,p_before_id))
      order by r.created_at desc,r.id desc limit 26
  ) q);
end; $$;
revoke all on function public.oracle_campaign_history(uuid,timestamptz,uuid) from public,anon,authenticated;
grant execute on function public.oracle_campaign_history(uuid,timestamptz,uuid) to authenticated;
-- Retire unused per-user clients and direct claim access; all writes use guarded commands.
drop function public.oracle_claim(uuid,uuid,uuid),public.oracle_finish(uuid,uuid,uuid,text,jsonb),public.oracle_release(uuid,uuid,uuid);
drop policy oracle_requests_owner_update on public.campaign_oracle_requests;
drop policy oracle_requests_read on public.campaign_oracle_requests;
drop policy oracle_requests_insert on public.campaign_oracle_requests;
revoke select (id,campaign_id,requester_id,requester_label,question,status,claimed_at,answer,sources,created_at,answered_at,claim_token),
  insert (campaign_id,requester_label,question),update (status,claim_token,claimed_at,answer,sources,answered_at)
  on public.campaign_oracle_requests from authenticated;
drop index public.campaign_oracle_requester_recent_idx,public.campaign_oracle_shared_recent_idx;
alter table public.campaign_oracle_requests drop column share_on_answer,drop column routed;

