"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Headphones, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import { useMemo, useState } from "react";
import { TrSoftProductCard } from "@/components/tr/boutique/soft/TrSoftProductCard";
import { useSoftRecentIds } from "@/components/tr/boutique/soft/TrSoftRecent";
import { useSoftReveal } from "@/components/tr/boutique/soft/useSoftReveal";
import { useStorefrontTaxonomy } from "@/components/tr/boutique/TrBoutiqueTaxonomy";
import { buildSoftHome, type SoftBanner, type SoftUspIcon } from "@/lib/tr/boutiqueHome/softContent";
import { trBoutiqueProductsPath } from "@/lib/tr/paths";
import { getProductCoverImageFor } from "@/lib/tr/productImages";
import type { TrBoutiquePublic, TrProduct } from "@/types/tr-marketplace";

/** Shared template photography (see doc 04), used only until the store has its own pictures. */
const TEMPLATE = (name: string) => `/tr/boutiques/demo-maya/${name}`;
const FALLBACK_IMAGES = [
  "cat-ceket.jpg",
  "hero-lifestyle.jpg",
  "cat-jean.jpg",
  "hero-editorial.jpg",
  "cat-trenckot.jpg",
  "cat-parka.jpg",
  "hero-promo.jpg",
].map(TEMPLATE);

const USP_ICONS: Record<SoftUspIcon, typeof Truck> = {
  support: Headphones,
  exchange: RefreshCw,
  secure: ShieldCheck,
  shipping: Truck,
};

function SectionTitle({ title, action }: { title: string; action?: { label: string; href: string } }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
      <h2 className="soft-display text-[1.9rem] leading-tight md:text-[2.4rem]">{title}</h2>
      {action ? (
        <Link
          href={action.href}
          className="group inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-[color:var(--soft-ink)]"
        >
          {action.label}
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" strokeWidth={1.8} />
        </Link>
      ) : null}
    </div>
  );
}

function BannerCard({
  banner,
  slug,
  className,
  sizes,
  priority = false,
}: {
  banner: SoftBanner;
  slug: string;
  className: string;
  sizes: string;
  priority?: boolean;
}) {
  const href = banner.categoryId
    ? trBoutiqueProductsPath(slug, { kategori: banner.categoryId })
    : trBoutiqueProductsPath(slug, { sira: "new" });
  return (
    <Link
      href={href}
      className={`group relative block overflow-hidden rounded-[24px] bg-[color:var(--soft-blush)] ${className}`}
    >
      {banner.image ? (
        <Image
          src={banner.image}
          alt=""
          fill
          unoptimized
          priority={priority}
          sizes={sizes}
          className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-[1.04]"
        />
      ) : null}
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent" />
      <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 md:p-6">
        <span className="soft-display text-[1.7rem] leading-tight !text-white md:text-[2rem]">{banner.title}</span>
        <span className="soft-btn-light min-h-10 shrink-0 px-4 text-[12px]">
          Keşfet
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" strokeWidth={2} />
        </span>
      </span>
    </Link>
  );
}

export function TrBoutiqueSoftHome({ boutique, products }: { boutique: TrBoutiquePublic; products: TrProduct[] }) {
  const taxonomy = useStorefrontTaxonomy();
  const slug = boutique.slug;
  const revealRef = useSoftReveal<HTMLDivElement>();
  const recentIds = useSoftRecentIds(slug);
  const home = useMemo(
    () =>
      buildSoftHome({
        boutique,
        products,
        taxonomy,
        coverOf: (product) => getProductCoverImageFor("boutique", product) ?? null,
        fallbackImages: FALLBACK_IMAGES,
      }),
    [boutique, products, taxonomy],
  );
  const [tabId, setTabId] = useState<string | null>(null);
  const activeTab = home.tabs.find((tab) => tab.id === tabId) ?? home.tabs[0] ?? null;

  const recent = useMemo(() => {
    const byId = new Map(products.map((product) => [product.id, product]));
    return recentIds
      .map((id) => byId.get(id))
      .filter((product): product is TrProduct => Boolean(product && product.status === "available"))
      .slice(0, 8);
  }, [products, recentIds]);

  return (
    <div ref={revealRef} className="w-full min-w-0 bg-white pb-6">
      {/* Category bubbles */}
      {home.bubbles.length > 0 ? (
        <section className="soft-reveal mx-auto max-w-[1180px] px-5 pt-8 md:px-8 md:pt-12">
          <h1 className="soft-display text-center text-[1.9rem] leading-tight md:text-[2.4rem]">{home.featuredTitle}</h1>
          <ul className="-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:none] md:mx-0 md:mt-8 md:justify-center md:gap-7 md:px-0">
            {home.bubbles.map((bubble) => (
              <li key={bubble.id} className="snap-start">
                <Link
                  href={trBoutiqueProductsPath(slug, { kategori: bubble.id })}
                  className="group flex w-[5.75rem] flex-col items-center gap-2.5 md:w-[7.5rem]"
                >
                  <span className="rounded-full bg-[conic-gradient(from_210deg,var(--soft-accent),#f2c9d2,#f7e3d6,var(--soft-accent))] p-[2.5px] transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:-translate-y-1">
                    <span className="relative block h-[5.25rem] w-[5.25rem] overflow-hidden rounded-full border-[3px] border-white bg-[color:var(--soft-blush)] md:h-[7rem] md:w-[7rem]">
                      {bubble.image ? (
                        <Image
                          src={bubble.image}
                          alt=""
                          fill
                          unoptimized
                          sizes="112px"
                          className="object-cover transition-transform duration-700 group-hover:scale-[1.08]"
                        />
                      ) : (
                        <span className="soft-display flex h-full items-center justify-center text-[1.8rem]">
                          {bubble.label.slice(0, 1)}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="text-center text-[13px] leading-tight font-medium text-[color:var(--soft-ink)]">
                    {bubble.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Three category banners */}
      {home.banners.length > 0 ? (
        <section className="soft-reveal mx-auto mt-10 grid max-w-[1180px] gap-4 px-5 md:mt-14 md:grid-cols-3 md:gap-5 md:px-8">
          {home.banners.map((banner, index) => (
            <BannerCard
              key={banner.categoryId ?? index}
              banner={banner}
              slug={slug}
              priority={index === 0}
              sizes="(min-width: 768px) 33vw, 100vw"
              className="aspect-[4/3] md:aspect-[3/4]"
            />
          ))}
        </section>
      ) : null}

      {/* New products, by category */}
      {activeTab ? (
        <section className="soft-reveal mx-auto mt-16 max-w-[1180px] px-5 md:mt-24 md:px-8">
          <SectionTitle
            title={home.newTitle}
            action={{
              label: "Tümünü gör",
              href: activeTab.categoryId
                ? trBoutiqueProductsPath(slug, { kategori: activeTab.categoryId })
                : trBoutiqueProductsPath(slug, { sira: "new" }),
            }}
          />
          {home.tabs.length > 1 ? (
            <div role="tablist" aria-label="Kategoriye göre" className="-mx-5 mb-7 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:px-0">
              {home.tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={tab.id === activeTab.id}
                  onClick={() => setTabId(tab.id)}
                  className="soft-chip shrink-0"
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : null}
          <div key={activeTab.id} className="soft-fade-in grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 md:gap-x-5 md:gap-y-9">
            {activeTab.products.map((product, index) => (
              <TrSoftProductCard
                key={product.id}
                product={product}
                boutiqueSlug={slug}
                boutiqueName={boutique.name}
                priority={index < 4}
              />
            ))}
          </div>
        </section>
      ) : home.empty ? (
        <section className="soft-reveal mx-auto mt-16 max-w-xl px-5 text-center md:mt-20">
          <p className="soft-display text-[1.7rem]">Yeni koleksiyon çok yakında</p>
          <p className="mt-2 text-[15px] text-[color:var(--soft-muted)]">
            Ürünlerimiz mağazaya ekleniyor. Takipte kalın.
          </p>
        </section>
      ) : null}

      {/* Two wide banners */}
      {!home.empty && home.wideBanners.length > 0 ? (
        <section className="soft-reveal mx-auto mt-16 grid max-w-[1180px] gap-4 px-5 md:mt-24 md:grid-cols-2 md:gap-5 md:px-8">
          {home.wideBanners.map((banner, index) => (
            <BannerCard
              key={banner.categoryId ?? `wide-${index}`}
              banner={banner}
              slug={slug}
              sizes="(min-width: 768px) 50vw, 100vw"
              className={`aspect-[4/3] md:aspect-[5/4] ${home.wideBanners.length === 1 ? "md:col-span-2 md:aspect-[21/9]" : ""}`}
            />
          ))}
        </section>
      ) : null}

      {/* Recently viewed (this browser) */}
      {recent.length > 0 ? (
        <section className="soft-reveal mx-auto mt-16 max-w-[1180px] px-5 md:mt-24 md:px-8">
          <SectionTitle title="Son baktıklarınız" />
          <ul className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:gap-5 md:px-0">
            {recent.map((product) => (
              <li key={product.id} className="w-[44vw] shrink-0 snap-start md:w-[calc(20%-1rem)]">
                <TrSoftProductCard
                  product={product}
                  boutiqueSlug={slug}
                  boutiqueName={boutique.name}
                  sizes="(min-width: 768px) 20vw, 44vw"
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Service promises */}
      <section className="soft-reveal mx-auto mt-16 max-w-[1180px] px-5 md:mt-24 md:px-8">
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {home.usps.map((usp) => {
            const Icon = USP_ICONS[usp.icon];
            return (
              <li
                key={usp.title}
                className="flex flex-col items-center rounded-[var(--soft-radius)] bg-[color:var(--soft-paper)] px-4 py-6 text-center md:py-8"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[color:var(--soft-accent)] shadow-[var(--soft-shadow-sm)]">
                  <Icon className="h-[22px] w-[22px]" strokeWidth={1.6} />
                </span>
                <p className="mt-3 text-[14px] font-semibold">{usp.title}</p>
                {usp.body ? (
                  <p className="mt-1 text-[13px] leading-snug text-[color:var(--soft-muted)]">{usp.body}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
