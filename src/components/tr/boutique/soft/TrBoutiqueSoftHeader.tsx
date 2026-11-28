"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Check, Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  useTrBoutiqueCommerceScope,
  useTrScopedCart,
  useTrScopedFavorites,
} from "@/components/tr/boutique/TrBoutiqueCommerceScope";
import { useTrBoutiqueProductsOptional } from "@/components/tr/boutique/TrBoutiqueProductsContext";
import { useStorefrontTaxonomy } from "@/components/tr/boutique/TrBoutiqueTaxonomy";
import { TrSoftWordmark } from "@/components/tr/boutique/soft/TrSoftWordmark";
import { useAuth } from "@/context/AuthContext";
import { resolveBoutiqueLogoUrl } from "@/lib/tr/boutiqueBrand";
import { readSoftOverrides } from "@/lib/tr/boutiqueHome/softContent";
import { saveBoutiqueCheckoutSelection } from "@/lib/tr/checkoutSelection";
import {
  trBoutiqueAuthPath,
  trBoutiqueCartPath,
  trBoutiqueCheckoutPath,
  trBoutiquePath,
  trBoutiqueProductPath,
  trBoutiqueProductsPath,
} from "@/lib/tr/paths";
import { pickRelatedProducts } from "@/lib/tr/catalog/recommendations";
import { getProductCoverImageFor } from "@/lib/tr/productImages";
import { useTrAddedToCartStore } from "@/store/trAddedToCartStore";
import { shippingFeeConfigOf } from "@/lib/tr/shipping/quoteShipping";
import { freeShippingPromoCopy } from "@/lib/tr/shipping/shippingCopy";
import { getTrAccountChromeLabel } from "@/lib/tr/userDisplayName";
import { cartLineKey, cartTotalKurus } from "@/types/tr-cart";
import { formatTryFromKurus, type TrBoutiquePublic } from "@/types/tr-marketplace";

type Panel = "none" | "shop" | "search" | "cart" | "favorites";
type Pane = Exclude<Panel, "none">;

/** Same number as the CSS breakpoint in globals.css (`.soft-hdr`). */
const MOBILE_QUERY = "(max-width: 1024px)";
const FOCUS_DELAY_MS = 380;
const TITLES: Record<Exclude<Pane, "shop">, string> = {
  search: "Ara",
  cart: "Sepetiniz",
  favorites: "Favorilerim",
};

const ICON =
  "relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[color:var(--soft-ink)] transition-colors duration-300 hover:bg-[#f4f2f1]";
const LINK =
  "inline-flex h-10 items-center rounded-full px-3.5 text-[14px] font-medium text-[color:var(--soft-ink)] transition-colors duration-300 hover:bg-[#f4f2f1]";

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute top-1 right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[color:var(--soft-accent)] px-1 text-[10px] font-semibold text-white">
      {count}
    </span>
  );
}

export function TrBoutiqueSoftHeader({ boutique }: { boutique: TrBoutiquePublic }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();
  const commerce = useTrBoutiqueCommerceScope();
  const cart = useTrScopedCart();
  const favorites = useTrScopedFavorites();
  const catalog = useTrBoutiqueProductsOptional();
  const taxonomy = useStorefrontTaxonomy();
  const slug = boutique.slug;
  const logoUrl = resolveBoutiqueLogoUrl(boutique);
  const roots = taxonomy.roots();
  const products = useMemo(() => catalog?.products ?? [], [catalog]);
  const accountLabel = getTrAccountChromeLabel(user, isAuthenticated);
  const cartCount = cart.hydrated ? cart.itemCount : 0;
  const favCount = favorites.hydrated ? favorites.itemCount : 0;
  const onCheckout = /\/odeme(\/|$)/.test(pathname);
  const hasSale = products.some(
    (p) => p.status === "available" && typeof p.compareAtPriceKurus === "number" && p.compareAtPriceKurus > p.priceKurus,
  );

  const overrides = readSoftOverrides(boutique.editorialContent);
  const announcements = useMemo(() => {
    if (overrides.announcements.length > 0) return overrides.announcements;
    return [
      freeShippingPromoCopy(shippingFeeConfigOf(boutique)),
      "14 gün içinde kolay iade",
      "Güvenli alışveriş",
    ].filter((entry): entry is string => Boolean(entry));
  }, [boutique, overrides.announcements]);

  const rootRef = useRef<HTMLElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const lastTrigger = useRef<HTMLElement | null>(null);
  const [localPanel, setLocalPanel] = useState<"none" | "shop" | "search">("none");
  const [hidden, setHidden] = useState(false);
  const [query, setQuery] = useState("");

  // One source of truth for cart and favorites: the shared commerce panel state. Anything
  // that opens them (a quick add, "sepete ekle" on a favorite) opens them in the pill.
  const shared =
    commerce.activePanel === "cart" || commerce.activePanel === "favorites" ? commerce.activePanel : null;
  // "Sepete eklendi" opens the pill's cart too (the skin has no separate pop-up).
  const added = useTrAddedToCartStore((state) => state.payload);
  const closeAdded = useTrAddedToCartStore((state) => state.close);
  const panel: Panel = shared ?? (added ? "cart" : localPanel);
  // The pane to render changes only on open, so its content stays while the panel closes.
  const [last, setLast] = useState<Pane>("shop");
  if (panel !== "none" && panel !== last) setLast(panel);

  const panelRef = useRef<Panel>(panel);
  useEffect(() => {
    panelRef.current = panel;
  }, [panel]);

  const setPanel = useCallback(
    (next: Panel, trigger?: HTMLElement | null) => {
      if (next === panelRef.current) return;
      panelRef.current = next;
      if (next !== "cart") closeAdded();
      if (next === "cart" || next === "favorites") {
        setLocalPanel("none");
        commerce.openPanel(next);
      } else {
        if (commerce.activePanel) commerce.closePanel();
        setLocalPanel(next);
      }
      setHidden(false);
      if (next !== "none") {
        if (trigger) lastTrigger.current = trigger;
        window.setTimeout(() => {
          if (panelRef.current !== next) return;
          const first = rootRef.current?.querySelector<HTMLElement>(
            `.soft-hdr__pane--${next} input, .soft-hdr__pane--${next} a[href], .soft-hdr__pane--${next} button`,
          );
          first?.focus({ preventScroll: true });
        }, FOCUS_DELAY_MS);
      } else if (lastTrigger.current && document.contains(lastTrigger.current)) {
        lastTrigger.current.focus({ preventScroll: true });
      }
    },
    [commerce, closeAdded],
  );

  const close = useCallback(() => setPanel("none"), [setPanel]);
  const toggle = (pane: Pane) => (event: React.MouseEvent<HTMLElement>) =>
    setPanel(panel === pane ? "none" : pane, event.currentTarget);
  // Following a link inside a panel closes it.
  const closeOnLink = (event: React.MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("a[href]")) close();
  };

  // Lock page scroll while a panel is open.
  useEffect(() => {
    document.body.classList.toggle("soft-hdr-open", panel !== "none");
    return () => document.body.classList.remove("soft-hdr-open");
  }, [panel]);

  // Escape closes; Tab stays inside the pill while a panel is open.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (panelRef.current === "none") return;
      if (event.key === "Escape") {
        close();
        return;
      }
      if (event.key !== "Tab" || !rootRef.current) return;
      const items = Array.from(
        rootRef.current.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled]), input:not([disabled]), select, textarea",
        ),
      ).filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0]!;
      const lastItem = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close]);

  // The pill sits under the announcement strip at the top of the page and rises to its
  // own gap as the strip scrolls away. Phones: tuck it away on scroll down.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const mobile = window.matchMedia(MOBILE_QUERY);
    let lastY = window.scrollY;
    let ticking = false;
    let isHidden = false;
    const update = () => {
      const y = window.scrollY;
      const strip = stripRef.current?.offsetHeight ?? 0;
      const gap = mobile.matches ? 10 : 14;
      const top = Math.max(gap, strip + gap - y);
      root.style.setProperty("--soft-hdr-top", `${top}px`);
      if (mobile.matches && panelRef.current === "none") {
        if (y > lastY + 10 && y > 140) isHidden = true;
        else if (y < lastY - 6 || y < 60) isHidden = false;
      } else {
        isHidden = false;
      }
      setHidden(isHidden);
      // Where the pill's bottom edge is, for sticky bars below it (the list page's
      // filter bar): just under the pill, or the top of the screen while it is tucked away.
      const bar = root.querySelector<HTMLElement>(".soft-hdr__bar")?.offsetHeight ?? 0;
      document.documentElement.style.setProperty(
        "--soft-hdr-offset",
        `${isHidden ? 0 : top + bar + 8}px`,
      );
      lastY = y;
      ticking = false;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      document.documentElement.style.removeProperty("--soft-hdr-offset");
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // "Bunları da beğenebilirsiniz" in the cart panel: same-category picks not already in the cart.
  const suggestions = useMemo(
    () =>
      pickRelatedProducts({
        catalog: products,
        excludeIds: cart.items.map((item) => item.productId),
        limit: 4,
        taxonomy,
      }),
    [products, cart.items, taxonomy],
  );

  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr");
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.status === "available" &&
          (p.title.toLocaleLowerCase("tr").includes(q) ||
            (p.brand ?? "").toLocaleLowerCase("tr").includes(q)),
      )
      .slice(0, 6);
  }, [products, query]);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    close();
    router.push(trBoutiqueProductsPath(slug, q ? { q } : undefined));
  };

  const goCheckout = () => {
    saveBoutiqueCheckoutSelection(
      slug,
      cart.items.map((item) => cartLineKey(item)),
    );
    close();
    router.push(trBoutiqueCheckoutPath(slug));
  };

  const logo = (
    <Link href={trBoutiquePath(slug)} aria-label={boutique.name} className="flex shrink-0 items-center">
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt={boutique.name}
          width={200}
          height={56}
          unoptimized
          priority
          className="h-9 w-auto object-contain md:h-10"
        />
      ) : (
        <TrSoftWordmark name={boutique.name} className="h-9 text-[color:var(--soft-ink)] md:h-10" />
      )}
    </Link>
  );

  const navRoots = roots.slice(0, 4);
  const open = panel !== "none";
  const featured = roots.slice(0, 2).map((root) => {
    const cover = products.find(
      (p) => p.status === "available" && taxonomy.rootId(p.category) === root.id,
    );
    return {
      id: root.id,
      label: root.label,
      image: taxonomy.imageUrl(root.id) ?? (cover ? getProductCoverImageFor("boutique", cover) : null),
    };
  });

  return (
    <>
      {!onCheckout && announcements.length > 0 ? (
        <div
          ref={stripRef}
          className="soft-marquee relative overflow-hidden bg-[color:var(--soft-blush)] text-[12px] font-medium tracking-[0.02em] text-[color:var(--soft-ink)]"
        >
          <p className="sr-only">{announcements.join(" · ")}</p>
          <div aria-hidden className="soft-marquee-track py-2.5">
            {[0, 1].map((copy) => (
              <ul key={copy} className="flex shrink-0 items-center">
                {[...announcements, ...announcements].map((message, index) => (
                  <li key={`${copy}-${index}`} className="flex items-center gap-10 pr-10">
                    {overrides.announcementHref ? (
                      <a href={overrides.announcementHref} tabIndex={-1} className="hover:underline">
                        {message}
                      </a>
                    ) : (
                      <span>{message}</span>
                    )}
                    <span className="h-1 w-1 rounded-full bg-[color:var(--soft-accent)]" />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      ) : null}

      <div className="soft-hdr-spacer" aria-hidden />
      <button
        type="button"
        tabIndex={-1}
        aria-label="Paneli kapat"
        className={`soft-hdr-dim ${open ? "is-on" : ""}`}
        onClick={close}
      />

      <header
        ref={rootRef}
        className={`soft-hdr ${open ? "is-open" : ""} ${hidden && !open ? "is-hidden" : ""}`}
        data-panel={panel}
        data-last={last}
      >
        <div className="soft-hdr__bar">
          <div className="soft-hdr__row soft-hdr__row--nav">
            {/* Phone: menu | centred logo | search + cart */}
            <button
              type="button"
              className={`${ICON} lg:hidden`}
              aria-label="Menü"
              aria-expanded={panel === "shop"}
              aria-controls="soft-pane-shop"
              onClick={toggle("shop")}
            >
              {panel === "shop" ? <X className="h-[22px] w-[22px]" strokeWidth={1.7} /> : <Menu className="h-[22px] w-[22px]" strokeWidth={1.7} />}
            </button>
            <div className="flex flex-1 justify-center lg:flex-none lg:justify-start">{logo}</div>

            <nav aria-label="Ana menü" className="ml-5 hidden min-w-0 items-center gap-0.5 lg:flex">
              <button
                type="button"
                className={`${LINK} gap-1.5 ${panel === "shop" ? "bg-[#f4f2f1]" : ""}`}
                aria-expanded={panel === "shop"}
                aria-controls="soft-pane-shop"
                onClick={toggle("shop")}
              >
                Kategoriler
              </button>
              {navRoots.map((root) => (
                <Link
                  key={root.id}
                  href={trBoutiqueProductsPath(slug, { kategori: root.id })}
                  className={`${LINK} truncate`}
                >
                  {root.label}
                </Link>
              ))}
              {hasSale ? (
                <Link
                  href={trBoutiqueProductsPath(slug, { indirim: true })}
                  className={`${LINK} text-[color:var(--soft-sale)]`}
                >
                  İndirim
                </Link>
              ) : null}
            </nav>

            <span className="hidden flex-1 lg:block" />

            <button
              type="button"
              className={ICON}
              aria-label="Ara"
              aria-expanded={panel === "search"}
              aria-controls="soft-pane-search"
              onClick={toggle("search")}
            >
              <Search className="h-[22px] w-[22px]" strokeWidth={1.7} />
            </button>
            <Link href={trBoutiqueAuthPath(slug)} className={`${ICON} hidden lg:inline-flex`} aria-label={accountLabel}>
              <User className="h-[22px] w-[22px]" strokeWidth={1.7} />
            </Link>
            <button
              type="button"
              className={`${ICON} hidden lg:inline-flex`}
              aria-label={favCount > 0 ? `Favoriler (${favCount})` : "Favoriler"}
              aria-expanded={panel === "favorites"}
              aria-controls="soft-pane-favorites"
              onClick={toggle("favorites")}
            >
              <Heart className="h-[22px] w-[22px]" strokeWidth={1.7} />
              <Badge count={favCount} />
            </button>
            <button
              type="button"
              className={ICON}
              aria-label={cartCount > 0 ? `Sepet (${cartCount} ürün)` : "Sepet"}
              aria-expanded={panel === "cart"}
              aria-controls="soft-pane-cart"
              onClick={toggle("cart")}
            >
              <ShoppingBag className="h-[22px] w-[22px]" strokeWidth={1.7} />
              <Badge count={cartCount} />
            </button>
          </div>

          <div className="soft-hdr__row soft-hdr__row--focus">
            <span className="w-11" aria-hidden />
            <span className="text-[13px] font-bold tracking-[0.14em] text-[color:var(--soft-ink)] uppercase soft-caps">
              {TITLES[last === "shop" ? "search" : last]}
            </span>
            <button type="button" className={ICON} aria-label="Kapat" onClick={close}>
              <X className="h-[22px] w-[22px]" strokeWidth={1.7} />
            </button>
          </div>
        </div>

        <div className="soft-hdr__panel">
          <div className="soft-hdr__panelClip">
            <div className="soft-hdr__panelBody" onClick={closeOnLink}>
              {/* Shop */}
              <section id="soft-pane-shop" aria-label="Kategoriler" className="soft-hdr__pane soft-hdr__pane--shop">
                <div className="grid gap-6 p-4 lg:grid-cols-[1fr_auto] lg:gap-8 lg:p-7">
                  <div>
                    <Link
                      href={trBoutiqueAuthPath(slug)}
                      className="mb-2 flex min-h-[52px] items-center gap-3 rounded-[var(--soft-radius-sm)] bg-[color:var(--soft-paper)] px-4 text-[14px] font-medium lg:hidden"
                    >
                      <User className="h-5 w-5" strokeWidth={1.7} />
                      {isAuthenticated ? accountLabel : "Giriş yap / Üye ol"}
                    </Link>
                    <button
                      type="button"
                      onClick={(event) => setPanel("favorites", event.currentTarget)}
                      className="mb-2 flex min-h-[52px] w-full items-center gap-3 rounded-[var(--soft-radius-sm)] bg-[color:var(--soft-paper)] px-4 text-left text-[14px] font-medium lg:hidden"
                    >
                      <Heart className="h-5 w-5" strokeWidth={1.7} />
                      Favorilerim
                      {favCount > 0 ? (
                        <span className="ml-auto text-[13px] text-[color:var(--soft-muted)]">{favCount}</span>
                      ) : null}
                    </button>
                    <ul className="grid gap-x-8 gap-y-1 lg:grid-cols-3 lg:gap-y-6">
                      <li className="lg:col-span-3">
                        <Link
                          href={trBoutiqueProductsPath(slug)}
                          className="flex min-h-[52px] items-center justify-between border-b border-[color:var(--soft-line)] text-[15px] font-semibold lg:min-h-0 lg:justify-start lg:gap-2 lg:border-0 lg:text-[14px]"
                        >
                          Tüm ürünler <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
                        </Link>
                      </li>
                      {roots.map((root) => {
                        const children = taxonomy.navChildren(root.id);
                        return (
                          <li key={root.id} className="border-b border-[color:var(--soft-line)] lg:border-0">
                            <Link
                              href={trBoutiqueProductsPath(slug, { kategori: root.id })}
                              className="flex min-h-[52px] items-center text-[15px] font-semibold text-[color:var(--soft-ink)] transition-colors hover:text-[color:var(--soft-accent)] lg:min-h-0 lg:text-[14px]"
                            >
                              {root.label}
                            </Link>
                            {children.length > 0 ? (
                              <ul className="-mt-1 pb-3 lg:mt-2 lg:space-y-1.5 lg:pb-0">
                                {children.map((child) => (
                                  <li key={child.id} className="inline-block pr-4 lg:block lg:pr-0">
                                    <Link
                                      href={trBoutiqueProductsPath(slug, { kategori: child.id })}
                                      className="inline-block py-1.5 text-[14px] text-[color:var(--soft-muted)] transition-colors hover:text-[color:var(--soft-ink)] lg:py-0"
                                    >
                                      {child.label}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                          </li>
                        );
                      })}
                      {hasSale ? (
                        <li className="border-b border-[color:var(--soft-line)] lg:border-0">
                          <Link
                            href={trBoutiqueProductsPath(slug, { indirim: true })}
                            className="flex min-h-[52px] items-center text-[15px] font-semibold text-[color:var(--soft-sale)] lg:min-h-0 lg:text-[14px]"
                          >
                            İndirimdekiler
                          </Link>
                        </li>
                      ) : null}
                    </ul>
                  </div>
                  <div className="hidden gap-3 lg:flex">
                    {featured.map((tile) => (
                      <Link
                        key={tile.id}
                        href={trBoutiqueProductsPath(slug, { kategori: tile.id })}
                        className="group relative block h-56 w-44 overflow-hidden rounded-[var(--soft-radius-sm)] bg-[color:var(--soft-blush)]"
                      >
                        {tile.image ? (
                          <Image
                            src={tile.image}
                            alt=""
                            fill
                            unoptimized
                            sizes="176px"
                            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                          />
                        ) : null}
                        <span className="absolute inset-x-2 bottom-2 rounded-full bg-white/92 px-3 py-1.5 text-center text-[12px] font-semibold backdrop-blur">
                          {tile.label}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>

              {/* Search */}
              <section id="soft-pane-search" aria-label="Ara" className="soft-hdr__pane soft-hdr__pane--search">
                <div className="p-4 lg:p-6">
                  <form onSubmit={submitSearch} role="search" className="relative">
                    <label htmlFor="soft-search" className="sr-only">
                      Ürün ara
                    </label>
                    <Search
                      className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[color:var(--soft-muted)]"
                      strokeWidth={1.7}
                    />
                    <input
                      id="soft-search"
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Ne aramıştınız?"
                      autoComplete="off"
                      className="h-13 w-full rounded-full border border-[color:var(--soft-line)] bg-[color:var(--soft-paper)] pr-4 pl-12 text-[15px] outline-none transition-colors focus:border-[color:var(--soft-ink)] focus:bg-white"
                    />
                  </form>

                  {query.trim() ? (
                    results.length > 0 ? (
                      <ul className="mt-4 space-y-1">
                        {results.map((product) => {
                          const cover = getProductCoverImageFor("boutique", product);
                          return (
                            <li key={product.id}>
                              <Link
                                href={trBoutiqueProductPath(slug, product.id)}
                                className="flex items-center gap-3 rounded-[var(--soft-radius-sm)] p-2 transition-colors hover:bg-[color:var(--soft-paper)]"
                              >
                                <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[color:var(--soft-blush)]">
                                  {cover ? (
                                    <Image src={cover} alt="" fill unoptimized sizes="44px" className="object-cover" />
                                  ) : null}
                                </span>
                                <span className="min-w-0 flex-1 truncate text-[14px]">{product.title}</span>
                                <span className="text-[14px] font-semibold">{formatTryFromKurus(product.priceKurus)}</span>
                              </Link>
                            </li>
                          );
                        })}
                        <li className="pt-2">
                          <button type="button" onClick={submitSearch} className="soft-btn-ghost w-full">
                            Tüm sonuçları gör
                          </button>
                        </li>
                      </ul>
                    ) : (
                      <p className="mt-5 text-center text-[14px] text-[color:var(--soft-muted)]">
                        “{query.trim()}” için ürün bulunamadı.
                      </p>
                    )
                  ) : roots.length > 0 ? (
                    <div className="mt-5">
                      <p className="text-[12px] font-semibold tracking-[0.12em] text-[color:var(--soft-muted)] uppercase soft-caps">
                        Kategoriler
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {roots.map((root) => (
                          <Link key={root.id} href={trBoutiqueProductsPath(slug, { kategori: root.id })} className="soft-chip">
                            {root.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </section>

              {/* Cart */}
              <section id="soft-pane-cart" aria-label="Sepet" className="soft-hdr__pane soft-hdr__pane--cart">
                <div className="p-4 lg:p-6">
                  {added ? (
                    <div
                      role="status"
                      className="soft-fade-in mb-3 flex items-center gap-3 rounded-[var(--soft-radius-sm)] bg-[color:var(--soft-accent-soft)] p-3"
                    >
                      <span className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-white">
                        {added.image ? (
                          <Image src={added.image} alt="" fill unoptimized sizes="48px" className="object-cover" />
                        ) : null}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-[13px] font-semibold text-[color:var(--soft-accent)]">
                          <Check className="h-4 w-4" strokeWidth={2.2} />
                          Sepete eklendi
                        </p>
                        <p className="mt-0.5 truncate text-[14px]">{added.title}</p>
                        {added.size || added.color ? (
                          <p className="text-[12px] text-[color:var(--soft-muted)]">
                            {[added.size, added.color].filter(Boolean).join(" · ")}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                  {cart.items.length === 0 ? (
                    <div className="py-8 text-center">
                      <ShoppingBag className="mx-auto h-8 w-8 text-[color:var(--soft-muted)]" strokeWidth={1.4} />
                      <p className="mt-3 text-[15px] font-medium">Sepetiniz şimdilik boş</p>
                      <Link href={trBoutiqueProductsPath(slug)} className="soft-btn mt-5">
                        Alışverişe başla
                      </Link>
                    </div>
                  ) : (
                    <>
                      <ul className="divide-y divide-[color:var(--soft-line)]">
                        {cart.items.map((item) => (
                          <li key={cartLineKey(item)} className="flex gap-3 py-3">
                            <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-[color:var(--soft-blush)]">
                              {item.image ? (
                                <Image src={item.image} alt="" fill unoptimized sizes="64px" className="object-cover" />
                              ) : null}
                            </span>
                            <div className="min-w-0 flex-1">
                              <Link
                                href={trBoutiqueProductPath(slug, item.productId)}
                                className="line-clamp-2 text-[14px] leading-snug hover:underline"
                              >
                                {item.title}
                              </Link>
                              {item.variantLabel || item.size ? (
                                <p className="mt-0.5 text-[12px] text-[color:var(--soft-muted)]">
                                  {item.variantLabel ?? `Beden: ${item.size}`}
                                </p>
                              ) : null}
                              <div className="mt-1.5 flex items-center justify-between">
                                <span className="text-[14px] font-semibold">{formatTryFromKurus(item.priceKurus)}</span>
                                <button
                                  type="button"
                                  onClick={() => cart.removeItem(item.productId, item.size, item.variantId)}
                                  className="text-[12px] text-[color:var(--soft-muted)] underline-offset-2 hover:text-[color:var(--soft-ink)] hover:underline"
                                >
                                  Kaldır
                                </button>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                      {suggestions.length > 0 ? (
                        <div className="mt-3 border-t border-[color:var(--soft-line)] pt-4 pb-2">
                          <p className="text-[14px] font-semibold">Bunları da beğenebilirsiniz</p>
                          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {suggestions.map((product) => {
                              const cover = getProductCoverImageFor("boutique", product);
                              return (
                                <li key={product.id}>
                                  <Link href={trBoutiqueProductPath(slug, product.id)} className="group block">
                                    <span className="relative block aspect-[3/4] overflow-hidden rounded-xl bg-[color:var(--soft-paper)]">
                                      {cover ? (
                                        <Image
                                          src={cover}
                                          alt=""
                                          fill
                                          unoptimized
                                          sizes="160px"
                                          className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                                        />
                                      ) : null}
                                    </span>
                                    <span className="mt-2 block truncate text-[13px]">{product.title}</span>
                                    <span className="block text-[13px] font-semibold">
                                      {formatTryFromKurus(product.priceKurus)}
                                    </span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ) : null}
                      <div className="sticky bottom-0 -mx-4 mt-2 border-t border-[color:var(--soft-line)] bg-white px-4 pt-4 pb-1 lg:-mx-6 lg:px-6">
                        <div className="flex items-center justify-between text-[15px]">
                          <span>Ara toplam</span>
                          <span className="font-semibold">{formatTryFromKurus(cartTotalKurus(cart.items))}</span>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <Link href={trBoutiqueCartPath(slug)} className="soft-btn-ghost">
                            Sepete git
                          </Link>
                          <button type="button" onClick={goCheckout} className="soft-btn">
                            Ödemeye geç
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </section>

              {/* Favorites */}
              <section
                id="soft-pane-favorites"
                aria-label="Favorilerim"
                className="soft-hdr__pane soft-hdr__pane--favorites"
              >
                <div className="p-4 lg:p-6">
                  {favorites.items.length === 0 ? (
                    <div className="py-8 text-center">
                      <Heart className="mx-auto h-8 w-8 text-[color:var(--soft-muted)]" strokeWidth={1.4} />
                      <p className="mt-3 text-[15px] font-medium">Henüz favoriniz yok</p>
                      <p className="mt-1 text-[13px] text-[color:var(--soft-muted)]">
                        Beğendiğiniz ürünlerdeki kalbe dokunun, burada saklayalım.
                      </p>
                      <Link href={trBoutiqueProductsPath(slug)} className="soft-btn mt-5">
                        Ürünlere göz at
                      </Link>
                    </div>
                  ) : (
                    <ul className="divide-y divide-[color:var(--soft-line)]">
                      {favorites.items.map((item) => (
                        <li key={item.productId} className="flex gap-3 py-3">
                          <Link
                            href={trBoutiqueProductPath(slug, item.productId)}
                            className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-[color:var(--soft-blush)]"
                            aria-label={item.title}
                          >
                            {item.image ? (
                              <Image src={item.image} alt="" fill unoptimized sizes="64px" className="object-cover" />
                            ) : null}
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link
                              href={trBoutiqueProductPath(slug, item.productId)}
                              className="line-clamp-2 text-[14px] leading-snug hover:underline"
                            >
                              {item.title}
                            </Link>
                            <p className="mt-1 text-[14px] font-semibold">{formatTryFromKurus(item.priceKurus)}</p>
                            <div className="mt-1.5 flex items-center gap-4">
                              <Link
                                href={trBoutiqueProductPath(slug, item.productId)}
                                className="text-[13px] font-semibold text-[color:var(--soft-accent)] hover:underline"
                              >
                                Beden seç
                              </Link>
                              <button
                                type="button"
                                onClick={() => favorites.removeItem(item.productId)}
                                className="text-[12px] text-[color:var(--soft-muted)] underline-offset-2 hover:text-[color:var(--soft-ink)] hover:underline"
                              >
                                Kaldır
                              </button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
