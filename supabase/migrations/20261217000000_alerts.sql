-- League alerts: who signed up, what has been sent, and small bits of saved state.
-- Everything lives in a private "alerts" schema that the public API does not expose. Only the edge function
-- (which connects to the database directly) reads or writes it.

create schema if not exists alerts;
revoke all on schema alerts from public, anon, authenticated;

create table alerts.subscriptions (
  id bigint generated always as identity primary key,
  endpoint text not null unique check (length(endpoint) <= 1024),
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 64),
  owner_id text check (owner_id ~ '^[0-9]{1,24}$'),
  categories text[] not null default '{}',
  mine_only boolean not null default false,
  quiet_start smallint check (quiet_start between 0 and 23),
  quiet_end smallint check (quiet_end between 0 and 23),
  tz text not null default 'America/New_York' check (length(tz) <= 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_sent_at timestamptz,
  last_test_at timestamptz,
  failures int not null default 0
);

-- One row per event ever sent (or skipped on the first run). The key makes each event go out once.
create table alerts.sent (
  key text primary key,
  title text,
  recipients int not null default 0,
  created_at timestamptz not null default now()
);

-- Small saved state: league records, cached Sleeper data, the last recap week seen.
create table alerts.state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Server-side settings. The web push keys are created by the edge function on first use and never leave the server
-- (except the public half). The cron secret is random and created here, so no person ever sees it.
create table alerts.config (
  key text primary key,
  value text not null
);

alter table alerts.subscriptions enable row level security;
alter table alerts.sent enable row level security;
alter table alerts.state enable row level security;
alter table alerts.config enable row level security;
revoke all on all tables in schema alerts from public, anon, authenticated;

insert into alerts.config (key, value)
values ('cron_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (key) do nothing;

-- All-time records through 2026 week 14, from the site's league data (real league games only).
insert into alerts.state (key, value) values ('records', '{
  "high":   {"points": 194.72, "name": "Floros16",    "season": "2024", "week": 14},
  "low":    {"points": 47.76,  "name": "Clarky24",    "season": "2022", "week": 14},
  "margin": {"points": 100.72, "name": "joeyguiliano", "other": "owenstahl16", "season": "2022", "week": 7}
}'::jsonb)
on conflict (key) do nothing;

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
