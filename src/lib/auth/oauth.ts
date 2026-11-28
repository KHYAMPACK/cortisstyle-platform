import type { User } from "@supabase/supabase-js";

/** Social sign-in providers the popup knows how to show. */
export const OAUTH_PROVIDERS = ["google", "apple"] as const;
export type OAuthProviderId = (typeof OAUTH_PROVIDERS)[number];

export function isOAuthProviderId(value: unknown): value is OAuthProviderId {
  return (
    typeof value === "string" &&
    (OAUTH_PROVIDERS as readonly string[]).includes(value)
  );
}

/**
 * Which social providers are switched on in Supabase (Auth → Sign In / Providers).
 * Read from the public `/auth/v1/settings` endpoint, so a button only appears once
 * its provider is actually configured — no env flag to keep in sync.
 */
export async function fetchEnabledOAuthProviders(): Promise<OAuthProviderId[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return [];

  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/auth/v1/settings`, {
      headers: { apikey: anonKey },
    });
    if (!response.ok) return [];
    const body = (await response.json()) as {
      external?: Record<string, boolean>;
    };
    return OAUTH_PROVIDERS.filter((id) => body.external?.[id] === true);
  } catch {
    return [];
  }
}

/** Social providers linked to this account (e.g. signed up or signed in with Google). */
export function linkedOAuthProviders(
  user: Pick<User, "app_metadata" | "identities"> | null | undefined,
): OAuthProviderId[] {
  if (!user) return [];
  const fromIdentities = (user.identities ?? []).map((i) => i.provider);
  const fromAppMeta = Array.isArray(user.app_metadata?.providers)
    ? (user.app_metadata.providers as unknown[])
    : [];
  const all = new Set<unknown>([...fromIdentities, ...fromAppMeta]);
  return OAUTH_PROVIDERS.filter((id) => all.has(id));
}

/** Whether the account has an e-mail identity (password or e-mail code sign-in). */
export function hasEmailIdentity(
  user: Pick<User, "app_metadata" | "identities"> | null | undefined,
): boolean {
  if (!user) return false;
  if ((user.identities ?? []).some((i) => i.provider === "email")) return true;
  const providers = user.app_metadata?.providers;
  return Array.isArray(providers) && providers.includes("email");
}

const PENDING_REGISTRATION_KEY = "cs_oauth_registration_boutique";

/**
 * The popup leaves the site for the provider, so the boutique a shopper started on
 * is remembered across the redirect and recorded as their registration source.
 */
export function rememberOAuthRegistrationBoutique(boutiqueSlug: string | null) {
  try {
    if (boutiqueSlug) {
      sessionStorage.setItem(PENDING_REGISTRATION_KEY, boutiqueSlug);
    } else {
      sessionStorage.removeItem(PENDING_REGISTRATION_KEY);
    }
  } catch {
    // sessionStorage unavailable — attribution is best-effort
  }
}

export function takeOAuthRegistrationBoutique(): string | null {
  try {
    const slug = sessionStorage.getItem(PENDING_REGISTRATION_KEY);
    sessionStorage.removeItem(PENDING_REGISTRATION_KEY);
    return slug?.trim().toLowerCase() || null;
  } catch {
    return null;
  }
}

/**
 * Google puts the display name in `full_name` / `name`; the rest of the app reads
 * `first_name` / `last_name`. Only used when the account has no own name fields yet.
 */
export function splitProviderFullName(
  metadata: Record<string, unknown> | undefined,
): { firstName?: string; lastName?: string } {
  const raw =
    typeof metadata?.full_name === "string"
      ? metadata.full_name
      : typeof metadata?.name === "string"
        ? metadata.name
        : "";
  const parts = raw.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return {};
  if (parts.length === 1) return { firstName: parts[0] };
  return {
    firstName: parts.slice(0, -1).join(" "),
    lastName: parts[parts.length - 1],
  };
}
