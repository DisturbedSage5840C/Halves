-- Halves: sessions, seats, frames, reports.
-- All access goes through Next.js API routes using the service-role key.
-- RLS is enabled everywhere with no anon or authenticated policies, so the
-- browser can never read or write these tables directly.

create table sessions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null check (code ~ '^[A-Za-z0-9_-]{8}$'),
  mode text not null check (mode in ('duo', 'trio')),
  seats int not null check (seats between 2 and 3),
  deck text not null default 'besties',
  look text not null default 'mono',
  audio text,
  song_title text check (char_length(song_title) <= 48),
  recipient_name text check (char_length(recipient_name) <= 40),
  status text not null default 'open' check (status in ('open', 'complete', 'expired')),
  kept boolean not null default false,
  event_id uuid,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  check ((mode = 'duo' and seats = 2) or (mode = 'trio' and seats = 3))
);

create table seats (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions (id) on delete cascade,
  seat_index int not null check (seat_index between 0 and 2),
  token_hash text not null,
  display_name text check (char_length(display_name) <= 40),
  city text check (char_length(city) <= 40),
  joined_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (session_id, seat_index)
);

create table frames (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions (id) on delete cascade,
  seat_index int not null check (seat_index between 0 and 2),
  pose_index int not null check (pose_index between 0 and 3),
  storage_path text not null,
  created_at timestamptz not null default now(),
  unique (session_id, seat_index, pose_index)
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions (id) on delete cascade,
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now()
);

create index sessions_expires_at_idx on sessions (expires_at);
create index frames_session_idx on frames (session_id);

alter table sessions enable row level security;
alter table seats enable row level security;
alter table frames enable row level security;
alter table reports enable row level security;

-- Atomically claims the lowest free seat. Locking the session row serialises
-- concurrent joins, so two guests can never receive the same seat index.
-- Returns the claimed seat index, or null when the session is full or closed.
create function claim_seat(p_code text, p_token_hash text)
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

  if v_index is null then
    return null;
  end if;

  insert into seats (session_id, seat_index, token_hash)
  values (v_session.id, v_index, p_token_hash);
  return v_index;
end;
$$;

revoke all on function claim_seat(text, text) from public, anon, authenticated;
grant execute on function claim_seat(text, text) to service_role;

-- Private bucket for frames: JPEG only, 600 KB cap. With no policies on
-- storage.objects, only the service role (via signed URLs) can reach it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('frames', 'frames', false, 614400, array['image/jpeg'])
on conflict (id) do nothing;
