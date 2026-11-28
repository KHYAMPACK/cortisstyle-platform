/**
 * What the "soft" skin's homepage shows, worked out from the store's own data
 * (categories, products, shipping rules) plus optional copy from the store's
 * `editorial_content.soft`. Pure: no React, no I/O.
 *
 * The section order follows a familiar Turkish boutique layout (category bubbles,
 * three category banners, new products with category tabs, two wide banners, service
 * promises), but every section is optional and fills itself from the catalog, so a
 * store with no products and no copy still renders a complete page.
 */
import type { TrStorefrontTaxonomy } from "@/lib/tr/categories/taxonomy";
import { safeHref } from "@/lib/tr/boutiqueHome/naturalContent";
import { shippingFeeConfigOf } from "@/lib/tr/shipping/quoteShipping";
import { freeShippingPromoCopy } from "@/lib/tr/shipping/shippingCopy";
import type { TrBoutiquePublic, TrProduct } from "@/types/tr-marketplace";

export type SoftUspIcon = "support" | "exchange" | "secure" | "shipping";

export interface SoftUsp {
  icon: SoftUspIcon;
  title: string;
  body: string;
}

export interface SoftOverrides {
  /** Messages that scroll slowly in the top strip. */
  announcements: string[];
  /** Where the top strip leads (a store path or an https address). */
  announcementHref: string | null;
  featuredTitle: string | null;
  newTitle: string | null;
  usps: SoftUsp[];
}

export const EMPTY_SOFT_OVERRIDES: SoftOverrides = {
  announcements: [],
  announcementHref: null,
  featuredTitle: null,
  newTitle: null,
  usps: [],
};

const USP_ICONS: readonly SoftUspIcon[] = ["support", "exchange", "secure", "shipping"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/\s+/g, " ").trim();
  return cleaned ? cleaned.slice(0, max) : null;
}

/** The `soft` block of a store's editorial content, cleaned and length-limited. */
export function readSoftOverrides(
  editorialContent: Record<string, unknown> | null | undefined,
): SoftOverrides {
  const raw = editorialContent?.soft;
  if (!isRecord(raw)) return EMPTY_SOFT_OVERRIDES;

  const announcements = Array.isArray(raw.announcements)
    ? raw.announcements
        .map((entry) => text(entry, 90))
        .filter((entry): entry is string => entry !== null)
        .slice(0, 5)
    : [];

  const usps = Array.isArray(raw.usps)
    ? raw.usps
        .filter(isRecord)
        .map((entry, index): SoftUsp | null => {
          const title = text(entry.title, 40);
          if (!title) return null;
          const icon = USP_ICONS.includes(entry.icon as SoftUspIcon)
            ? (entry.icon as SoftUspIcon)
            : USP_ICONS[index % USP_ICONS.length]!;
          return { icon, title, body: text(entry.body, 90) ?? "" };
        })
        .filter((entry): entry is SoftUsp => entry !== null)
        .slice(0, 4)
    : [];

  return {
    announcements,
    announcementHref: safeHref(raw.announcementHref),
    featuredTitle: text(raw.featuredTitle, 60),
    newTitle: text(raw.newTitle, 60),
    usps,
  };
}

export interface SoftBubble {
  id: string;
  label: string;
  image: string | null;
}

export interface SoftBanner {
  /** The category it opens; null = the whole shop (sorted newest first). */
  categoryId: string | null;
  title: string;
  image: string | null;
}

export interface SoftTab {
  /** "new" for the first tab, else the category id. */
  id: string;
  label: string;
  categoryId: string | null;
  products: TrProduct[];
}

export interface SoftHome {
  announcements: string[];
  announcementHref: string | null;
  featuredTitle: string;
  bubbles: SoftBubble[];
  banners: SoftBanner[];
  newTitle: string;
  tabs: SoftTab[];
  wideBanners: SoftBanner[];
  usps: SoftUsp[];
  /** True when the store has no sellable product yet. */
  empty: boolean;
}

type HomeTaxonomy = Pick<TrStorefrontTaxonomy, "roots" | "imageUrl" | "rootId">;

const TAB_SIZE = 8;
const MAX_TABS = 5;
const MAX_BUBBLES = 10;

export function buildSoftHome(input: {
  boutique: Pick<
    TrBoutiquePublic,
    | "name"
    | "editorialContent"
    | "whatsappPhone"
    | "shippingFeeKurus"
    | "freeShippingMinItems"
    | "freeShippingMinSubtotalKurus"
  >;
  products: readonly TrProduct[];
  taxonomy: HomeTaxonomy;
  /** A product's cover picture, or null. Passed in to keep this module free of image rules. */
  coverOf: (product: TrProduct) => string | null;
  /**
   * Pictures used, in turn, where neither the category nor any of its products has one
   * (a new store). Empty = the page draws a soft placeholder instead.
   */
  fallbackImages?: readonly string[];
}): SoftHome {
  const { boutique, taxonomy, coverOf } = input;
  const fallbacks = input.fallbackImages ?? [];
  const overrides = readSoftOverrides(boutique.editorialContent);
  const available = input.products.filter((product) => product.status === "available");
  const newest = [...available].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const countByRoot = new Map<string, number>();
  const coverByRoot = new Map<string, string>();
  for (const product of newest) {
    const root = taxonomy.rootId(product.category);
    if (!root) continue;
    countByRoot.set(root, (countByRoot.get(root) ?? 0) + 1);
    const cover = coverOf(product);
    if (cover && !coverByRoot.has(root)) coverByRoot.set(root, cover);
  }

  let fallbackIndex = 0;
  const nextFallback = () =>
    fallbacks.length > 0 ? fallbacks[fallbackIndex++ % fallbacks.length]! : null;

  const roots = taxonomy.roots();
  const stocked = roots.filter((root) => (countByRoot.get(root.id) ?? 0) > 0);
  // A new store shows every category; once products arrive, only the ones holding some.
  const shown = stocked.length > 0 ? stocked : roots;
  const imageOf = (id: string) => taxonomy.imageUrl(id) ?? coverByRoot.get(id) ?? null;

  const bubbles: SoftBubble[] = shown.slice(0, MAX_BUBBLES).map((root) => ({
    id: root.id,
    label: root.label,
    image: imageOf(root.id) ?? nextFallback(),
  }));

  // Biggest categories get the banners.
  const bySize = [...shown].sort(
    (a, b) => (countByRoot.get(b.id) ?? 0) - (countByRoot.get(a.id) ?? 0),
  );
  const banners: SoftBanner[] = bySize.slice(0, 3).map((root) => ({
    categoryId: root.id,
    title: root.label,
    image: imageOf(root.id) ?? nextFallback(),
  }));
  const wideBanners: SoftBanner[] = [
    {
      categoryId: null,
      title: "Yeni gelenler",
      image: (newest[0] ? coverOf(newest[0]) : null) ?? nextFallback(),
    },
    ...bySize.slice(3, 4).map((root) => ({
      categoryId: root.id,
      title: root.label,
      image: imageOf(root.id) ?? nextFallback(),
    })),
  ];

  const tabs: SoftTab[] = [];
  if (newest.length > 0) {
    tabs.push({
      id: "new",
      label: "Tümü",
      categoryId: null,
      products: newest.slice(0, TAB_SIZE),
    });
    for (const root of bySize) {
      if (tabs.length >= MAX_TABS) break;
      const inRoot = newest
        .filter((product) => taxonomy.rootId(product.category) === root.id)
        .slice(0, TAB_SIZE);
      if (inRoot.length >= 2) {
        tabs.push({ id: root.id, label: root.label, categoryId: root.id, products: inRoot });
      }
    }
  }

  const shippingConfig = shippingFeeConfigOf(boutique);
  const freeShipping = freeShippingPromoCopy(shippingConfig);
  const defaultUsps: SoftUsp[] = [
    {
      icon: "support",
      title: "Size yakınız",
      body: boutique.whatsappPhone
        ? "Sorunuz olursa WhatsApp'tan yazın"
        : "Sorularınız için bize e-posta ile ulaşın",
    },
    { icon: "exchange", title: "Kolay iade", body: "14 gün içinde cayma hakkı" },
    { icon: "secure", title: "Güvenli alışveriş", body: "Bilgileriniz şifreli bağlantıyla korunur" },
    {
      icon: "shipping",
      title: "Kargo",
      body:
        freeShipping ??
        (shippingConfig.feeKurus > 0 ? "Türkiye geneline gönderim" : "Türkiye geneline ücretsiz kargo"),
    },
  ];

  const defaultAnnouncements = [
    freeShipping,
    `${boutique.name} mağazasına hoş geldiniz`,
    "14 gün içinde kolay iade",
    "Güvenli alışveriş",
  ].filter((entry): entry is string => Boolean(entry));

  return {
    announcements: overrides.announcements.length > 0 ? overrides.announcements : defaultAnnouncements,
    announcementHref: overrides.announcementHref,
    featuredTitle: overrides.featuredTitle ?? "Öne çıkan kategoriler",
    bubbles,
    banners,
    newTitle: overrides.newTitle ?? "Yeni ürünler",
    tabs,
    wideBanners,
    usps: overrides.usps.length > 0 ? overrides.usps : defaultUsps,
    empty: available.length === 0,
  };
}

/** Product ids the shopper opened recently, newest first (kept in localStorage per store). */
export function softRecentKey(boutiqueSlug: string): string {
  return `tr-soft-recent:${boutiqueSlug}`;
}

/** Adds `id` to the front of a recently-viewed list, without duplicates, capped at `max`. */
export function pushRecent(list: readonly string[], id: string, max = 12): string[] {
  return [id, ...list.filter((entry) => entry !== id)].slice(0, max);
}
