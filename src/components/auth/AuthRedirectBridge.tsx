"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { IntroLoader } from "@/components/IntroLoader";
import { useAuth } from "@/context/AuthContext";
import {
  DEFAULT_AUTH_NEXT_PATH,
  hasAuthTokensInUrl,
} from "@/lib/authRedirect";
import { trPanelPath } from "@/lib/tr/paths";

const RESET_PASSWORD_PATH = "/auth/reset-password";

export function AuthRedirectBridge() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    isAuthenticated,
    isResolvingAuthRedirect,
    setIsResolvingAuthRedirect,
    isPasswordRecoveryPending,
    clearPasswordRecoveryPending,
  } = useAuth();

  useEffect(() => {
    if (pathname === "/auth/callback") return;

    if (!hasAuthTokensInUrl()) return;

    setIsResolvingAuthRedirect(true);
  }, [pathname, setIsResolvingAuthRedirect]);

  // A recovery link that Supabase sent to the Site URL instead of our callback
  // (redirect_to not on the allow-list) still has to end on the reset form.
  // Only Supabase-template mails land here — that is the owner-panel reset.
  useEffect(() => {
    if (!isPasswordRecoveryPending) return;

    if (pathname.startsWith(RESET_PASSWORD_PATH)) {
      clearPasswordRecoveryPending();
      return;
    }

    // Our own callback routes recovery itself.
    if (pathname === "/auth/callback" || !user) return;

    const params = new URLSearchParams({ next: trPanelPath() });
    window.history.replaceState({}, "", pathname);
    router.replace(`${RESET_PASSWORD_PATH}?${params.toString()}`);
  }, [
    isPasswordRecoveryPending,
    clearPasswordRecoveryPending,
    pathname,
    router,
    user,
  ]);

  useEffect(() => {
    if (!isResolvingAuthRedirect || pathname === "/auth/callback") return;

    if (isPasswordRecoveryPending) {
      if (pathname.startsWith(RESET_PASSWORD_PATH)) {
        setIsResolvingAuthRedirect(false);
      }
      return;
    }

    if (!isAuthenticated) return;

    const hash = window.location.hash;
    const search = window.location.search;

    if (hash || search.includes("code=")) {
      window.history.replaceState({}, "", pathname);
    }

    if (pathname !== DEFAULT_AUTH_NEXT_PATH && !pathname.startsWith("/tr/")) {
      router.replace(DEFAULT_AUTH_NEXT_PATH);
    }

    setIsResolvingAuthRedirect(false);
  }, [
    isAuthenticated,
    isPasswordRecoveryPending,
    isResolvingAuthRedirect,
    pathname,
    router,
    setIsResolvingAuthRedirect,
  ]);

  if (!isResolvingAuthRedirect) {
    return null;
  }

  return <IntroLoader forceActive statusLabel="OTURUM DOĞRULANIYOR" />;
}
