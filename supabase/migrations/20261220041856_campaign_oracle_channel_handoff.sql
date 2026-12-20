
-- Existing requests retain their original audience. Only opt-in v2 requests travel with the channel.
alter table public.campaign_oracle_requests
  add column routed boolean not null default false,
  add column worker_id uuid,
  add column worker_client uuid,
  add column rejected_at timestamptz;
alter policy oracle_requests_read on public.campaign_oracle_requests using (
  public.is_campaign_member(campaign_id) and
  (requester_id=(select auth.uid()) or (not routed and exists (
    select 1 from public.campaigns c where c.id=campaign_oracle_requests.campaign_id and c.owner_user_id=(select auth.uid())
  )))
);
alter policy oracle_requests_owner_update on public.campaign_oracle_requests
using (not routed and public.is_campaign_member(campaign_id) and exists (
  select 1 from public.campaigns c where c.id=campaign_oracle_requests.campaign_id and c.owner_user_id=(select auth.uid())
)) with check (not routed and public.is_campaign_member(campaign_id) and exists (
  select 1 from public.campaigns c where c.id=campaign_oracle_requests.campaign_id and c.owner_user_id=(select auth.uid())
));

create table public.campaign_oracle_channel (
  campaign_id uuid primary key references public.campaigns(id) on delete cascade,
  holder_id uuid, holder_client uuid, holder_label text, holder_until timestamptz,
  candidate_id uuid, candidate_client uuid, candidate_token uuid, candidate_label text, candidate_until timestamptz
);
alter table public.campaign_oracle_channel enable row level security;
revoke all on public.campaign_oracle_channel from public, anon, authenticated;

create function public.oracle_channel(p_campaign uuid,p_client uuid,p_action text,p_label text default null,p_candidate uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  who uuid := auth.uid();
  s public.campaign_oracle_channel;
  t timestamptz := clock_timestamp();
  lease interval := interval '2 minutes';
  mine boolean;
  active boolean;
  pending boolean;
begin
  if who is null or p_client is null or not coalesce(public.is_campaign_member(p_campaign),false) then
    raise exception 'Acceso al Oráculo no autorizado' using errcode='42501';
  end if;
  -- Campaign-scoped row lock serializes acquisitions, handoffs, and claims.
  if p_action='start' then
    insert into public.campaign_oracle_channel(campaign_id) values(p_campaign) on conflict do nothing;
  end if;
  select * into s from public.campaign_oracle_channel where campaign_id=p_campaign for update;
  active := coalesce(s.holder_until>t and s.holder_id is not null,false);
  mine := active and s.holder_id=who and s.holder_client=p_client;
  pending := coalesce(active and s.candidate_until>t and s.candidate_id is not null,false);
  if p_action='start' then
    if p_label is null or char_length(btrim(p_label)) not between 1 and 80 then
      raise exception 'Indicá un nombre de hasta 80 caracteres';
    end if;
    if not active then
      update public.campaign_oracle_channel set holder_id=who,holder_client=p_client,holder_label=btrim(p_label),holder_until=t+lease,
        candidate_id=null,candidate_client=null,candidate_token=null,candidate_label=null,candidate_until=null
        where campaign_id=p_campaign;
    elsif not mine and not pending then
      update public.campaign_oracle_channel set candidate_id=who,candidate_client=p_client,candidate_token=gen_random_uuid(),candidate_label=btrim(p_label),candidate_until=t+lease
        where campaign_id=p_campaign;
    end if;
  elsif p_action='heartbeat' then
    if mine then
      update public.campaign_oracle_channel set holder_until=t+lease where campaign_id=p_campaign;
    elsif pending and s.candidate_id=who and s.candidate_client=p_client then
      update public.campaign_oracle_channel set candidate_until=t+lease where campaign_id=p_campaign;
    end if;
  elsif p_action='transfer' then
    if mine and pending and s.candidate_token=p_candidate and exists (select 1 from public.campaign_members m where m.campaign_id=p_campaign and m.user_id=s.candidate_id) then
      update public.campaign_oracle_channel set holder_id=candidate_id,holder_client=candidate_client,holder_label=candidate_label,
        holder_until=t+lease,candidate_id=null,candidate_client=null,candidate_token=null,candidate_label=null,candidate_until=null where campaign_id=p_campaign;
    end if;
  elsif p_action='decline' then
    if (mine and pending and s.candidate_token=p_candidate) or (pending and s.candidate_id=who and s.candidate_client=p_client) then
      update public.campaign_oracle_channel set candidate_id=null,candidate_client=null,candidate_token=null,candidate_label=null,candidate_until=null where campaign_id=p_campaign;
    end if;
  elsif p_action='stop' then
    if mine then
      update public.campaign_oracle_channel set holder_id=null,holder_client=null,holder_label=null,holder_until=null,
        candidate_id=null,candidate_client=null,candidate_token=null,candidate_label=null,candidate_until=null where campaign_id=p_campaign;
    end if;
  elsif p_action is distinct from 'status' then
    raise exception 'Acción no reconocida';
  end if;
  select * into s from public.campaign_oracle_channel where campaign_id=p_campaign;
  active := coalesce(s.holder_until>t and s.holder_id is not null,false);
  mine := coalesce(active and s.holder_id=who and s.holder_client=p_client,false);
  pending := coalesce(active and s.candidate_until>t and s.candidate_id is not null,false);
  return jsonb_build_object('active',active,'mine',mine,'name',case when active then s.holder_label end,
    'waiting',coalesce(pending and s.candidate_id=who and s.candidate_client=p_client,false),
    'incoming',case when mine and pending then s.candidate_label end,
    'incomingToken',case when mine and pending then s.candidate_token end);
end;
$$;

create function public.oracle_routed_requests(p_campaign uuid,p_client uuid,p_action text,
  p_request uuid default null,p_token uuid default null,p_label text default null,p_question text default null,
  p_answer text default null,p_sources jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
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
  if p_action in ('claim','reject') then
    perform 1 from public.campaign_oracle_channel where campaign_id=p_campaign for update;
  end if;
  select exists(select 1 from public.campaign_oracle_channel where campaign_id=p_campaign
    and holder_id=who and holder_client=p_client and holder_until>clock_timestamp()) into mine;
  if p_action='list' then
    with visible as (
      select id, requester_label, question, case when rejected_at is not null then 'rejected' else status end as status,
        answer,sources,created_at,claimed_at, false as inbox
      from public.campaign_oracle_requests where campaign_id=p_campaign and requester_id=who
      order by created_at desc limit 30
    ), inbox as (
      select id, requester_label, question, case when rejected_at is not null then 'rejected' else status end as status,
        answer,sources,created_at,claimed_at, true as inbox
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
  elsif p_action='claim' and mine and p_token is not null then
    update public.campaign_oracle_requests set status='working',claim_token=p_token,claimed_at=t,worker_id=who,worker_client=p_client
      where campaign_id=p_campaign and id=p_request and routed and rejected_at is null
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
  return to_jsonb(changed=1);
end;
$$;

revoke all on function public.oracle_channel(uuid,uuid,text,text,uuid),
  public.oracle_routed_requests(uuid,uuid,text,uuid,uuid,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.oracle_channel(uuid,uuid,text,text,uuid),
  public.oracle_routed_requests(uuid,uuid,text,uuid,uuid,text,text,text,jsonb) to authenticated;
