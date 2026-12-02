-- Run ONCE in Supabase SQL Editor for your existing database.
alter table public.session_players
  add column if not exists score integer,
  add column if not exists position integer,
  add column if not exists chicagos_attempted integer not null default 0,
  add column if not exists chicagos_successful integer not null default 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'session_players_position_positive') then
    alter table public.session_players add constraint session_players_position_positive
      check (position is null or position > 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'session_players_chicagos_valid') then
    alter table public.session_players add constraint session_players_chicagos_valid
      check (chicagos_attempted >= 0 and chicagos_successful >= 0 and chicagos_successful <= chicagos_attempted);
  end if;
end $$;
