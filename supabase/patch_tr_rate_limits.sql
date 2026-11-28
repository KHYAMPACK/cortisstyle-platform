-- Shared rate-limit counters for the API routes (auth e-mails, check-email,
-- checkout, iyzico, uploads). Until now every Vercel instance counted in its own
-- memory, so a burst spread over instances was barely limited.
--
-- The app calls tr_consume_rate_limit through the service-role client and falls
-- back to the old in-memory counter when the function is missing or errors, so
-- this patch can be applied before or after the deploy.
--
-- Manual apply only (Supabase SQL editor). Not applied by the agent.

begin;

create table if not exists public.tr_rate_limits (
  key text primary key,
  count integer not null,
  reset_at timestamptz not null
);

create index if not exists tr_rate_limits_reset_at_idx
  on public.tr_rate_limits (reset_at);

-- Service role only: no policies, so anon/authenticated can't read or write.
alter table public.tr_rate_limits enable row level security;

-- One atomic step: start a new window, or count one more hit in the current one.
-- Returns allowed + seconds until the window resets.
create or replace function public.tr_consume_rate_limit(
  p_key text,
  p_limit integer,
  p_window_ms integer
)
returns table (allowed boolean, remaining integer, retry_after_sec integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_row public.tr_rate_limits%rowtype;
begin
  insert into public.tr_rate_limits as r (key, count, reset_at)
  values (p_key, 1, v_now + make_interval(secs => p_window_ms / 1000.0))
  on conflict (key) do update
    set count = case when r.reset_at <= v_now then 1 else r.count + 1 end,
        reset_at = case
          when r.reset_at <= v_now
            then v_now + make_interval(secs => p_window_ms / 1000.0)
          else r.reset_at
        end
  returning * into v_row;

  -- Occasional cleanup of expired windows (about 1 call in 200).
  if random() < 0.005 then
    delete from public.tr_rate_limits where reset_at < v_now - interval '1 hour';
  end if;

  allowed := v_row.count <= p_limit;
  remaining := greatest(p_limit - v_row.count, 0);
  retry_after_sec := greatest(
    1,
    ceil(extract(epoch from (v_row.reset_at - v_now)))::integer
  );
  return next;
end;
$$;

revoke all on function public.tr_consume_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.tr_consume_rate_limit(text, integer, integer)
  to service_role;

commit;
