"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, LayoutGrid, Rows3, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { TrSoftProductCard } from "@/components/tr/boutique/soft/TrSoftProductCard";
import { TrSoftSelect } from "@/components/tr/boutique/soft/TrSoftSelect";
import { useStorefrontTaxonomy } from "@/components/tr/boutique/TrBoutiqueTaxonomy";
import { plpCategory, plpHref } from "@/lib/tr/catalog/plpLocation";
import { resolveProductSizes } from "@/lib/tr/catalog/productOptions";
import { trBoutiquePath, trBoutiqueProductsPath } from "@/lib/tr/paths";
import { isSizeInStock } from "@/lib/tr/sizeStocks";
import type { TrBoutiquePublic, TrProduct } from "@/types/tr-marketplace";

type SortId = "default" | "price-asc" | "price-desc" | "new";

const SORT_LABELS: Record<SortId, string> = {
  default: "Önerilen",
  new: "En yeniler",
  "price-asc": "Fiyat: artan",
  "price-desc": "Fiyat: azalan",
};

function isOnSale(product: TrProduct): boolean {
  return typeof product.compareAtPriceKurus === "number" && product.compareAtPriceKurus > product.priceKurus;
}

function inStockSizes(product: TrProduct): string[] {
  return resolveProductSizes(product).filter((size) => isSizeInStock(product.sizeStocks, size));
}

export function TrBoutiqueSoftPlp({
  boutique,
  products,
  categoryId = null,
  categoryScope = null,
  intro = null,
}: {
  boutique: TrBoutiquePublic;
  products: TrProduct[];
  categoryId?: string | null;
  categoryScope?: { ids: string[]; ordered: boolean } | null;
  intro?: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const taxonomy = useStorefrontTaxonomy();
  const slug = boutique.slug;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [dense, setDense] = useState(true);

  const kategori = plpCategory(categoryId, searchParams);
  const saleOnly = searchParams.get("indirim") === "1" || kategori === "sale";
  const categoryFilter = saleOnly ? null : kategori;
  const qRaw = searchParams.get("q")?.trim() ?? "";
  const q = qRaw.toLocaleLowerCase("tr");
  const beden = searchParams.get("beden")?.trim() || "";
  const sira = (searchParams.get("sira")?.trim() || "default") as SortId;

  const scopeIndex = useMemo(
    () => (categoryScope ? new Map(categoryScope.ids.map((id, index) => [id, index])) : null),
    [categoryScope],
  );

  const inScope = useMemo(() => {
    let list = products.filter((product) => product.status === "available");
    if (saleOnly) list = list.filter(isOnSale);
    else if (categoryFilter && scopeIndex && categoryFilter === categoryId) {
      list = list.filter((p) => scopeIndex.has(p.id));
    } else if (categoryFilter) {
      list = list.filter((p) => taxonomy.isMatch(p.category, categoryFilter));
    }
    if (q) {
      list = list.filter(
        (p) => p.title.toLocaleLowerCase("tr").includes(q) || (p.brand ?? "").toLocaleLowerCase("tr").includes(q),
      );
    }
    return list;
  }, [products, saleOnly, categoryFilter, categoryId, scopeIndex, taxonomy, q]);

  // Sizes offered on this page, in the order the store lists them.
  const sizeOptions = useMemo(() => {
    const seen = new Set<string>();
    for (const product of inScope) for (const size of inStockSizes(product)) seen.add(size);
    return [...seen];
  }, [inScope]);

  const filtered = useMemo(() => {
    const list = beden ? inScope.filter((p) => inStockSizes(p).includes(beden)) : [...inScope];
    switch (sira) {
      case "price-asc":
        return list.sort((a, b) => a.priceKurus - b.priceKurus);
      case "price-desc":
        return list.sort((a, b) => b.priceKurus - a.priceKurus);
      case "new":
        return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      default:
        if (scopeIndex && categoryScope?.ordered && categoryFilter === categoryId) {
          return list.sort((a, b) => (scopeIndex.get(a.id) ?? 0) - (scopeIndex.get(b.id) ?? 0));
        }
        return list.sort((a, b) => a.sortOrder - b.sortOrder);
    }
  }, [inScope, beden, sira, scopeIndex, categoryScope, categoryFilter, categoryId]);

  const href = (patch: Record<string, string | null>) =>
    plpHref({ pathname, search: searchParams.toString(), routeCategory: categoryId, patch });

  const parentId = categoryFilter ? taxonomy.rootId(categoryFilter) : null;
  // Sub-categories of the current branch, or the top categories on "all products".
  const chipCategories = parentId ? taxonomy.navChildren(parentId) : taxonomy.roots();
  const title = saleOnly
    ? "İndirimdekiler"
    : categoryFilter
      ? (taxonomy.label(categoryFilter) ?? categoryFilter)
      : qRaw
        ? `“${qRaw}” için sonuçlar`
        : "Tüm ürünler";

  return (
    <div className="bg-white pb-20">
      <div className="mx-auto max-w-[1180px] px-5 pt-6 md:px-8 md:pt-8">
        <nav aria-label="Sayfa yolu" className="text-[13px] text-[color:var(--soft-muted)]">
          <Link href={trBoutiquePath(slug)} className="transition-colors hover:text-[color:var(--soft-ink)]">
            Anasayfa
          </Link>
          {parentId && parentId !== categoryFilter ? (
            <>
              <span className="mx-2">/</span>
              <Link
                href={trBoutiqueProductsPath(slug, { kategori: parentId })}
                className="transition-colors hover:text-[color:var(--soft-ink)]"
              >
                {taxonomy.label(parentId)}
              </Link>
            </>
          ) : null}
          <span className="mx-2">/</span>
          <span className="text-[color:var(--soft-ink)]">{title}</span>
        </nav>

        <header className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="soft-display text-[2.2rem] leading-tight md:text-[2.8rem]">{title}</h1>
            {intro?.trim() && categoryFilter === categoryId ? (
              <p className="mt-2 max-w-2xl text-[15px] leading-relaxed whitespace-pre-line text-[color:var(--soft-muted)]">
                {intro.trim()}
              </p>
            ) : null}
          </div>
          <p className="pb-1 text-[13px] text-[color:var(--soft-muted)]">{filtered.length} ürün</p>
        </header>

        {chipCategories.length > 0 ? (
          <div className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
            {parentId ? (
              <Link
                href={trBoutiqueProductsPath(slug, { kategori: parentId })}
                aria-current={categoryFilter === parentId ? "true" : undefined}
                className="soft-chip shrink-0"
              >
                {taxonomy.shopAllLabel(parentId)}
              </Link>
            ) : (
              <Link
                href={trBoutiqueProductsPath(slug)}
                aria-current={!categoryFilter && !saleOnly ? "true" : undefined}
                className="soft-chip shrink-0"
              >
                Tümü
              </Link>
            )}
            {chipCategories.map((category) => (
              <Link
                key={category.id}
                href={trBoutiqueProductsPath(slug, { kategori: category.id })}
                aria-current={categoryFilter === category.id ? "true" : undefined}
                className="soft-chip shrink-0"
              >
                {category.label}
              </Link>
            ))}
          </div>
        ) : null}

        {/* Toolbar: filters, sort, density. Sticks under the floating header. */}
        {/* Follows the pill: just under it, or at the top of the screen while it is tucked away (phones). */}
        <div
          className="sticky z-20 -mx-5 mt-5 bg-white/95 px-5 py-3 shadow-[0_1px_0_var(--soft-line)] backdrop-blur transition-[top] duration-[350ms] ease-out md:mx-0 md:px-0 md:shadow-none motion-reduce:transition-none"
          style={{ top: "var(--soft-hdr-offset, 84px)" }}
        >
          <div className="flex items-center gap-2">
            {sizeOptions.length > 0 ? (
              <button
                type="button"
                aria-expanded={filtersOpen}
                aria-controls="soft-plp-filters"
                onClick={() => setFiltersOpen((open) => !open)}
                className="soft-chip"
              >
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.7} />
                Beden
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-300 ${filtersOpen ? "rotate-180" : ""}`}
                  strokeWidth={1.8}
                />
              </button>
            ) : null}
            {beden ? (
              <Link href={href({ beden: null })} scroll={false} className="soft-chip" aria-current="true">
                {beden} <X className="h-3.5 w-3.5" aria-hidden />
                <span className="sr-only">beden filtresini kaldır</span>
              </Link>
            ) : null}
            {qRaw ? (
              <Link href={href({ q: null })} scroll={false} className="soft-chip" aria-current="true">
                “{qRaw}” <X className="h-3.5 w-3.5" aria-hidden />
                <span className="sr-only">aramayı kaldır</span>
              </Link>
            ) : null}

            <span className="flex-1" />

            <TrSoftSelect
              label="Sıralama"
              value={sira}
              options={(Object.keys(SORT_LABELS) as SortId[]).map((id) => ({ value: id, label: SORT_LABELS[id] }))}
              onChange={(next) =>
                router.replace(href({ sira: next === "default" ? null : next }), { scroll: false })
              }
            />
            <div className="hidden items-center rounded-full border border-[color:var(--soft-line)] p-0.5 md:flex">
              <button
                type="button"
                aria-label="Dört sütun"
                aria-pressed={dense}
                onClick={() => setDense(true)}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${dense ? "bg-[color:var(--soft-ink)] text-white" : ""}`}
              >
                <LayoutGrid className="h-4 w-4" strokeWidth={1.7} />
              </button>
              <button
                type="button"
                aria-label="Üç sütun"
                aria-pressed={!dense}
                onClick={() => setDense(false)}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${!dense ? "bg-[color:var(--soft-ink)] text-white" : ""}`}
              >
                <Rows3 className="h-4 w-4 rotate-90" strokeWidth={1.7} />
              </button>
            </div>
          </div>

          <div id="soft-plp-filters" className={`soft-collapse ${filtersOpen ? "is-open" : ""}`}>
            <div className="min-h-0 overflow-hidden">
              <div className="flex flex-wrap gap-2 pt-3">
                {sizeOptions.map((size) => (
                  <Link
                    key={size}
                    href={href({ beden: beden === size ? null : size })}
                    scroll={false}
                    aria-current={beden === size ? "true" : undefined}
                    className="soft-chip min-w-12 justify-center"
                  >
                    {size}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {filtered.length > 0 ? (
          <div
            className={`mt-4 grid grid-cols-2 gap-x-3 gap-y-7 md:gap-x-5 md:gap-y-10 ${
              dense ? "md:grid-cols-4" : "md:grid-cols-3"
            }`}
          >
            {filtered.map((product, index) => (
              <TrSoftProductCard
                key={product.id}
                product={product}
                boutiqueSlug={slug}
                boutiqueName={boutique.name}
                priority={index < 4}
                sizes={dense ? "(max-width: 768px) 50vw, 25vw" : "(max-width: 768px) 50vw, 33vw"}
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-[var(--soft-radius)] bg-[color:var(--soft-paper)] px-6 py-16 text-center">
            <p className="soft-display text-[1.6rem]">Bu sayfada ürün yok</p>
            <p className="mt-2 text-[14px] text-[color:var(--soft-muted)]">
              Filtreleri kaldırmayı veya başka bir kategoriye bakmayı deneyin.
            </p>
            <Link href={trBoutiqueProductsPath(slug)} className="soft-btn mt-6">
              Tüm ürünler
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
