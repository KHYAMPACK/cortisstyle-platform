import { getSupabaseClient } from "@/lib/supabaseClient";

/**
 * Records which boutique a shopper first registered on (tr_customer_profiles).
 * The server only inserts when no row exists, so calling it for an account that
 * registered elsewhere first is harmless. Best-effort: never throws.
 */
export async function recordRegistrationSource(boutiqueSlug: string) {
  try {
    const supabase = getSupabaseClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) return;

    await fetch("/api/tr/customer/registration-source", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        boutiqueSlug,
        host: typeof window !== "undefined" ? window.location.host : null,
      }),
    });
  } catch {
    // Attribution is best-effort
  }
}
