"use client";

import Image from "next/image";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/context/AuthContext";
import { localizeAuthError } from "@/lib/auth/authErrorMessage";
import { MIN_NEW_PASSWORD_LENGTH } from "@/lib/auth/authTypes";
import { DEFAULT_AUTH_NEXT_PATH } from "@/lib/authRedirect";
import { trPanelPath } from "@/lib/tr/paths";
import {
  resolveBoutiqueBrandLabel,
  resolveBoutiqueLogoUrl,
  resolveBoutiqueThemeAccentBySlug,
} from "@/lib/tr/boutiqueBrand";
import { useBoutiqueSlug } from "@/lib/tr/boutiqueStorefrontContext";

const monoInputClass =
  "w-full border border-neutral-900 bg-white px-4 py-4 text-center font-mono text-[11px] tracking-[0.12em] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-neutral-900 disabled:opacity-60";

const primaryButtonClass =
  "mt-6 w-full border border-neutral-900 bg-neutral-900 px-5 py-4 text-center font-mono text-[10px] tracking-[0.32em] text-white uppercase transition-opacity hover:opacity-90 disabled:opacity-60";

function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return DEFAULT_AUTH_NEXT_PATH;
  }
  return raw;
}

function boutiqueSlugFromNext(path: string): string | null {
  const match = path.match(/^\/tr\/([^/]+)\/giris\/?$/i);
  return match?.[1] ? decodeURIComponent(match[1]).toLowerCase() : null;
}

/** Pull `boutique` out of a relative URL that still has a query string. */
function boutiqueSlugFromEmbeddedQuery(raw: string | null): string | null {
  if (!raw || !raw.includes("boutique=")) return null;
  try {
    return new URL(raw, "https://local.invalid").searchParams
      .get("boutique")
      ?.trim()
      .toLowerCase() || null;
  } catch {
    return null;
  }
}

function isBoutiqueReturnPath(path: string): boolean {
  return (
    path === "/giris" ||
    path === "/hesap" ||
    /^\/tr\/[^/]+\/giris\/?$/.test(path)
  );
}

function resolveBoutiqueSlug(
  searchParams: URLSearchParams,
  returnTo: string,
): string | null {
  const fromQuery = searchParams.get("boutique")?.trim().toLowerCase();
  if (fromQuery) return fromQuery;

  const fromNextPath = boutiqueSlugFromNext(returnTo);
  if (fromNextPath) return fromNextPath;

  const fromEmbedded = boutiqueSlugFromEmbeddedQuery(searchParams.get("next"));
  if (fromEmbedded) return fromEmbedded;

  return null;
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = safeNextPath(searchParams.get("next"));
  const hostSlug = useBoutiqueSlug();

  const boutiqueSlug = useMemo(() => {
    return (
      resolveBoutiqueSlug(searchParams, returnTo) || hostSlug
    );
  }, [searchParams, returnTo, hostSlug]);

  const boutiqueFlow = Boolean(boutiqueSlug) || isBoutiqueReturnPath(returnTo);
  const brandTitle = boutiqueSlug
    ? resolveBoutiqueBrandLabel(boutiqueSlug)
    : null;
  const logoUrl = boutiqueSlug
    ? resolveBoutiqueLogoUrl({ slug: boutiqueSlug, logoUrl: null })
    : null;
  const accentColor = boutiqueSlug
    ? resolveBoutiqueThemeAccentBySlug(boutiqueSlug)
    : null;

  const {
    user,
    isInitializing,
    setAccountPassword,
    isAuthenticating,
    authError,
    clearAuthError,
  } = useAuth();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    clearAuthError();
  }, [clearAuthError]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearAuthError();

    if (password !== confirmPassword) {
      return;
    }

    try {
      await setAccountPassword(password);
      setIsComplete(true);
      window.setTimeout(() => {
        router.replace(returnTo);
      }, 1200);
    } catch {
      // Error handled in context.
    }
  };

  const brandMark = boutiqueFlow ? (
    <div className="mb-6 flex flex-col items-center">
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt={brandTitle ?? ""}
          width={160}
          height={160}
          className="h-20 w-auto object-contain"
          unoptimized
          priority
        />
      ) : null}
      <p
        className={`font-serif tracking-[0.04em] text-neutral-950 ${
          logoUrl ? "mt-4 text-[1.35rem]" : "text-[1.75rem]"
        }`}
      >
        {brandTitle ?? "Butik"}
      </p>
    </div>
  ) : (
    <div className="mb-6 flex justify-center">
      <BrandLogo variant="onLight" className="h-20 w-auto" />
    </div>
  );

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAF8] px-4">
        <p className="text-center font-mono text-[10px] tracking-[0.35em] text-neutral-500 uppercase">
          Oturum hazırlanıyor…
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAF8] px-4">
        <div className="w-full max-w-md border border-black/10 bg-white p-8 text-center shadow-sm">
          {brandMark}
          <h1 className="font-serif text-2xl text-neutral-950">
            Bağlantı süresi doldu
          </h1>
          <p className="mt-4 text-sm text-neutral-600">
            {boutiqueFlow
              ? "Şifre sıfırlama bağlantısı geçersiz veya süresi dolmuş. Giriş ekranından yeniden talep edin."
              : "Şifre sıfırlama bağlantısı geçersiz veya süresi dolmuş. Panel giriş ekranından yeniden talep edin."}
          </p>
          <button
            type="button"
            onClick={() => router.push(boutiqueFlow ? returnTo : trPanelPath())}
            className={`${primaryButtonClass} mt-8`}
            style={
              accentColor
                ? { backgroundColor: accentColor, borderColor: accentColor }
                : undefined
            }
          >
            {boutiqueFlow ? "Girişe dön" : "Panele dön"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAF8]">
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md border border-black/10 bg-white p-8 shadow-sm md:p-10">
          {brandMark}

          <p className="mb-3 text-center text-[9px] tracking-[0.4em] text-neutral-500 uppercase">
            Hesap güvenliği
          </p>

          <h1 className="text-center font-serif text-2xl text-neutral-950">
            {isComplete ? "Şifre güncellendi" : "Yeni şifre belirleyin"}
          </h1>

          <p className="mt-4 text-center text-sm leading-relaxed text-neutral-600">
            {isComplete
              ? boutiqueFlow
                ? `${brandTitle ?? "Mağaza"} girişine yönlendiriliyorsunuz…`
                : "Panele yönlendiriliyorsunuz…"
              : boutiqueFlow
                ? "Yeni şifreniz bu platformdaki tüm mağazalarda geçerlidir."
                : "Butik paneliniz için yeni bir şifre belirleyin."}
          </p>

          {!isComplete ? (
            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <input
                type="password"
                required
                minLength={MIN_NEW_PASSWORD_LENGTH}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={isAuthenticating}
                className={monoInputClass}
                placeholder="YENİ ŞİFRE (EN AZ 8 KARAKTER)…"
              />
              <input
                type="password"
                required
                minLength={MIN_NEW_PASSWORD_LENGTH}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                disabled={isAuthenticating}
                className={monoInputClass}
                placeholder="ŞİFREYİ TEKRARLA…"
              />

              {password.length >= MIN_NEW_PASSWORD_LENGTH &&
              confirmPassword.length >= MIN_NEW_PASSWORD_LENGTH &&
              password !== confirmPassword ? (
                <p className="text-center text-[11px] text-red-600">
                  Şifreler eşleşmiyor.
                </p>
              ) : null}

              {authError ? (
                <p className="text-center text-[12px] leading-relaxed text-red-700">
                  {localizeAuthError(authError, "tr")}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={
                  isAuthenticating ||
                  password.length < MIN_NEW_PASSWORD_LENGTH ||
                  password !== confirmPassword
                }
                className={primaryButtonClass}
                style={
                  accentColor
                    ? { backgroundColor: accentColor, borderColor: accentColor }
                    : undefined
                }
              >
                {isAuthenticating ? "KAYDEDİLİYOR…" : "ŞİFREYİ GÜNCELLE"}
              </button>
            </form>
          ) : null}
        </div>
      </div>
      {boutiqueFlow ? (
        <p className="pb-8 text-center text-[11px] tracking-[0.08em] text-neutral-400">
          {brandTitle ?? "Butik"}
        </p>
      ) : null}
    </div>
  );
}
