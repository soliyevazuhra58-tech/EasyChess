-- EASY CHESS Phase 7. Run after schema.sql.
create table if not exists public.puzzle_stats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  puzzle_rating integer not null default 800 check (puzzle_rating between 100 and 4000),
  solved_count integer not null default 0 check (solved_count >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  last_solved_on date,
  updated_at timestamptz not null default now()
);

create table if not exists public.puzzle_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  puzzle_id text not null,
  solved boolean not null default false,
  elapsed_seconds integer not null default 0 check (elapsed_seconds between 0 and 86400),
  puzzle_rating integer not null default 800 check (puzzle_rating between 100 and 4000),
  created_at timestamptz not null default now(),
  unique (user_id, puzzle_id)
);

alter table public.puzzle_stats enable row level security;
alter table public.puzzle_attempts enable row level security;
grant select on public.puzzle_stats to anon, authenticated;
grant select, insert on public.puzzle_attempts to authenticated;

drop policy if exists "Puzzle stats are public" on public.puzzle_stats;
create policy "Puzzle stats are public" on public.puzzle_stats for select to anon, authenticated using (true);
drop policy if exists "Players can read own puzzle attempts" on public.puzzle_attempts;
create policy "Players can read own puzzle attempts" on public.puzzle_attempts for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Players can record own puzzle attempts" on public.puzzle_attempts;
create policy "Players can record own puzzle attempts" on public.puzzle_attempts for insert to authenticated with check ((select auth.uid()) = user_id);

create or replace function public.update_puzzle_stats()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
  v_previous date;
  v_streak integer;
begin
  if new.solved then
    select last_solved_on, current_streak into v_previous, v_streak
    from public.puzzle_stats where user_id = new.user_id for update;
    if not found then v_previous := null; v_streak := 0; end if;
    if v_previous = v_today then v_streak := greatest(v_streak, 1);
    elsif v_previous = v_today - 1 then v_streak := v_streak + 1;
    else v_streak := 1; end if;

    insert into public.puzzle_stats (user_id, puzzle_rating, solved_count, current_streak, best_streak, last_solved_on, updated_at)
    values (new.user_id, greatest(800, new.puzzle_rating + 5), 1, v_streak, v_streak, v_today, now())
    on conflict (user_id) do update set
      puzzle_rating = least(4000, public.puzzle_stats.puzzle_rating + 5),
      solved_count = public.puzzle_stats.solved_count + 1,
      current_streak = v_streak,
      best_streak = greatest(public.puzzle_stats.best_streak, v_streak),
      last_solved_on = v_today,
      updated_at = now();
  end if;
  return new;
end;
$$;
revoke all on function public.update_puzzle_stats() from public, anon, authenticated;
drop trigger if exists on_puzzle_attempt_recorded on public.puzzle_attempts;
create trigger on_puzzle_attempt_recorded after insert on public.puzzle_attempts for each row execute function public.update_puzzle_stats();
