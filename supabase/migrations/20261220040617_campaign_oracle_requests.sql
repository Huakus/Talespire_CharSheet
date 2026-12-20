create table public.campaign_oracle_requests (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  requester_id uuid not null default auth.uid(),
  requester_label text not null check (char_length(btrim(requester_label)) between 1 and 80),
  question text not null check (char_length(btrim(question)) between 1 and 600),
  status text not null default 'pending' check (status in ('pending','working','answered')),
  claim_token uuid,
  claimed_at timestamptz,
  answer text,
  sources jsonb not null default '[]'::jsonb check (jsonb_typeof(sources) = 'array' and octet_length(sources::text) <= 12000),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  check (
    (status='pending' and claim_token is null and claimed_at is null and answer is null and answered_at is null)
    or (status='working' and claim_token is not null and claimed_at is not null and answer is null and answered_at is null)
    or (status='answered' and claim_token is null and claimed_at is not null and answer is not null and char_length(btrim(answer)) between 1 and 5000 and answered_at is not null)
  )
);
create index campaign_oracle_requester_recent_idx on public.campaign_oracle_requests(campaign_id,requester_id,created_at desc);
create index campaign_oracle_inbox_idx on public.campaign_oracle_requests(campaign_id,status,created_at desc);
alter table public.campaign_oracle_requests enable row level security;
revoke all on public.campaign_oracle_requests from public, anon, authenticated;
grant select (id,campaign_id,requester_id,requester_label,question,status,claimed_at,answer,sources,created_at,answered_at) on public.campaign_oracle_requests to authenticated;
grant insert (campaign_id,requester_label,question) on public.campaign_oracle_requests to authenticated;
grant select (claim_token), update (status,claim_token,claimed_at,answer,sources,answered_at) on public.campaign_oracle_requests to authenticated;

create policy oracle_requests_read on public.campaign_oracle_requests for select to authenticated using (
  public.is_campaign_member(campaign_id)
  and (requester_id=(select auth.uid()) or exists (select 1 from public.campaigns c where c.id=campaign_oracle_requests.campaign_id and c.owner_user_id=(select auth.uid())))
);
create policy oracle_requests_insert on public.campaign_oracle_requests for insert to authenticated with check (
  requester_id=(select auth.uid()) and public.is_campaign_member(campaign_id) and status='pending'
);
create policy oracle_requests_owner_update on public.campaign_oracle_requests for update to authenticated using (
  public.is_campaign_member(campaign_id)
  and exists (select 1 from public.campaigns c where c.id=campaign_oracle_requests.campaign_id and c.owner_user_id=(select auth.uid()))
) with check (
  public.is_campaign_member(campaign_id)
  and exists (select 1 from public.campaigns c where c.id=campaign_oracle_requests.campaign_id and c.owner_user_id=(select auth.uid()))
);
create function public.oracle_claim(p_campaign uuid,p_request uuid,p_token uuid)
returns boolean language sql security invoker set search_path='' as $$
  with changed as (
    update public.campaign_oracle_requests set status='working', claim_token=p_token, claimed_at=now()
    where campaign_id=p_campaign and id=p_request and p_token is not null
      and (status='pending' or (status='working' and claimed_at < now()-interval '6 minutes'))
    returning id
  ) select exists(select 1 from changed)
$$;
create function public.oracle_finish(p_campaign uuid,p_request uuid,p_token uuid,p_answer text,p_sources jsonb)
returns boolean language sql security invoker set search_path='' as $$
  with changed as (
    update public.campaign_oracle_requests
    set status='answered', claim_token=null, answer=p_answer, sources=p_sources, answered_at=now()
    where campaign_id=p_campaign and id=p_request and status='working' and claim_token=p_token
    returning id
  ) select exists(select 1 from changed)
$$;
create function public.oracle_release(p_campaign uuid,p_request uuid,p_token uuid)
returns boolean language sql security invoker set search_path='' as $$
  with changed as (
    update public.campaign_oracle_requests set status='pending', claim_token=null, claimed_at=null
    where campaign_id=p_campaign and id=p_request and status='working' and claim_token=p_token
    returning id
  ) select exists(select 1 from changed)
$$;
revoke all on function public.oracle_claim(uuid,uuid,uuid),public.oracle_finish(uuid,uuid,uuid,text,jsonb),public.oracle_release(uuid,uuid,uuid) from public, anon;
grant execute on function public.oracle_claim(uuid,uuid,uuid),public.oracle_finish(uuid,uuid,uuid,text,jsonb),public.oracle_release(uuid,uuid,uuid) to authenticated;
