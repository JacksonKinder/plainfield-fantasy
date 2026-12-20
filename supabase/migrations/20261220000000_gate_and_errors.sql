-- Two small helpers for the website, both called with the public (publishable) key, so both are written to be safe to call by anyone.
--
-- 1. A password-attempt counter shared by every server instance. The site's own in-memory limit only counts per instance, so on a
--    serverless host it barely slows guessing. Each call records one attempt for a visitor key (an HMAC of the address keyed with
--    the site password, so it cannot be forged for someone else) and returns that key's count for the last ten minutes. Calling it
--    directly can only raise counts, never lower them. A key stops being recorded once it is far past the limit. If the whole table
--    is full (a flood of made-up keys), it records nothing and answers mine = null, and the site falls back to its in-memory limit:
--    a flood can never lock members out or switch the limit off silently. Rows older than a day are dropped as calls come in.
--
-- 2. A crash log for errors that happen in visitors' browsers (the server's own errors are already in the host's logs). Messages and
--    paths are cut to size, and at most 200 reports an hour are kept, so it cannot be used to fill the database.

create schema if not exists gate;
revoke all on schema gate from public, anon, authenticated;

create table if not exists gate.attempts (
  id bigint generated always as identity primary key,
  visitor text not null check (length(visitor) <= 100),
  at timestamptz not null default now()
);
create index if not exists attempts_visitor_at on gate.attempts (visitor, at);
create index if not exists attempts_at on gate.attempts (at);
alter table gate.attempts enable row level security;
revoke all on gate.attempts from public, anon, authenticated;

create or replace function public.gate_attempt(p_visitor text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  mine int;
  everyone int;
begin
  if p_visitor is null or length(p_visitor) = 0 or length(p_visitor) > 100 then
    raise exception 'bad visitor key';
  end if;
  delete from gate.attempts where at < now() - interval '1 day';
  select count(*) into mine from gate.attempts where visitor = p_visitor and at > now() - interval '10 minutes';
  select count(*) into everyone from gate.attempts where at > now() - interval '10 minutes';
  if everyone >= 1000 then
    return json_build_object('mine', null, 'everyone', everyone);
  end if;
  if mine < 50 then
    insert into gate.attempts (visitor) values (p_visitor);
    mine := mine + 1;
  end if;
  return json_build_object('mine', mine, 'everyone', everyone);
end;
$$;
revoke all on function public.gate_attempt(text) from public;
grant execute on function public.gate_attempt(text) to anon, authenticated;

create schema if not exists monitor;
revoke all on schema monitor from public, anon, authenticated;

create table if not exists monitor.client_errors (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  message text not null,
  path text,
  digest text,
  agent text
);
create index if not exists client_errors_at on monitor.client_errors (at);
alter table monitor.client_errors enable row level security;
revoke all on monitor.client_errors from public, anon, authenticated;

create or replace function public.log_client_error(p_message text, p_path text, p_digest text, p_agent text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from monitor.client_errors where at > now() - interval '1 hour') >= 200 then
    return;
  end if;
  delete from monitor.client_errors where at < now() - interval '30 days';
  insert into monitor.client_errors (message, path, digest, agent)
  values (left(coalesce(p_message, ''), 500), left(p_path, 200), left(p_digest, 100), left(p_agent, 200));
end;
$$;
revoke all on function public.log_client_error(text, text, text, text) from public;
grant execute on function public.log_client_error(text, text, text, text) to anon, authenticated;
