"use client";

import Image from "next/image";
import { Check, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  useTrScopedCart,
  useTrScopedFavorites,
} from "@/components/tr/boutique/TrBoutiqueCommerceScope";
import { useTrBoutiqueProductsOptional } from "@/components/tr/boutique/TrBoutiqueProductsContext";
import { useStorefrontTaxonomy } from "@/components/tr/boutique/TrBoutiqueTaxonomy";
import { TrBoutiqueYouMayAlsoLike } from "@/components/tr/boutique/TrBoutiqueYouMayAlsoLike";
import { TrDemoGarmentVisual } from "@/components/tr/demo/TrDemoGarmentVisual";
import {
  TrSandboxBanner,
  cartHasDemoItems,
} from "@/components/tr/TrSandboxBanner";
import { TrSoftNavLink } from "@/components/tr/TrSoftNavLink";
import { trPanelEase } from "@/components/tr/panel/TrPanelMotion";
import { isTrDemoIconSrc } from "@/lib/tr/demoIcons";
import { saveBoutiqueCheckoutSelection } from "@/lib/tr/checkoutSelection";
import { resolveBoutiqueBrandLabel } from "@/lib/tr/boutiqueBrand";
import { isSoftEditorialSkin } from "@/lib/tr/boutiqueHome";
import { useTrBoutiqueCartRevalidate } from "@/lib/tr/useTrBoutiqueCartRevalidate";
import { isCatalogCutoutImage } from "@/lib/tr/productImages";
import {
  trBoutiqueCheckoutPath,
  trBoutiquePath,
  trBoutiqueProductPath,
  trBoutiqueProductsPath,
} from "@/lib/tr/paths";
import {
  pickFavoriteProducts,
  pickRelatedProducts,
} from "@/lib/tr/recommendations";
import { cartLineKey, cartTotalKurus, type TrCartLineItem } from "@/types/tr-cart";
import {
  formatTryFromKurus,
  type TrBoutiquePublic,
  type TrProductWithBoutique,
} from "@/types/tr-marketplace";
import {
  freeShippingProgress,
  quoteCheckoutShippingFee,
  shippingFeeConfigOf,
} from "@/lib/tr/shipping/quoteShipping";
import { useAtelierFabBottomInset } from "@/lib/tr/useAtelierFabBottomInset";
import { TrFreeShippingNudge } from "@/components/tr/commerce/TrFreeShippingNudge";

function CartCheckbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`flex h-5 w-5 shrink-0 items-center justify-center border transition-colors ${
        checked
          ? "border-brand-primary bg-brand-primary text-white"
          : "border-neutral-300 bg-white text-transparent"
      }`}
    >
      <svg
        viewBox="0 0 12 12"
        className="h-3 w-3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden
      >
        <path
          d="M2 6.2 4.8 9 10 3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

function CartLineRow({
  item,
  boutiqueSlug,
  selected,
  onToggle,
  onRemove,
}: {
  item: TrCartLineItem;
  boutiqueSlug: string;
  selected: boolean;
  onToggle: (lineKey: string, next: boolean) => void;
  onRemove: (productId: string, size?: string | null, variantId?: string | null) => void;
}) {
  const cutout =
    !isTrDemoIconSrc(item.image) && isCatalogCutoutImage(item.image);
  const href = trBoutiqueProductPath(boutiqueSlug, item.productId);
  const lineKey = cartLineKey(item);

  return (
    <div
      className={`flex gap-3 px-4 py-4 sm:gap-4 sm:px-5 ${
        selected ? "" : "opacity-55"
      }`}
    >
      <div className="flex shrink-0 items-start pt-1">
        <CartCheckbox
          checked={selected}
          onChange={(next) => onToggle(lineKey, next)}
          label={`${item.title} seç`}
        />
      </div>

      <TrSoftNavLink
        href={href}
        className={`relative h-24 w-20 shrink-0 overflow-hidden border border-black/5 sm:h-28 sm:w-24 ${
          cutout || isTrDemoIconSrc(item.image)
            ? "bg-neutral-50"
            : "bg-neutral-100"
        }`}
      >
        {isTrDemoIconSrc(item.image) ? (
          <TrDemoGarmentVisual src={item.image} iconClassName="h-9 w-9" />
        ) : item.image ? (
          <Image
            src={item.image}
            alt=""
            fill
            unoptimized
            sizes="96px"
            className={cutout ? "object-contain p-2" : "object-cover"}
          />
        ) : (
          <span className="flex h-full items-center justify-center px-1 text-center text-[9px] text-neutral-400">
            {item.title}
          </span>
        )}
      </TrSoftNavLink>

      <div className="flex min-w-0 flex-1 flex-col">
        <TrSoftNavLink
          href={href}
          className="line-clamp-2 text-[12px] leading-snug text-neutral-900 sm:text-[13px]"
        >
          <span className="text-neutral-700">{item.title}</span>
        </TrSoftNavLink>

        {item.variantLabel ? (
          <p className="mt-1.5 text-[11px] text-neutral-800">{item.variantLabel}</p>
        ) : item.size ? (
          <p className="mt-1.5 text-[11px] text-neutral-500">
            Beden: <span className="text-neutral-800">{item.size}</span>
          </p>
        ) : (
          <p className="mt-1.5 text-[11px] text-neutral-500">Tek parça</p>
        )}

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onRemove(item.productId, item.size, item.variantId)}
              className="inline-flex items-center gap-1 text-[11px] tracking-[0.08em] text-neutral-500 uppercase transition-colors hover:text-neutral-900"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              Sil
            </button>

            <span
              className="inline-flex items-center overflow-hidden border border-black/10 text-[12px] text-neutral-700"
              title="Tek parça ürün"
            >
              <button
                type="button"
                onClick={() => onRemove(item.productId, item.size, item.variantId)}
                aria-label="Kaldır"
                className="px-2.5 py-1.5 transition-colors hover:bg-black/5"
              >
                −
              </button>
              <span
                className="min-w-[1.75rem] bg-brand-primary/10 px-2 py-1.5 text-center font-medium text-brand-primary"
                aria-label="Adet 1"
              >
                1
              </span>
              <span
                className="cursor-default px-2.5 py-1.5 opacity-30"
                aria-hidden
              >
                +
              </span>
            </span>
          </div>

          <p className="text-[15px] font-semibold tracking-tight text-brand-primary sm:text-base">
            {formatTryFromKurus(item.priceKurus)}
          </p>
        </div>
      </div>
    </div>
  );
}

interface TrBoutiqueCartPageContentProps {
  boutique: TrBoutiquePublic;
  catalog?: TrProductWithBoutique[];
  iyzicoCheckout?: boolean;
}

/**
 * Editorial / white-label cart — single-boutique scope.
 */
export function TrBoutiqueCartPageContent({
  boutique,
  catalog: catalogProp,
  iyzicoCheckout = false,
}: TrBoutiqueCartPageContentProps) {
  const cart = useTrScopedCart();
  const favorites = useTrScopedFavorites();
  const boutiqueProducts = useTrBoutiqueProductsOptional();
  const catalog =
    catalogProp ?? boutiqueProducts?.products ?? ([] as TrProductWithBoutique[]);
  const items = cart.items;
  const removeItem = cart.removeItem;
  const demoCart = cartHasDemoItems(items);
  const count = items.length;
  useTrBoutiqueCartRevalidate(boutique.slug);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const knownIdsRef = useRef<Set<string>>(new Set());
  const stickyBottomRef = useAtelierFabBottomInset();

  useLayoutEffect(() => {
    const currentIds = items.map((item) => cartLineKey(item));
    const known = knownIdsRef.current;

    setSelectedIds((prev) => {
      const next = new Set<string>();
      for (const id of currentIds) {
        if (!known.has(id) || prev.has(id)) {
          next.add(id);
        }
      }
      return next;
    });

    knownIdsRef.current = new Set(currentIds);
  }, [items]);

  const selectedItems = useMemo(
    () => items.filter((item) => selectedIds.has(cartLineKey(item))),
    [items, selectedIds],
  );
  const selectedTotal = cartTotalKurus(selectedItems);
  const selectedCount = selectedItems.length;
  const shippingConfig = shippingFeeConfigOf(boutique);
  const hasShippingFee = shippingConfig.feeKurus > 0 && !demoCart;
  const shippingFeeKurus =
    hasShippingFee && selectedCount > 0
      ? (quoteCheckoutShippingFee(shippingConfig, selectedItems)?.feeKurus ?? 0)
      : 0;
  const shippingProgress =
    hasShippingFee && selectedCount > 0
      ? freeShippingProgress(shippingConfig, selectedItems)
      : null;
  const shippingShopHref = shippingProgress && !shippingProgress.free
    ? trBoutiqueProductsPath(boutique.slug)
    : undefined;

  const cartIds = useMemo(
    () => items.map((item) => item.productId),
    [items],
  );
  const favoriteIds = useMemo(
    () => favorites.items.map((item) => item.productId),
    [favorites.items],
  );

  const favoriteProducts = useMemo(
    () =>
      pickFavoriteProducts({
        catalog,
        favoriteIds,
        excludeIds: cartIds,
        limit: 8,
      }),
    [catalog, favoriteIds, cartIds],
  );

  const taxonomy = useStorefrontTaxonomy();
  const relatedProducts = useMemo(
    () =>
      pickRelatedProducts({
        catalog,
        excludeIds: [...cartIds, ...favoriteProducts.map((p) => p.id)],
        limit: 8,
        taxonomy,
      }),
    [catalog, cartIds, favoriteProducts, taxonomy],
  );

  const recommendations = (
    <div className={count === 0 ? "pb-16" : "pb-56"}>
      <TrBoutiqueYouMayAlsoLike
        boutique={boutique}
        products={favoriteProducts}
        title="Favorileriniz"
        className={count === 0 ? "" : "mt-14"}
      />
      <TrBoutiqueYouMayAlsoLike
        boutique={boutique}
        products={relatedProducts}
        title="Bunları da beğenebilirsiniz"
        className={favoriteProducts.length > 0 || count === 0 ? "" : "mt-14"}
      />
    </div>
  );

  const toggleItem = (lineKey: string, next: boolean) => {
    setSelectedIds((prev) => {
      const copy = new Set(prev);
      if (next) copy.add(lineKey);
      else copy.delete(lineKey);
      return copy;
    });
  };

  const brandTitle = resolveBoutiqueBrandLabel(boutique.slug, boutique.name);

  if (isSoftEditorialSkin(boutique.slug)) {
    const checkoutHref = trBoutiqueCheckoutPath(boutique.slug);
    const saveSelection = () =>
      saveBoutiqueCheckoutSelection(
        boutique.slug,
        selectedItems.map((item) => cartLineKey(item)),
      );
    const total = hasShippingFee ? selectedTotal + shippingFeeKurus : selectedTotal;
    const shippingLabel =
      shippingConfig.feeKurus <= 0
        ? "Ücretsiz"
        : selectedCount === 0
          ? "—"
          : shippingFeeKurus > 0
            ? formatTryFromKurus(shippingFeeKurus)
            : "Ücretsiz";
    const checkoutButton = (className: string) =>
      selectedCount > 0 ? (
        <TrSoftNavLink href={checkoutHref} onNavigate={saveSelection} className={`soft-btn ${className}`}>
          Ödemeye geç ({selectedCount})
        </TrSoftNavLink>
      ) : (
        <button type="button" disabled className={`soft-btn cursor-not-allowed opacity-40 ${className}`}>
          Ürün seçin
        </button>
      );

    return (
      <div className="mx-auto w-full max-w-[1180px] px-5 pt-4 pb-28 md:px-8 lg:pb-16">
        <div className="flex items-end justify-between gap-3">
          <h1 className="soft-display text-[2.2rem] leading-tight md:text-[2.8rem]">Sepetim</h1>
          {count > 0 ? (
            <p className="pb-1.5 text-[13px] text-[color:var(--soft-muted)]">
              {selectedCount < count ? `${selectedCount}/${count} ürün seçili` : `${count} ürün`}
            </p>
          ) : null}
        </div>

        {count === 0 ? (
          <div className="mt-6 rounded-[var(--soft-radius)] bg-[color:var(--soft-paper)] px-6 py-16 text-center">
            <ShoppingBag className="mx-auto h-9 w-9 text-[color:var(--soft-muted)]" strokeWidth={1.4} />
            <p className="soft-display mt-4 text-[1.6rem]">Sepetiniz boş</p>
            <p className="mt-1 text-[14px] text-[color:var(--soft-muted)]">Beğendiğiniz ürünleri burada toplayın.</p>
            <TrSoftNavLink href={trBoutiqueProductsPath(boutique.slug)} className="soft-btn mt-6">
              Alışverişe başla
            </TrSoftNavLink>
          </div>
        ) : (
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
            <div>
              <TrSandboxBanner className="mb-4" demo={demoCart} iyzicoCheckout={iyzicoCheckout} />
              <ul className="divide-y divide-[color:var(--soft-line)] rounded-[var(--soft-radius)] border border-[color:var(--soft-line)] bg-white">
                {items.map((item) => {
                  const lineKey = cartLineKey(item);
                  const selected = selectedIds.has(lineKey);
                  const href = trBoutiqueProductPath(boutique.slug, item.productId);
                  return (
                    <li
                      key={lineKey}
                      className={`soft-fade-in flex gap-3 p-4 transition-opacity duration-300 sm:gap-4 sm:p-5 ${
                        selected ? "" : "opacity-55"
                      }`}
                    >
                      <div className="flex shrink-0 items-start pt-1">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={selected}
                          aria-label={`${item.title} seç`}
                          onClick={() => toggleItem(lineKey, !selected)}
                          className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                            selected
                              ? "border-[color:var(--soft-accent)] bg-[color:var(--soft-accent)] text-white"
                              : "border-[color:var(--soft-line)] bg-white text-transparent"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
                        </button>
                      </div>
                      <TrSoftNavLink
                        href={href}
                        className="relative h-32 w-24 shrink-0 overflow-hidden rounded-xl bg-[color:var(--soft-paper)] sm:h-36 sm:w-28"
                      >
                        {item.image ? (
                          <Image src={item.image} alt="" fill unoptimized sizes="112px" className="object-cover" />
                        ) : null}
                      </TrSoftNavLink>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <TrSoftNavLink href={href} className="line-clamp-2 text-[15px] leading-snug hover:underline">
                          {item.title}
                        </TrSoftNavLink>
                        <p className="mt-1 text-[13px] text-[color:var(--soft-muted)]">
                          {item.variantLabel ?? (item.size ? `Beden: ${item.size}` : "Tek beden")}
                        </p>
                        <p className="mt-1 text-[13px] text-[color:var(--soft-muted)]">Adet: 1</p>
                        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId, item.size, item.variantId)}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-full text-[13px] text-[color:var(--soft-muted)] transition-colors hover:text-[color:var(--soft-ink)]"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.6} aria-hidden />
                            Kaldır
                          </button>
                          <p className="text-[16px] font-semibold">{formatTryFromKurus(item.priceKurus)}</p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <aside
              aria-label="Sipariş özeti"
              className="rounded-[var(--soft-radius)] bg-[color:var(--soft-paper)] p-5 lg:sticky lg:top-[96px] lg:p-6"
            >
              <p className="text-[16px] font-semibold">Sipariş özeti</p>
              <dl className="mt-4 space-y-2.5 text-[14px]">
                <div className="flex justify-between">
                  <dt className="text-[color:var(--soft-muted)]">Ara toplam</dt>
                  <dd>{formatTryFromKurus(selectedTotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[color:var(--soft-muted)]">Kargo</dt>
                  <dd>{shippingLabel}</dd>
                </div>
              </dl>
              {shippingProgress ? (
                <div className="mt-4">
                  <TrFreeShippingNudge progress={shippingProgress} shopHref={shippingShopHref} />
                </div>
              ) : null}
              <div className="mt-4 flex items-baseline justify-between border-t border-[color:var(--soft-line)] pt-4">
                <span className="text-[15px] font-semibold">Toplam</span>
                <span className="text-[20px] font-semibold">{formatTryFromKurus(total)}</span>
              </div>
              {checkoutButton("mt-5 hidden h-12 w-full lg:inline-flex")}
              <p className="mt-4 flex items-center justify-center gap-2 text-[12px] text-[color:var(--soft-muted)]">
                <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
                Güvenli ödeme · 14 gün içinde iade
              </p>
              <TrSoftNavLink
                href={trBoutiqueProductsPath(boutique.slug)}
                className="mt-3 block text-center text-[13px] font-medium underline-offset-2 hover:underline"
              >
                Alışverişe devam et
              </TrSoftNavLink>
            </aside>
          </div>
        )}

        <div className="mt-14">{recommendations}</div>

        {count > 0 ? (
          <div
            ref={stickyBottomRef}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-[color:var(--soft-line)] bg-white/95 px-4 pt-3 backdrop-blur-md lg:hidden"
            style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
          >
            <div className="flex items-center gap-4">
              <div className="min-w-0">
                <p className="text-[12px] text-[color:var(--soft-muted)]">Toplam</p>
                <p className="text-[17px] font-semibold">{formatTryFromKurus(total)}</p>
              </div>
              {checkoutButton("h-12 flex-1")}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  if (count === 0) {
    return (
      <div className="pt-6 md:pt-8">
        <div className="mx-auto max-w-3xl px-5 pb-10 md:px-10">
          <p className="mt-10 text-center text-[11px] tracking-[0.22em] text-neutral-500 uppercase">
            Sepetiniz boş
          </p>
          <div className="mt-8 flex justify-center gap-6">
            <TrSoftNavLink
              href={trBoutiquePath(boutique.slug)}
              className="text-[11px] tracking-[0.2em] text-jet-black uppercase underline underline-offset-4"
            >
              Ana sayfa
            </TrSoftNavLink>
            <TrSoftNavLink
              href={trBoutiqueProductsPath(boutique.slug)}
              className="text-[11px] tracking-[0.2em] text-jet-black uppercase underline underline-offset-4"
            >
              Ürünler
            </TrSoftNavLink>
          </div>
        </div>
        {recommendations}
      </div>
    );
  }

  return (
    <div className="flex min-h-[70dvh] flex-col pt-6 md:pt-8">
      <div className="mx-auto w-full max-w-3xl flex-1 px-5 md:px-10">
        <TrSandboxBanner className="mb-6" demo={demoCart} iyzicoCheckout={iyzicoCheckout} />

        <p className="mb-4 text-center text-[10px] tracking-[0.22em] text-neutral-500 uppercase">
          {brandTitle} · Sepet · {count} ürün
        </p>

        <ul className="space-y-4">
          <motion.li
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: trPanelEase }}
            className="overflow-hidden border border-black/10 bg-white"
          >
            <ul className="divide-y divide-black/5">
              {items.map((item) => (
                <li key={cartLineKey(item)}>
                  <CartLineRow
                    item={item}
                    boutiqueSlug={boutique.slug}
                    selected={selectedIds.has(cartLineKey(item))}
                    onToggle={toggleItem}
                    onRemove={removeItem}
                  />
                </li>
              ))}
            </ul>
          </motion.li>
        </ul>
      </div>

      {recommendations}
      <div
        ref={stickyBottomRef}
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-neutral-200/80 bg-white/95 backdrop-blur-sm"
      >
        <div className="mx-auto flex max-w-3xl flex-col items-stretch gap-3 px-5 py-4 md:px-10 md:py-5">
          {shippingProgress ? (
            <TrFreeShippingNudge
              progress={shippingProgress}
              shopHref={shippingShopHref}
            />
          ) : null}
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
          <div className="text-center sm:text-left">
            <p className="text-[10px] tracking-[0.18em] text-neutral-500 uppercase">
              Sepet özeti
              {selectedCount < count
                ? ` · ${selectedCount}/${count} seçili`
                : ""}
            </p>
            <p className="mt-1 text-[17px] font-semibold tracking-tight text-brand-primary">
              {formatTryFromKurus(
                hasShippingFee ? selectedTotal + shippingFeeKurus : selectedTotal,
              )}
            </p>
            {!hasShippingFee ? (
              <p className="mt-0.5 text-[9px] tracking-[0.12em] text-neutral-400">
                * KDV dahil olmayabilir
              </p>
            ) : selectedCount === 0 ? (
              <p className="mt-0.5 text-[9px] tracking-[0.12em] text-neutral-400">
                Kargo seçili ürünlere göre
              </p>
            ) : null}
          </div>
          {selectedCount > 0 ? (
            <TrSoftNavLink
              href={trBoutiqueCheckoutPath(boutique.slug)}
              onNavigate={() => {
                saveBoutiqueCheckoutSelection(
                  boutique.slug,
                  selectedItems.map((item) => cartLineKey(item)),
                );
              }}
              className="inline-flex min-w-[12rem] items-center justify-center bg-brand-primary px-8 py-3.5 text-[11px] tracking-[0.22em] text-white uppercase transition-colors hover:bg-brand-primary-hover"
            >
              Sepeti onayla ({selectedCount})
            </TrSoftNavLink>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex min-w-[12rem] cursor-not-allowed items-center justify-center bg-neutral-300 px-8 py-3.5 text-[11px] tracking-[0.22em] text-white uppercase"
            >
              Sepeti onayla (0)
            </button>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
