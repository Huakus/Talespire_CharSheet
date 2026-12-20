-- Keep the history readable; validate every new request, across client versions.
create function public.oracle_require_canalizer()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  -- Serialize submissions with relinquishing or transferring the same slot.
  perform 1
  from public.campaign_oracle_channel ch
  where ch.campaign_id=new.campaign_id
    and ch.holder_id is not null
    and ch.holder_until>clock_timestamp()
    and exists(select 1 from public.campaign_members m
      where m.campaign_id=ch.campaign_id and m.user_id=ch.holder_id)
  for share of ch;
  if not found then
    raise exception 'No hay un canalizador activo para esta campaña' using errcode='OR001';
  end if;
  return new;
end;
$$;
revoke all on function public.oracle_require_canalizer() from public,anon,authenticated;
create trigger oracle_require_canalizer
before insert on public.campaign_oracle_requests
for each row execute function public.oracle_require_canalizer();
