
alter table public.campaign_oracle_requests
  add column reply_to uuid references public.campaign_oracle_requests(id) on delete set null;
create index campaign_oracle_reply_idx on public.campaign_oracle_requests(reply_to) where reply_to is not null;
create function public.oracle_ask_followup(p_campaign uuid,p_parent uuid,p_label text,p_question text)
returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid();
begin
  if who is null or not coalesce(public.is_campaign_member(p_campaign),false) then
    raise exception 'Acceso al Oráculo no autorizado' using errcode='42501';
  end if;
  insert into public.campaign_oracle_requests(campaign_id,requester_id,requester_label,question,routed,share_on_answer,reply_to)
    select p_campaign,who,btrim(p_label),btrim(p_question),true,true,p.id
    from public.campaign_oracle_requests p
    where p.id=p_parent and p.campaign_id=p_campaign and p.share_on_answer and p.status='answered';
  if not found then
    raise exception 'La respuesta original no es parte del historial de esta campaña' using errcode='22023';
  end if;
end;
$$;
revoke all on function public.oracle_ask_followup(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.oracle_ask_followup(uuid,uuid,text,text) to authenticated;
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
    raise exception 'Acceso al Oráculo no autorizado' using errcode='42501';
  end if;
  if p_action in ('claim','claim_with_context','reject') then
    perform 1 from public.campaign_oracle_channel where campaign_id=p_campaign for update;
  end if;
  select exists(select 1 from public.campaign_oracle_channel where campaign_id=p_campaign
    and holder_id=who and holder_client=p_client and holder_until>clock_timestamp()) into mine;
  if p_action='list' then
    with visible as (
      select id, requester_label, question, case when rejected_at is not null then 'rejected' else status end as status,
        answer,sources,created_at,claimed_at,reply_to, false as inbox
      from public.campaign_oracle_requests where campaign_id=p_campaign and requester_id=who
      order by created_at desc limit 30
    ), inbox as (
      select id, requester_label, question, case when rejected_at is not null then 'rejected' else status end as status,
        answer,sources,created_at,claimed_at,reply_to, true as inbox
      from public.campaign_oracle_requests where campaign_id=p_campaign and routed and (
        (mine and rejected_at is null and (status='pending' or (status='working' and claimed_at<t-interval '6 minutes'))) or
        (worker_id=who and worker_client=p_client)
      )
      order by (rejected_at is null and status in ('pending','working')) desc, created_at desc limit 60
    )
    select coalesce(jsonb_agg(to_jsonb(q) order by created_at desc),'[]'::jsonb) into result
      from (select * from visible union all select * from inbox) q;
    return result;
  elsif p_action='ask' then
    insert into public.campaign_oracle_requests(campaign_id,requester_id,requester_label,question,routed)
      values(p_campaign,who,btrim(p_label),btrim(p_question),true);
    return 'true'::jsonb;
  elsif p_action in ('claim','claim_with_context') and mine and p_token is not null then
    update public.campaign_oracle_requests set status='working',claim_token=p_token,claimed_at=t,worker_id=who,worker_client=p_client
      where campaign_id=p_campaign and id=p_request and routed and rejected_at is null
        and (reply_to is null or p_action='claim_with_context')
        and (status='pending' or (status='working' and claimed_at<t-interval '6 minutes'));
  elsif p_action='reject' and mine then
    update public.campaign_oracle_requests set rejected_at=t,worker_id=who,worker_client=p_client
      where campaign_id=p_campaign and id=p_request and routed and rejected_at is null and status='pending';
  elsif p_action='finish' then
    -- A handoff only changes new claims; a previous canalizer can finish their own claim.
    if p_sources is null or jsonb_typeof(p_sources)<>'array' or jsonb_array_length(p_sources)>12 then return 'false'::jsonb; end if;
    if exists(select 1 from jsonb_array_elements(p_sources) s where jsonb_typeof(s)<>'object'
      or jsonb_typeof(s->'title') is distinct from 'string' or length(s->>'title')>300
      or coalesce(jsonb_typeof(s->'chapterNumber'),'') not in ('null','number')
      or (jsonb_typeof(s->'chapterNumber')='number' and (s->>'chapterNumber') !~ '^[1-9][0-9]{0,8}$')) then return 'false'::jsonb; end if;
    update public.campaign_oracle_requests set status='answered',claim_token=null,answer=p_answer,sources=p_sources,answered_at=t
      where campaign_id=p_campaign and id=p_request and routed and status='working'
        and worker_id=who and worker_client=p_client and claim_token=p_token;
  elsif p_action='release' then
    update public.campaign_oracle_requests set status='pending',claim_token=null,claimed_at=null,worker_id=null,worker_client=null
      where campaign_id=p_campaign and id=p_request and routed and status='working'
        and worker_id=who and worker_client=p_client and claim_token=p_token;
  else
    return 'false'::jsonb;
  end if;
  get diagnostics changed = row_count;
  if p_action='claim_with_context' and changed=1 then
    select case when p.id is null then null else jsonb_build_object('question',p.question,'answer',p.answer) end into result
      from public.campaign_oracle_requests r left join public.campaign_oracle_requests p
        on p.id=r.reply_to and p.campaign_id=r.campaign_id and p.share_on_answer and p.status='answered'
      where r.campaign_id=p_campaign and r.id=p_request;
    return jsonb_build_object('claimed',true,'prior',result);
  end if;
  return to_jsonb(changed=1);
end;
$function$;
CREATE OR REPLACE FUNCTION public.oracle_shared_history(p_campaign uuid, p_before timestamp with time zone DEFAULT NULL::timestamp with time zone, p_before_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb;
begin
  if auth.uid() is null or not coalesce(public.is_campaign_member(p_campaign),false) then
    raise exception 'Acceso al historial no autorizado' using errcode='42501';
  end if;
  if (p_before is null) <> (p_before_id is null) then
    raise exception 'Cursor de historial incompleto' using errcode='22023';
  end if;
  select coalesce(jsonb_agg(to_jsonb(q) order by answered_at desc,id desc),'[]'::jsonb) into result
  from (
    select r.id,r.requester_label,r.question,r.answer,r.sources,r.answered_at,r.reply_to,
      (select p.question from public.campaign_oracle_requests p where p.id=r.reply_to
        and p.campaign_id=r.campaign_id and p.share_on_answer and p.status='answered') as prior_question
    from public.campaign_oracle_requests r
    where r.campaign_id=p_campaign and r.share_on_answer and r.status='answered' and r.answered_at is not null
      and (p_before is null or (r.answered_at,r.id)<(p_before,p_before_id))
    order by r.answered_at desc,r.id desc limit 26
  ) q;
  return result;
end;
$function$;
