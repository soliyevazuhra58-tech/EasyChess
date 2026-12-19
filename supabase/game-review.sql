-- EASY CHESS Phase 9: saved game records and public game history.
-- Run after schema.sql, multiplayer.sql, and puzzles.sql in the Supabase SQL Editor.
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  white_player_id uuid references public.profiles(id) on delete set null,
  black_player_id uuid references public.profiles(id) on delete set null,
  white_name text not null default 'White',
  black_name text not null default 'Black',
  result text not null default '*' check (result in ('1-0','0-1','1/2-1/2','*')),
  pgn text not null,
  time_control text not null default 'casual',
  is_rated boolean not null default false,
  created_at timestamptz not null default now(),
  constraint games_distinct_players check (white_player_id is null or black_player_id is null or white_player_id <> black_player_id)
);

create index if not exists games_created_at_idx on public.games(created_at desc);
create index if not exists games_white_player_idx on public.games(white_player_id, created_at desc);
create index if not exists games_black_player_idx on public.games(black_player_id, created_at desc);

alter table public.games enable row level security;
grant select on public.games to anon, authenticated;
grant insert, update on public.games to authenticated;

create policy "Public can view saved games"
on public.games for select
to anon, authenticated using (true);

create policy "Players can save their own games"
on public.games for insert
to authenticated
with check (
  (select auth.uid()) = white_player_id
  or (select auth.uid()) = black_player_id
);

create policy "Players can update their own games"
on public.games for update
to authenticated
using (
  (select auth.uid()) = white_player_id
  or (select auth.uid()) = black_player_id
)
with check (
  (select auth.uid()) = white_player_id
  or (select auth.uid()) = black_player_id
);
