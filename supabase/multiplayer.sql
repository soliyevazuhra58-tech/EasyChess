-- EASY CHESS Phase 6: run after supabase/schema.sql in the Supabase SQL Editor.
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  white_player_id uuid not null references auth.users(id) on delete cascade,
  black_player_id uuid references auth.users(id) on delete set null,
  status text not null default 'waiting' check (status in ('waiting', 'active', 'finished', 'abandoned')),
  fen text not null default 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  pgn text not null default '',
  turn text not null default 'w' check (turn in ('w', 'b')),
  last_move jsonb,
  time_control_seconds integer not null default 600 check (time_control_seconds between 60 and 7200),
  white_time_ms bigint not null default 600000 check (white_time_ms >= 0),
  black_time_ms bigint not null default 600000 check (black_time_ms >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint games_players_distinct check (black_player_id is null or black_player_id <> white_player_id)
);

create index if not exists games_waiting_created_idx on public.games(status, created_at) where status = 'waiting';
create index if not exists games_white_player_idx on public.games(white_player_id);
create index if not exists games_black_player_idx on public.games(black_player_id);

alter table public.games enable row level security;
grant select on public.games to authenticated;
grant update (fen, pgn, turn, status, last_move, white_time_ms, black_time_ms, updated_at) on public.games to authenticated;

drop policy if exists "Players can read their own games" on public.games;
create policy "Players can read their own games"
on public.games for select to authenticated
using ((select auth.uid()) = white_player_id or (select auth.uid()) = black_player_id);

drop policy if exists "The player whose turn it is can update a game" on public.games;
create policy "The player whose turn it is can update a game"
on public.games for update to authenticated
using (
  status = 'active'
  and (select auth.uid()) = case when turn = 'w' then white_player_id else black_player_id end
)
with check (
  status in ('active', 'finished')
  and ((select auth.uid()) = white_player_id or (select auth.uid()) = black_player_id)
);

create or replace function public.create_chess_room(p_time_control_seconds integer default 600)
returns public.games
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_game public.games;
  v_code text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_time_control_seconds < 60 or p_time_control_seconds > 7200 then
    raise exception 'Invalid time control';
  end if;

  loop
    v_code := upper(substr(encode(extensions.gen_random_bytes(8), 'hex'), 1, 6));
    exit when not exists (select 1 from public.games where invite_code = v_code);
  end loop;

  insert into public.games (invite_code, white_player_id, time_control_seconds, white_time_ms, black_time_ms)
  values (v_code, auth.uid(), p_time_control_seconds, p_time_control_seconds * 1000, p_time_control_seconds * 1000)
  returning * into v_game;
  return v_game;
end;
$$;

create or replace function public.join_chess_room(p_invite_code text)
returns public.games
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_game public.games;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_game
  from public.games
  where invite_code = upper(trim(p_invite_code))
  for update;

  if not found then
    raise exception 'Room not found';
  end if;
  if v_game.white_player_id = auth.uid() then
    return v_game;
  end if;
  if v_game.status <> 'waiting' or v_game.black_player_id is not null then
    raise exception 'This room is no longer available';
  end if;

  update public.games
  set black_player_id = auth.uid(), status = 'active', updated_at = now()
  where id = v_game.id
  returning * into v_game;
  return v_game;
end;
$$;

create or replace function public.quick_match_chess(p_time_control_seconds integer default 600)
returns public.games
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_game public.games;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_time_control_seconds < 60 or p_time_control_seconds > 7200 then
    raise exception 'Invalid time control';
  end if;

  select * into v_game
  from public.games
  where status = 'waiting'
    and black_player_id is null
    and white_player_id <> auth.uid()
    and time_control_seconds = p_time_control_seconds
  order by created_at
  for update skip locked
  limit 1;

  if found then
    update public.games
    set black_player_id = auth.uid(), status = 'active', updated_at = now()
    where id = v_game.id
    returning * into v_game;
    return v_game;
  end if;

  return public.create_chess_room(p_time_control_seconds);
end;
$$;

revoke all on function public.create_chess_room(integer) from public, anon;
revoke all on function public.join_chess_room(text) from public, anon;
revoke all on function public.quick_match_chess(integer) from public, anon;
grant execute on function public.create_chess_room(integer) to authenticated;
grant execute on function public.join_chess_room(text) to authenticated;
grant execute on function public.quick_match_chess(integer) to authenticated;

-- Private game channels: only the two assigned players may join, broadcast, or track presence.
drop policy if exists "Game players can receive realtime messages" on realtime.messages;
create policy "Game players can receive realtime messages"
on realtime.messages for select to authenticated
using (
  exists (
    select 1 from public.games g
    where realtime.topic() = 'game:' || g.id::text
      and ((select auth.uid()) = g.white_player_id or (select auth.uid()) = g.black_player_id)
      and realtime.messages.extension in ('broadcast', 'presence')
  )
);

drop policy if exists "Game players can send realtime messages" on realtime.messages;
create policy "Game players can send realtime messages"
on realtime.messages for insert to authenticated
with check (
  exists (
    select 1 from public.games g
    where realtime.topic() = 'game:' || g.id::text
      and ((select auth.uid()) = g.white_player_id or (select auth.uid()) = g.black_player_id)
      and realtime.messages.extension in ('broadcast', 'presence')
  )
);
