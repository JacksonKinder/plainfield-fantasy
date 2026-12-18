-- Watch list: up to 25 player ids per device (Sleeper ids, or a team abbreviation for a defense).
-- Run after 20261217000000_alerts.sql and before deploying the edge function version that reads this column.
alter table alerts.subscriptions
  add column if not exists watch text[] not null default '{}'
  check (cardinality(watch) <= 25 and array_to_string(watch, ',') ~ '^[A-Za-z0-9,]*$');
