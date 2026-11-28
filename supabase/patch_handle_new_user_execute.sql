-- handle_new_user() is the SECURITY DEFINER trigger on auth.users that creates a
-- profiles row. Postgres grants EXECUTE to PUBLIC by default, so anon and signed-in
-- users could also call it as /rest/v1/rpc/handle_new_user (Supabase security
-- advisor 0028/0029). The trigger doesn't need that grant: trigger functions run
-- without an EXECUTE check on the role that fired them.
--
-- Manual apply only (Supabase SQL editor). Not applied by the agent.

revoke execute on function public.handle_new_user() from public, anon, authenticated;
