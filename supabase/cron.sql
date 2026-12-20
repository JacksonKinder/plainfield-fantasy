-- Run once after the "alerts" edge function is deployed (already run on project ejhsivpivizilkipexfq as job 1).
-- Calls the sender every 30 seconds (changed from every minute on 2026-12-20 with cron.alter_job(job_id := 1, schedule := '30 seconds')). The secret header is read from alerts.config inside the database, so it is never typed or shown.
select cron.schedule(
  'alerts-tick',
  '30 seconds',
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
