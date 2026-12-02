-- Run ONCE after the earlier chicago_migration.sql.
-- Old completed games have no score, so their Chicago values are also treated as unknown.
alter table public.session_players
  alter column chicagos_attempted drop not null,
  alter column chicagos_attempted drop default,
  alter column chicagos_successful drop not null,
  alter column chicagos_successful drop default;

update public.session_players
set chicagos_attempted = null,
    chicagos_successful = null
where score is null;

alter table public.session_players
  drop constraint if exists session_players_chicagos_valid;

alter table public.session_players
  add constraint session_players_chicagos_valid check (
    (chicagos_attempted is null and chicagos_successful is null)
    or (
      chicagos_attempted >= 0
      and chicagos_successful >= 0
      and chicagos_successful <= chicagos_attempted
    )
  );
