-- Let a guest seat that was joined but never finished be reclaimed.
-- A seat is stale when it is not the host seat (index 0), has no completed_at,
-- and was joined more than 30 minutes ago. Reclaiming rotates the token hash,
-- resets joined_at and drops any half-uploaded frame rows.
create or replace function claim_seat(p_code text, p_token_hash text)
returns int
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_session sessions%rowtype;
  v_index int;
begin
  select * into v_session from sessions where code = p_code for update;
  if not found or v_session.status <> 'open' or v_session.expires_at <= now() then
    return null;
  end if;

  select s.i into v_index
  from generate_series(0, v_session.seats - 1) as s (i)
  where not exists (
    select 1 from seats where session_id = v_session.id and seat_index = s.i
  )
  order by s.i
  limit 1;

  if v_index is not null then
    insert into seats (session_id, seat_index, token_hash)
    values (v_session.id, v_index, p_token_hash);
    return v_index;
  end if;

  select seat_index into v_index
  from seats
  where session_id = v_session.id
    and seat_index > 0
    and completed_at is null
    and joined_at < now() - interval '30 minutes'
  order by seat_index
  limit 1;

  if v_index is null then
    return null;
  end if;

  delete from frames where session_id = v_session.id and seat_index = v_index;
  update seats
  set token_hash = p_token_hash,
      joined_at = now(),
      display_name = null,
      city = null
  where session_id = v_session.id and seat_index = v_index;
  return v_index;
end;
$$;

revoke all on function claim_seat(text, text) from public, anon, authenticated;
grant execute on function claim_seat(text, text) to service_role;
