-- Run this once in Supabase -> SQL Editor.

create table public.players (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(trim(name)) between 1 and 50),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.poker_sessions (
  id bigint generated always as identity primary key,
  played_at timestamptz not null default now(),
  winner_id bigint references public.players(id),
  status text not null default 'active' check (status in ('active', 'completed')),
  constraint completed_session_has_winner check (
    (status = 'active' and winner_id is null) or
    (status = 'completed' and winner_id is not null)
  )
);

create unique index only_one_active_session
  on public.poker_sessions ((status)) where status = 'active';

create table public.session_players (
  session_id bigint not null references public.poker_sessions(id) on delete cascade,
  player_id bigint not null references public.players(id),
  primary key (session_id, player_id)
);

alter table public.players enable row level security;
alter table public.poker_sessions enable row level security;
alter table public.session_players enable row level security;

-- Everyone can view the leaderboard and history.
create policy "Public can read players" on public.players for select to anon, authenticated using (true);
create policy "Public can read sessions" on public.poker_sessions for select to anon, authenticated using (true);
create policy "Public can read participants" on public.session_players for select to anon, authenticated using (true);

-- Only a logged-in admin can change data.
create policy "Admins manage players" on public.players for all to authenticated using (true) with check (true);
create policy "Admins manage sessions" on public.poker_sessions for all to authenticated using (true) with check (true);
create policy "Admins manage participants" on public.session_players for all to authenticated using (true) with check (true);
