"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { IntroLoader } from "@/components/IntroLoader";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabaseClient";
import { resolveBoutiqueLogoUrl } from "@/lib/tr/boutiqueBrand";
import { PUBLIC_BOUTIQUE_VIEW } from "@/lib/tr/catalog/boutiques";

/** Platform routes under /tr/ that are not a boutique slug. */
const PLATFORM_TR_SEGMENTS = new Set(["panel"]);

/**
 * The boutique a sign-in belongs to: the custom-domain host first, then the
 * `/tr/<slug>/…` path it returns to, then a `boutique=` param inside that path
 * (password reset). Null for platform sign-ins (owner panel, marketing site).
 */
export function resolveAuthBoutiqueSlug(
  hostSlug: string | null,
  nextPath: string | null,
): string | null {
  if (hostSlug) return hostSlug.trim().toLowerCase();
  if (!nextPath) return null;

  const match = /^\/tr\/([^/?#]+)/.exec(nextPath);
  if (match?.[1]) {
    let segment: string;
    try {
      segment = decodeURIComponent(match[1]).toLowerCase();
    } catch {
      segment = match[1].toLowerCase();
    }
    if (!PLATFORM_TR_SEGMENTS.has(segment)) return segment;
  }

  try {
    const fromParam = new URL(nextPath, "https://local.invalid").searchParams
      .get("boutique")
      ?.trim()
      .toLowerCase();
    if (fromParam) return fromParam;
  } catch {
    // not a parseable path
  }
  return null;
}

type BoutiqueMark = { name: string | null; logoUrl: string | null };

/**
 * Full-screen "signing you in" mask. On a boutique it shows that store's logo
 * (or its name) on white — never the Cortisstyle mark; on the platform it is the
 * usual Cortisstyle intro loader.
 */
export function AuthBrandLoader({
  boutiqueSlug,
  statusLabel,
}: {
  boutiqueSlug: string | null;
  statusLabel?: string;
}) {
  const [mark, setMark] = useState<BoutiqueMark | null>(() =>
    boutiqueSlug
      ? {
          name: null,
          logoUrl: resolveBoutiqueLogoUrl({ slug: boutiqueSlug, logoUrl: null }),
        }
      : null,
  );

  useEffect(() => {
    if (!boutiqueSlug || !isSupabaseConfigured()) return;
    let cancelled = false;

    void getSupabaseClient()
      .from(PUBLIC_BOUTIQUE_VIEW)
      .select("name, logo_url")
      .eq("slug", boutiqueSlug)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled || !data) return;
        const row = data as { name?: string | null; logo_url?: string | null };
        setMark({
          name: row.name?.trim() || null,
          logoUrl: resolveBoutiqueLogoUrl({
            slug: boutiqueSlug,
            logoUrl: row.logo_url ?? null,
          }),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [boutiqueSlug]);

  if (!boutiqueSlug) {
    return <IntroLoader forceActive statusLabel={statusLabel} />;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={mark?.name ?? statusLabel ?? "Giriş yapılıyor"}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-6 bg-white px-6"
    >
      {mark?.logoUrl ? (
        <Image
          src={mark.logoUrl}
          alt={mark.name ?? ""}
          width={320}
          height={128}
          priority
          unoptimized
          className="h-[min(42vw,9rem)] w-auto object-contain"
        />
      ) : mark?.name ? (
        <p className="font-serif text-[2rem] tracking-[0.02em] text-neutral-950">
          {mark.name}
        </p>
      ) : (
        // Name still loading: keep the space so nothing jumps.
        <span className="h-[min(42vw,9rem)]" aria-hidden="true" />
      )}
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="h-3 w-3 animate-spin rounded-full border border-neutral-300 border-t-neutral-700"
        />
        <p className="font-mono text-[10px] tracking-[0.36em] text-neutral-500 uppercase">
          {statusLabel ?? "Giriş yapılıyor"}
        </p>
      </div>
    </div>
  );
}
