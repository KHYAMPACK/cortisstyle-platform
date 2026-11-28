"use client";

import { MessageCircle } from "lucide-react";
import { useTrBoutiqueCommerceScope } from "@/components/tr/boutique/TrBoutiqueCommerceScope";
import { isSoftEditorialSkin } from "@/lib/tr/boutiqueHome";

/** Floating help assistant entry — opens the boutique help panel. */
export function TrBoutiqueEditorialHelpFab() {
  const { openPanel, activePanel, boutiqueName, boutiqueSlug } =
    useTrBoutiqueCommerceScope();

  if (activePanel === "help") return null;

  if (isSoftEditorialSkin(boutiqueSlug)) {
    return (
      <button
        type="button"
        data-atelier-chrome=""
        onClick={() => openPanel("help")}
        data-atelier-help-fab=""
        className="fixed right-4 z-40 flex h-12 items-center gap-2 rounded-full border border-[color:var(--soft-line)] bg-white/95 px-4 text-[13px] font-semibold text-[color:var(--soft-ink)] shadow-[var(--soft-shadow)] backdrop-blur transition-transform duration-300 hover:-translate-y-0.5 md:right-6"
        aria-label={`${boutiqueName} yardım asistanı`}
      >
        <MessageCircle className="h-[18px] w-[18px] text-[color:var(--soft-accent)]" strokeWidth={1.8} />
        <span className="hidden sm:inline">Bize yazın</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      data-atelier-chrome=""
      onClick={() => openPanel("help")}
      data-atelier-help-fab=""
      className="fixed right-4 z-40 flex items-center gap-2 bg-neutral-900 px-3.5 py-3 text-white shadow-lg transition-opacity hover:opacity-90 md:right-6"
      aria-label={`${boutiqueName} yardım asistanı`}
    >
      <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
      <span className="text-[11px] tracking-[0.08em] uppercase">
        Bize yazın
      </span>
    </button>
  );
}
