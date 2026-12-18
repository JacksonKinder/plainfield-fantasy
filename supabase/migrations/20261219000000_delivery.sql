-- Delivery settings: how much league news a device gets, quiet-hour summaries, and a 24-hour mute.
-- Run after 20261218000000_watch_list.sql and before deploying the edge function version that reads these columns.
-- Existing devices keep today's behavior (everything, no summary, not muted); only new sign-ups from the page start on "big stuff only" with summaries on.
alter table alerts.subscriptions
  add column if not exists league_level text not null default 'all' check (league_level in ('big', 'all')),
  add column if not exists digest boolean not null default false,
  add column if not exists muted_until timestamptz;

-- News that arrived during a device's quiet hours, sent as one summary when quiet hours end. Rows older than a day are dropped.
create table if not exists alerts.pending (
  id bigint generated always as identity primary key,
  sub_id bigint not null references alerts.subscriptions (id) on delete cascade,
  event_key text not null check (length(event_key) <= 200),
  title text not null check (length(title) <= 200),
  body text not null check (length(body) <= 1000),
  url text not null check (length(url) <= 200),
  created_at timestamptz not null default now(),
  unique (sub_id, event_key)
);
alter table alerts.pending enable row level security;
revoke all on alerts.pending from public, anon, authenticated;
