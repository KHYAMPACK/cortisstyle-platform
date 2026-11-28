"use client";

import Image from "next/image";
import Link from "next/link";
import { TrFavoriteButton } from "@/components/tr/TrFavoriteButton";
import { TrQuickAddToCartButton } from "@/components/tr/TrQuickAddToCartButton";
import { discountPercentFromPrices } from "@/components/tr/boutique/editorial/TrEditorialSaleBadge";
import { useTrBoutiqueProductsOptional } from "@/components/tr/boutique/TrBoutiqueProductsContext";
import { resolveProductSizes } from "@/lib/tr/catalog/productOptions";
import { trProductPath } from "@/lib/tr/paths";
import {
  getProductCoverImageFor,
  getProductHoverImage,
  isCatalogCutoutImage,
} from "@/lib/tr/productImages";
import { isSizeInStock } from "@/lib/tr/sizeStocks";
import { formatTryFromKurus, type TrProduct } from "@/types/tr-marketplace";

const DEFAULT_SIZES = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw";

export function TrSoftProductCard({
  product,
  boutiqueSlug,
  boutiqueName,
  priority = false,
  sizes = DEFAULT_SIZES,
}: {
  product: TrProduct;
  boutiqueSlug: string;
  boutiqueName: string;
  priority?: boolean;
  sizes?: string;
}) {
  const catalog = useTrBoutiqueProductsOptional();
  const withBoutique = catalog?.products.find((entry) => entry.id === product.id) ?? null;
  const cover = getProductCoverImageFor("boutique", product);
  const hover = getProductHoverImage(product);
  const coverIsCutout = isCatalogCutoutImage(cover);
  const href = trProductPath(product.id, boutiqueSlug);
  const isSold = product.status === "sold";
  const compareAt = product.compareAtPriceKurus;
  const onSale = typeof compareAt === "number" && compareAt > product.priceKurus;
  const pct = onSale ? discountPercentFromPrices(product.priceKurus, compareAt) : 0;
  const inStockSizes = resolveProductSizes(product).filter((size) =>
    isSizeInStock(product.sizeStocks, size),
  );
  // The model photo first, the packshot on hover (when both exist).
  const first = hover && cover ? hover : cover;
  const second = hover && cover ? cover : null;

  return (
    <article className="group relative">
      <div className="relative aspect-[3/4] overflow-hidden rounded-[18px] bg-[color:var(--soft-paper)]">
        <Link href={href} aria-label={product.title} className="absolute inset-0 block">
          {first ? (
            <>
              <Image
                src={first}
                alt=""
                fill
                priority={priority}
                sizes={sizes}
                className={`${
                  coverIsCutout && !second ? "object-contain p-4" : "object-cover"
                } transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-[1.03] ${
                  second ? "group-hover:opacity-0" : ""
                } ${isSold ? "opacity-60" : ""}`}
              />
              {second ? (
                <Image
                  src={second}
                  alt=""
                  fill
                  sizes={sizes}
                  className={`${
                    coverIsCutout ? "object-contain p-4" : "object-cover"
                  } scale-[1.03] opacity-0 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-100 group-hover:opacity-100`}
                />
              ) : null}
            </>
          ) : (
            <span className="flex h-full items-center justify-center px-4 text-center text-[13px] text-[color:var(--soft-muted)]">
              {product.title}
            </span>
          )}
        </Link>

        {isSold ? (
          <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-semibold">
            Tükendi
          </span>
        ) : onSale && pct > 0 ? (
          <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-[color:var(--soft-sale)] px-2.5 py-1 text-[11px] font-semibold text-white">
            %{pct}
          </span>
        ) : null}

        <TrFavoriteButton
          product={product}
          boutiqueSlug={boutiqueSlug}
          boutiqueName={boutiqueName}
          className="absolute top-2.5 right-2.5 z-10 h-9 w-9 rounded-full bg-white/85 backdrop-blur transition-colors hover:bg-white"
        />

        {!isSold && (inStockSizes.length > 0 || withBoutique) ? (
          <div className="absolute inset-x-2.5 bottom-2.5 z-10 flex items-center justify-between gap-2 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100">
            {inStockSizes.length > 0 ? (
              <ul
                aria-label="Stoktaki bedenler"
                className="hidden min-w-0 flex-wrap gap-1 rounded-full bg-white/90 px-2 py-1 backdrop-blur md:flex"
              >
                {inStockSizes.slice(0, 6).map((size) => (
                  <li key={size} className="px-1 text-[11px] font-medium">
                    {size}
                  </li>
                ))}
              </ul>
            ) : (
              <span />
            )}
            {withBoutique ? (
              <TrQuickAddToCartButton
                product={withBoutique}
                iconOnly
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/92 text-[20px] leading-none font-light text-[color:var(--soft-ink)] shadow-[var(--soft-shadow-sm)] backdrop-blur transition-[background-color,transform] duration-300 hover:scale-105 hover:bg-white disabled:opacity-50"
              />
            ) : null}
          </div>
        ) : null}
      </div>

      <Link href={href} className="block px-1 pt-3 pb-2">
        <h3 className="line-clamp-2 text-[14px] leading-snug text-[color:var(--soft-ink)]">{product.title}</h3>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          {onSale ? (
            <span className="text-[13px] text-[color:var(--soft-muted)] line-through">
              {formatTryFromKurus(compareAt)}
            </span>
          ) : null}
          <span
            className={`text-[15px] font-semibold ${onSale ? "text-[color:var(--soft-sale)]" : ""}`}
          >
            {formatTryFromKurus(product.priceKurus)}
          </span>
        </p>
      </Link>
    </article>
  );
}
