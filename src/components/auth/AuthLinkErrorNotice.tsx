"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

const LINK_ERROR_MESSAGE =
  "E-postadaki bağlantı geçersiz veya süresi dolmuş. Lütfen yeniden talep edin.";
const CANCELLED_MESSAGE = "Giriş iptal edildi. İsterseniz tekrar deneyebilirsiniz.";
const GENERIC_MESSAGE = "Giriş tamamlanamadı. Lütfen tekrar deneyin.";

/** E-mail link failures vs. a Google / Apple sign-in that was cancelled or failed. */
function messageForAuthError(raw: string): string {
  const value = raw.toLowerCase();
  if (value.includes("access_denied") || value.includes("denied") || value.includes("cancel")) {
    return CANCELLED_MESSAGE;
  }
  if (
    value.includes("access_link") ||
    value.includes("expired") ||
    value.includes("otp") ||
    value.includes("token") ||
    value.includes("email link")
  ) {
    return LINK_ERROR_MESSAGE;
  }
  return GENERIC_MESSAGE;
}

/**
 * `/auth/callback` sends a failed e-mail link back with `?auth_error=…`. Shows one
 * notice for it and takes the parameter out of the address. The reset page shows
 * its own "link expired" state, so `/auth/*` is skipped.
 */
function AuthLinkErrorNoticeContent() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const authError = searchParams.get("auth_error");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!authError || pathname.startsWith("/auth/")) return;

    const params = new URLSearchParams(searchParams.toString());
    params.delete("auth_error");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });

    // Set from an effect: the message must outlive the parameter we just removed.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMessage(messageForAuthError(authError));
  }, [authError, pathname, router, searchParams]);

  if (!message) return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-0 top-4 z-[120] mx-auto flex w-[min(92vw,28rem)] items-start gap-3 border border-red-200 bg-white px-4 py-3 text-sm text-red-700 shadow-lg"
    >
      <p className="flex-1 leading-relaxed">{message}</p>
      <button
        type="button"
        onClick={() => setMessage(null)}
        className="font-mono text-[10px] tracking-[0.2em] text-neutral-500 uppercase hover:text-neutral-900"
        aria-label="Kapat"
      >
        Kapat
      </button>
    </div>
  );
}

export function AuthLinkErrorNotice() {
  return (
    <Suspense fallback={null}>
      <AuthLinkErrorNoticeContent />
    </Suspense>
  );
}
