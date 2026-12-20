-- Starts the site's "Refresh data" GitHub workflow every 20 minutes, from the same pg_cron that runs the alerts.
-- GitHub's own schedule runs late or not at all (December 17 to 20, 2026: 7 of about 50 scheduled runs happened,
-- 30 minutes to 5 hours late); a workflow_dispatch call starts a run right away. A run that finds nothing new commits
-- nothing, so most of these calls cost no deploy.
--
-- Setup, once, by the owner in the Supabase SQL editor (nothing here contains the token):
--   1. On GitHub, create a fine-grained personal access token for only JacksonKinder/plainfield-fantasy with the
--      repository permission "Actions: Read and write". Set an expiry you will remember to renew.
--   2. Store it in Vault:   select vault.create_secret('<the token>', 'github_refresh_token');
--   3. Run the cron.schedule below.
-- Check it:   select status_code, created from net._http_response order by created desc limit 5;   (204 means started)
-- Stop it:    select cron.unschedule('site-refresh');
-- Renew the token:   select vault.update_secret((select id from vault.secrets where name = 'github_refresh_token'), '<new token>');
-- Without the secret the job does nothing.
select cron.schedule(
  'site-refresh',
  '*/20 * * * *',
  $$
  select net.http_post(
    url := 'https://api.github.com/repos/JacksonKinder/plainfield-fantasy/actions/workflows/refresh.yml/dispatches',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'github_refresh_token'),
      'Accept', 'application/vnd.github+json',
      'X-GitHub-Api-Version', '2022-11-28',
      'User-Agent', 'plainfield-refresh',
      'Content-Type', 'application/json'
    ),
    body := '{"ref": "main"}'::jsonb,
    timeout_milliseconds := 10000
  )
  where exists (select 1 from vault.decrypted_secrets where name = 'github_refresh_token');
  $$
);
