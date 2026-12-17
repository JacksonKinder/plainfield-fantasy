-- Run once after the "alerts" edge function is deployed (already run on project ejhsivpivizilkipexfq as job 1).
-- Calls the sender every minute. The secret header is read from alerts.config inside the database, so it is never typed or shown.
select cron.schedule(
  'alerts-tick',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://ejhsivpivizilkipexfq.supabase.co/functions/v1/alerts/tick',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-alerts-cron', (select value from alerts.config where key = 'cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
  $$
);
