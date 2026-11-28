export type EmailAuthRoute =
  | "signup"
  | "verify_signup"
  | "complete_signup"
  | "login"
  /** The account signs in with Google / Apple only — there is no password. */
  | "oauth";

/** Where the shopper first registered on a TR boutique (immutable attribution). */
export type EmailAccountOrigin = {
  boutiqueSlug: string;
  boutiqueName: string;
};

export interface EmailAuthStatus {
  route: EmailAuthRoute;
  /**
   * Set when the account already exists and the check was made from a boutique
   * whose slug differs from the primary registration boutique.
   */
  accountOrigin?: EmailAccountOrigin | null;
  /** With route "oauth": the provider the account signs in with. */
  oauthProvider?: "google" | "apple";
}

export type ResolveEmailAuthOptions = {
  /** Current boutique storefront slug (enables cross-boutique origin notice). */
  boutiqueSlug?: string | null;
};

export function isPasswordSetInMetadata(
  metadata: Record<string, unknown> | undefined,
): boolean {
  return metadata?.password_set === true;
}

/**
 * Minimum length for a new password (sign-up, reset). Sign-in doesn't check it,
 * so older accounts with shorter passwords can still log in.
 */
export const MIN_NEW_PASSWORD_LENGTH = 8;
