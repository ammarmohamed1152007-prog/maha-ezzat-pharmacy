-- Allow authenticated sessions to query the sync log; RLS limits this to admins.
grant select on public.pharmafly_sync_runs to authenticated;
