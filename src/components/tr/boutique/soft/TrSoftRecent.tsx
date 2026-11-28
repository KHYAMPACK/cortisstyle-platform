"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { pushRecent, softRecentKey } from "@/lib/tr/boutiqueHome/softContent";

function parse(raw: string | null): string[] {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function readRaw(boutiqueSlug: string): string | null {
  try {
    return window.localStorage.getItem(softRecentKey(boutiqueSlug));
  } catch {
    return null;
  }
}

/** Put on the product page: remembers the product as recently viewed (this browser only). */
export function TrSoftRecentRecorder({ boutiqueSlug, productId }: { boutiqueSlug: string; productId: string }) {
  useEffect(() => {
    try {
      window.localStorage.setItem(
        softRecentKey(boutiqueSlug),
        JSON.stringify(pushRecent(parse(readRaw(boutiqueSlug)), productId)),
      );
    } catch {
      // Private mode or full storage: the home simply shows no "recently viewed" row.
    }
  }, [boutiqueSlug, productId]);
  return null;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** The product ids this browser viewed recently, newest first; empty on the server. */
export function useSoftRecentIds(boutiqueSlug: string): string[] {
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(boutiqueSlug),
    () => null,
  );
  return useMemo(() => parse(raw), [raw]);
}
