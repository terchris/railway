-- One-off patch for databases created before has_capability() treated `admin`
-- as a super-capability. Safe to re-run (CREATE OR REPLACE).
-- Full fresh installs: covered by db/04-rpcs-and-views.sql — this file is optional.

set role railway_owner;
set search_path = railway, public;

create or replace function railway.has_capability(cap text)
returns boolean
language sql
stable
as $$
  select coalesce(
    (
      current_setting('request.jwt.claims', true)::jsonb -> 'capabilities'
    ) ?| array[cap, 'admin'],
    false
  );
$$;

create or replace function railway.app_log_alert_count()
returns int
language plpgsql
stable
security definer
set search_path = railway, pg_temp
as $$
begin
  if current_setting('request.jwt.claims', true) is not null
     and current_setting('request.jwt.claims', true)::jsonb ->> 'role' = 'authenticated'
     and not railway.has_capability('app_log:read')
  then
    return 0;
  end if;
  return (select count(*)::int from railway.app_log where alert);
end;
$$;

revoke all on function railway.app_log_alert_count() from public;
grant execute on function railway.app_log_alert_count() to anon, authenticated;
