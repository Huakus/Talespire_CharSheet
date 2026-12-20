-- New submissions explicitly enter the campaign history once answered.
alter table public.campaign_oracle_requests
  add column share_on_answer boolean not null default false;
create index campaign_oracle_shared_recent_idx
  on public.campaign_oracle_requests(campaign_id,answered_at desc,id desc)
  where share_on_answer and status='answered' and answered_at is not null;

create function public.oracle_ask_shared(p_campaign uuid,p_label text,p_question text)
returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid();
begin
  if who is null or not coalesce(public.is_campaign_member(p_campaign),false) then
    raise exception 'Acceso al Oráculo no autorizado' using errcode='42501';
  end if;
  insert into public.campaign_oracle_requests(campaign_id,requester_id,requester_label,question,routed,share_on_answer)
    values(p_campaign,who,btrim(p_label),btrim(p_question),true,true);
end;
$$;

create function public.oracle_shared_history(p_campaign uuid,p_before timestamptz default null,p_before_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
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
    select id,requester_label,question,answer,sources,answered_at
    from public.campaign_oracle_requests
    where campaign_id=p_campaign and share_on_answer and status='answered' and answered_at is not null
      and (p_before is null or (answered_at,id)<(p_before,p_before_id))
    order by answered_at desc,id desc limit 26
  ) q;
  return result;
end;
$$;
revoke all on function public.oracle_ask_shared(uuid,text,text),
  public.oracle_shared_history(uuid,timestamptz,uuid) from public, anon, authenticated;
grant execute on function public.oracle_ask_shared(uuid,text,text),
  public.oracle_shared_history(uuid,timestamptz,uuid) to authenticated;
