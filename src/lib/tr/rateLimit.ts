/**
 * Rate limiter for serverless Node routes. Counts in Postgres so every Vercel
 * instance shares the window; the in-memory buckets below are only the fallback.
 */

import { getServiceSupabase } from "@/lib/supabaseAdmin";

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

const MAX_BUCKETS = 5_000;

function prune(now: number) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  if (buckets.size < MAX_BUCKETS) return;
  // Drop oldest half if still oversized
  const entries = [...buckets.entries()].sort(
    (a, b) => a[1].resetAt - b[1].resetAt,
  );
  for (const [key] of entries.slice(0, Math.floor(entries.length / 2))) {
    buckets.delete(key);
  }
}

export type RateLimitResult =
  | { ok: true; remaining: number }
  | { ok: false; retryAfterSec: number };

type RateLimitInput = {
  key: string;
  limit: number;
  windowMs: number;
};

/** Set once the shared counter is found missing, so we stop asking every request. */
let sharedStoreUnavailable = false;

/**
 * Counts against `tr_rate_limits` in Postgres (shared by every Vercel instance,
 * see supabase/patch_tr_rate_limits.sql). Falls back to the per-instance memory
 * counter when the service role or the function isn't there — never blocks a
 * request because the limiter itself failed.
 */
export async function consumeRateLimit(
  input: RateLimitInput,
): Promise<RateLimitResult> {
  const admin = sharedStoreUnavailable ? null : getServiceSupabase();
  if (admin) {
    const { data, error } = await admin.rpc("tr_consume_rate_limit", {
      p_key: input.key,
      p_limit: input.limit,
      p_window_ms: input.windowMs,
    });
    const row = (Array.isArray(data) ? data[0] : data) as
      | { allowed: boolean; remaining: number; retry_after_sec: number }
      | null
      | undefined;
    if (!error && row) {
      return row.allowed
        ? { ok: true, remaining: row.remaining }
        : { ok: false, retryAfterSec: row.retry_after_sec };
    }
    if (error?.code === "PGRST202" || error?.code === "42883") {
      // Function not created yet (patch not applied).
      sharedStoreUnavailable = true;
    } else if (error) {
      console.error("Shared rate limit failed, using memory:", error.message);
    }
  }
  return consumeMemoryRateLimit(input);
}

function consumeMemoryRateLimit(input: RateLimitInput): RateLimitResult {
  const now = Date.now();
  prune(now);

  const existing = buckets.get(input.key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(input.key, {
      count: 1,
      resetAt: now + input.windowMs,
    });
    return { ok: true, remaining: input.limit - 1 };
  }

  if (existing.count >= input.limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { ok: true, remaining: input.limit - existing.count };
}

/** Best-effort client IP from common proxy headers. */
export function clientIpFromRequest(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}

export function rateLimitResponse(retryAfterSec: number): Response {
  return Response.json(
    {
      error: "Çok fazla istek. Lütfen biraz sonra tekrar deneyin.",
      retryAfterSec,
    },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec) },
    },
  );
}
