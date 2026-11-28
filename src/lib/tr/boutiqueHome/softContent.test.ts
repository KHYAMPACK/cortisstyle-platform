import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { customTaxonomy, type TrTaxonomyNode } from "@/lib/tr/categories/taxonomy";
import type { TrProduct } from "@/types/tr-marketplace";
import { buildSoftHome, pushRecent, readSoftOverrides } from "./softContent";

const NODES: TrTaxonomyNode[] = [
  { id: "elbise", label: "Elbise", parentId: null, shopAllLabel: "Tüm elbiseler", imageUrl: null },
  { id: "ust", label: "Üst giyim", parentId: null, shopAllLabel: "Tüm üstler", imageUrl: "/img/ust.jpg" },
  { id: "gomlek", label: "Gömlek", parentId: "ust", shopAllLabel: "Tüm gömlekler", imageUrl: null },
  { id: "alt", label: "Alt giyim", parentId: null, shopAllLabel: "Tüm altlar", imageUrl: null },
  { id: "aksesuar", label: "Aksesuar", parentId: null, shopAllLabel: "Tüm aksesuar", imageUrl: null },
];
const taxonomy = customTaxonomy(NODES);

function product(id: number, category: string | null, extra: Partial<TrProduct> = {}): TrProduct {
  return {
    id: `p${id}`,
    boutiqueId: "b1",
    title: `Ürün ${id}`,
    description: null,
    priceKurus: 10_000,
    compareAtPriceKurus: null,
    images: [`/img/p${id}.jpg`],
    category,
    status: "available",
    sortOrder: id,
    createdAt: `2026-11-${String(id).padStart(2, "0")}T00:00:00Z`,
    updatedAt: "2026-11-20T00:00:00Z",
    ...extra,
  } as TrProduct;
}

const boutique = {
  name: "Jacky Boutique",
  editorialContent: null,
  whatsappPhone: null,
  shippingFeeKurus: 0,
  freeShippingMinItems: null,
  freeShippingMinSubtotalKurus: null,
};
const coverOf = (p: TrProduct) => p.images[0] ?? null;

describe("readSoftOverrides", () => {
  it("ignores anything that is not the expected shape", () => {
    assert.deepEqual(readSoftOverrides(null).announcements, []);
    assert.deepEqual(readSoftOverrides({ soft: "x" }).usps, []);
    assert.equal(readSoftOverrides({ soft: { announcementHref: "javascript:alert(1)" } }).announcementHref, null);
  });

  it("cleans and limits copy and keeps unknown icons in order", () => {
    const overrides = readSoftOverrides({
      soft: {
        announcements: ["  Kış   indirimi ", 4, "", "a", "b", "c", "d"],
        usps: [{ title: "Destek", icon: "nope" }, { body: "no title" }],
      },
    });
    assert.deepEqual(overrides.announcements, ["Kış indirimi", "a", "b", "c", "d"]);
    assert.deepEqual(overrides.usps, [{ icon: "support", title: "Destek", body: "" }]);
  });
});

describe("buildSoftHome", () => {
  it("renders a complete page for a new store, using fallback pictures", () => {
    const home = buildSoftHome({
      boutique,
      products: [],
      taxonomy,
      coverOf,
      fallbackImages: ["/f1.jpg", "/f2.jpg"],
    });
    assert.equal(home.empty, true);
    assert.deepEqual(
      home.bubbles.map((b) => [b.id, b.image]),
      [
        ["elbise", "/f1.jpg"],
        ["ust", "/img/ust.jpg"],
        ["alt", "/f2.jpg"],
        ["aksesuar", "/f1.jpg"],
      ],
    );
    assert.equal(home.banners.length, 3);
    assert.equal(home.tabs.length, 0);
    assert.equal(home.usps.length, 4);
    assert.ok(home.announcements.includes("Jacky Boutique mağazasına hoş geldiniz"));
  });

  it("shows only stocked categories, biggest first, and builds tabs from them", () => {
    const products = [
      product(1, "elbise"),
      product(2, "gomlek"),
      product(3, "ust"),
      product(4, "ust"),
      product(5, "alt"),
      product(6, "elbise", { status: "sold" }),
    ];
    const home = buildSoftHome({ boutique, products, taxonomy, coverOf });
    assert.deepEqual(home.bubbles.map((b) => b.id), ["elbise", "ust", "alt"]);
    assert.deepEqual(home.banners.map((b) => b.categoryId), ["ust", "elbise", "alt"]);
    // A category picture wins over a product cover; otherwise the newest product's cover.
    assert.equal(home.banners[0]!.image, "/img/ust.jpg");
    assert.equal(home.banners[1]!.image, "/img/p1.jpg");
    assert.deepEqual(home.tabs.map((t) => t.id), ["new", "ust"]);
    assert.deepEqual(home.tabs[0]!.products.map((p) => p.id), ["p5", "p4", "p3", "p2", "p1"]);
    assert.deepEqual(home.tabs[1]!.products.map((p) => p.id), ["p4", "p3", "p2"]);
    assert.equal(home.wideBanners[0]!.categoryId, null);
    assert.equal(home.wideBanners[0]!.image, "/img/p5.jpg");
  });

  it("puts the free-shipping rule first in the strip and in the shipping promise", () => {
    const home = buildSoftHome({
      boutique: { ...boutique, shippingFeeKurus: 12_000, freeShippingMinItems: 2 },
      products: [],
      taxonomy,
      coverOf,
    });
    assert.equal(home.announcements[0], "2 ürün ve üzeri kargo ücretsiz");
    assert.equal(home.usps.find((u) => u.icon === "shipping")!.body, "2 ürün ve üzeri kargo ücretsiz");
  });
});

describe("pushRecent", () => {
  it("moves a product to the front without duplicates and caps the list", () => {
    assert.deepEqual(pushRecent(["a", "b", "c"], "b"), ["b", "a", "c"]);
    assert.deepEqual(pushRecent(["a", "b"], "c", 2), ["c", "a"]);
  });
});
