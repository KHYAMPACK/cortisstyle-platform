/**
 * Add a small set of demo fashion products to a store, so its product pages, cart and
 * checkout can be tried before the real catalog arrives — or remove them again.
 *
 *   npx tsx scripts/seed-demo-products.mts --slug jackyboutique --dry-run
 *   npx tsx scripts/seed-demo-products.mts --slug jackyboutique
 *   npx tsx scripts/seed-demo-products.mts --slug jackyboutique --remove
 *
 * Writes to the database in .env.local (production). Every product is tagged `demo-urun`
 * and its slug starts with `demo-`; `--remove` deletes exactly those, so run it before the
 * store goes live. Re-running skips slugs already in the store.
 *
 * Products are "advanced" (variants): Renk (swatch, photos per colour) × Beden (list),
 * with stock per variant, one sold-out size, two discounted products and one product
 * without sizes (a bag). Photos are the shared template images under
 * public/tr/boutiques/demo-maya/ (see doc 04), so nothing is uploaded. The store needs
 * the fashion category tree (Elbise, Üst giyim, Alt giyim, Aksesuar…).
 */
import "./nodeWebSocketStub.mts";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { getServerServiceSupabase } from "../src/lib/supabase/supabaseServer";
import { listCategories, setProductCategories } from "../src/lib/tr/catalog/categories";
import { createProductAdmin, deleteProductAdmin } from "../src/lib/tr/catalog/products";
import { saveProductVariants } from "../src/lib/tr/catalog/productVariants";
import { createVariantType, listVariantTypes } from "../src/lib/tr/catalog/variantTypes";
import { labelKey } from "../src/lib/tr/variants/typeRules";

const DEMO_TAG = "demo-urun";
const IMG = (n: number) => `/tr/boutiques/demo-maya/p-${n}.jpg`;

const COLORS: Record<string, string> = {
  Ekru: "#EDE6D6",
  Siyah: "#1F1F1F",
  Pudra: "#E8C4C4",
  Bej: "#CDB79E",
  Haki: "#6B6B47",
  Lacivert: "#1F2A44",
};
const SIZES = ["S", "M", "L", "XL"];

interface DemoProduct {
  slug: string;
  title: string;
  category: string;
  priceTry: number;
  compareAtTry?: number;
  fabric: string;
  fit: string;
  /** Colour → its photos. */
  colors: Record<string, number[]>;
  /** False for one-size items (bags). */
  sized?: boolean;
  /** "Colour/Size" combinations that are sold out. */
  soldOut?: string[];
}

const PRODUCTS: DemoProduct[] = [
  { slug: "demo-saten-midi-elbise", title: "Saten midi elbise", category: "elbise", priceTry: 1890, fabric: "%100 polyester saten", fit: "Rahat kalıp, midi boy", colors: { Pudra: [1, 2, 3], Siyah: [4, 5] }, soldOut: ["Pudra/XL"] },
  { slug: "demo-keten-gomlek", title: "Keten karışımlı gömlek", category: "gomlek", priceTry: 1290, compareAtTry: 1690, fabric: "%55 keten, %45 viskon", fit: "Oversize kalıp", colors: { Ekru: [6, 7, 8], Haki: [9, 10] } },
  { slug: "demo-yun-karisimli-triko", title: "Yün karışımlı örgü triko", category: "triko", priceTry: 1490, fabric: "%30 yün, %70 akrilik", fit: "Normal kalıp", colors: { Bej: [11, 12, 13], Ekru: [14, 1] } },
  { slug: "demo-kruvaze-blazer-ceket", title: "Kruvaze blazer ceket", category: "ceket", priceTry: 2690, fabric: "%65 polyester, %35 viskon; astarlı", fit: "Normal kalıp, omuz vatkalı", colors: { Siyah: [2, 4, 6], Bej: [3, 5] } },
  { slug: "demo-kusakli-trenckot", title: "Kuşaklı trençkot", category: "trenckot", priceTry: 3490, compareAtTry: 4290, fabric: "%60 pamuk, %40 polyester; astarlı", fit: "Rahat kalıp, diz üstü boy", colors: { Bej: [7, 9, 11], Haki: [8, 10] }, soldOut: ["Haki/S"] },
  { slug: "demo-yuksek-bel-pantolon", title: "Yüksek bel palazzo pantolon", category: "pantolon", priceTry: 1190, fabric: "%70 viskon, %30 polyester", fit: "Bol paça, yüksek bel", colors: { Siyah: [12, 13], Ekru: [14, 6] } },
  { slug: "demo-pliseli-midi-etek", title: "Pliseli midi etek", category: "etek", priceTry: 990, fabric: "%100 polyester", fit: "Lastikli bel, midi boy", colors: { Pudra: [5, 1], Lacivert: [3, 2] } },
  { slug: "demo-saten-bluz", title: "Saten bluz", category: "bluz", priceTry: 890, fabric: "%100 polyester saten", fit: "Rahat kalıp", colors: { Ekru: [9, 7], Siyah: [4, 12] } },
  { slug: "demo-kapitone-mont", title: "Kapitone kısa mont", category: "mont", priceTry: 2990, fabric: "Dış: %100 naylon; dolgu: %100 polyester", fit: "Normal kalıp, kısa boy", colors: { Siyah: [10, 8], Bej: [11, 13] } },
  { slug: "demo-deri-gorunumlu-canta", title: "Deri görünümlü omuz çantası", category: "canta", priceTry: 1390, fabric: "Poliüretan (suni deri), astar %100 polyester", fit: "28 × 20 × 9 cm, ayarlanabilir askı", colors: { Siyah: [14, 6], Bej: [1, 3] }, sized: false },
];

function loadEnvLocal() {
  try {
    const raw = readFileSync(resolve(process.cwd(), ".env.local"), "utf8");
    for (const line of raw.split(/\r\n|\n|\r/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      if (!process.env[key]) process.env[key] = trimmed.slice(eq + 1).trim();
    }
  } catch {
    // optional when the variables are already exported
  }
}

function arg(name: string): string | null {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? null : process.argv[index + 1]?.trim() || null;
}

const flag = (name: string) => process.argv.includes(`--${name}`);

function descriptionHtml(product: DemoProduct): string {
  return [
    `<p>Demo ürün: mağazanın görünümünü denemek için eklendi, satışta değildir.</p>`,
    `<h3>Kumaş</h3><p>${product.fabric}</p>`,
    `<h3>Kalıp</h3><p>${product.fit}. Mankenin boyu 1,75 m, üzerindeki beden S.</p>`,
    `<h3>Bakım</h3><ul><li>30 °C'de tersten yıkayın</li><li>Ağartıcı kullanmayın</li><li>Düşük ısıda ütüleyin</li></ul>`,
  ].join("");
}

async function ensureType(
  boutiqueId: string,
  name: string,
  input: Parameters<typeof createVariantType>[1],
  dryRun: boolean,
) {
  const existing = (await listVariantTypes(boutiqueId)).find((type) => labelKey(type.name) === labelKey(name));
  if (existing) {
    const missing = input.values.filter(
      (value) => !existing.values.some((have) => labelKey(have.label) === labelKey(value.label)),
    );
    if (missing.length > 0) {
      throw new Error(`Option type "${name}" lacks ${missing.map((v) => v.label).join(", ")}; add them in Tanımlamalar first.`);
    }
    return existing;
  }
  if (dryRun) {
    console.log(`  would create option type ${name}`);
    return null;
  }
  console.log(`  + option type ${name}`);
  return createVariantType(boutiqueId, input);
}

async function main() {
  loadEnvLocal();
  const slug = arg("slug");
  const dryRun = flag("dry-run");
  if (!slug) throw new Error("Usage: --slug <store> [--dry-run] [--remove]");
  const supabase = getServerServiceSupabase();
  if (!supabase) throw new Error("Supabase service role is not configured (.env.local).");

  const { data: boutique, error } = await supabase.from("tr_boutiques").select("id, name").eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!boutique) throw new Error(`No store with slug "${slug}".`);
  const boutiqueId = String(boutique.id);
  console.log(`Store: ${boutique.name} (${slug})${dryRun ? " — dry run" : ""}`);

  const { data: tagged, error: taggedError } = await supabase
    .from("tr_products")
    .select("id, slug, title")
    .eq("boutique_id", boutiqueId)
    .contains("tags", [DEMO_TAG]);
  if (taggedError) throw taggedError;
  const demo = (tagged ?? []).filter((row) => String(row.slug ?? "").startsWith("demo-"));

  if (flag("remove")) {
    console.log(`${demo.length} demo product(s) to remove.`);
    for (const row of demo) {
      if (!dryRun) await deleteProductAdmin(String(row.id));
      console.log(`  - ${row.title}`);
    }
    return;
  }

  const categories = await listCategories(boutiqueId);
  const bySlug = new Map(categories.map((category) => [category.slug, category]));
  const missingCategories = [...new Set(PRODUCTS.map((p) => p.category))].filter((c) => !bySlug.has(c));
  if (missingCategories.length > 0) {
    throw new Error(`The store has no categories ${missingCategories.join(", ")} (needs the fashion tree).`);
  }

  const colorType = await ensureType(
    boutiqueId,
    "Renk",
    {
      name: "Renk",
      selectionStyle: "swatch",
      role: "color",
      hasPhotos: true,
      values: Object.entries(COLORS).map(([label, hex]) => ({ label, hex })),
    },
    dryRun,
  );
  const sizeType = await ensureType(
    boutiqueId,
    "Beden",
    { name: "Beden", selectionStyle: "list", role: "size", values: SIZES.map((label) => ({ label })) },
    dryRun,
  );

  const existingSlugs = new Set(demo.map((row) => String(row.slug)));
  let added = 0;
  for (const [index, product] of PRODUCTS.entries()) {
    if (existingSlugs.has(product.slug)) {
      console.log(`  = ${product.title} (already there)`);
      continue;
    }
    const sized = product.sized !== false;
    const colorNames = Object.keys(product.colors);
    const combos = colorNames.flatMap((color) =>
      sized ? SIZES.map((size) => ({ color, size })) : [{ color, size: null as string | null }],
    );
    const stockOf = (color: string, size: string | null) =>
      product.soldOut?.includes(`${color}/${size}`) ? 0 : 3 + ((index + (size ? SIZES.indexOf(size) : 0)) % 4);
    const images = [...new Set(colorNames.flatMap((color) => product.colors[color]!.map(IMG)))];
    const stock = combos.reduce((sum, combo) => sum + stockOf(combo.color, combo.size), 0);

    if (dryRun || !colorType || !sizeType) {
      console.log(`  would add ${product.title} — ${combos.length} variant(s), ${stock} in stock`);
      continue;
    }

    let createdId: string | null = null;
    try {
      const html = descriptionHtml(product);
      const row = await createProductAdmin({
        boutiqueId,
        title: product.title,
        category: product.category,
        description: `${product.fabric}. ${product.fit}.`,
        descriptionHtml: html,
        tags: [DEMO_TAG],
        sku: `DEMO-${String(index + 1).padStart(3, "0")}`,
        priceKurus: product.priceTry * 100,
        compareAtPriceKurus: product.compareAtTry ? product.compareAtTry * 100 : null,
        conditionLabel: "Yeni",
        images,
        stock,
        status: "available",
        sortOrder: index,
        productType: "advanced",
        fulfillmentType: "physical",
        slug: product.slug,
      });
      createdId = row.id;
      await setProductCategories({
        productId: row.id,
        boutiqueId,
        categoryIds: [bySlug.get(product.category)!.id],
        primaryId: bySlug.get(product.category)!.id,
      });
      const colorValue = (label: string) => colorType.values.find((v) => labelKey(v.label) === labelKey(label))!.id;
      const sizeValue = (label: string) => sizeType.values.find((v) => labelKey(v.label) === labelKey(label))!.id;
      await saveProductVariants({
        productId: row.id,
        boutiqueId,
        productImages: images,
        input: {
          typeIds: sized ? [colorType.id, sizeType.id] : [colorType.id],
          variants: combos.map((combo, comboIndex) => ({
            optionValueIds: combo.size ? [colorValue(combo.color), sizeValue(combo.size)] : [colorValue(combo.color)],
            sku: `DEMO-${String(index + 1).padStart(3, "0")}-${comboIndex + 1}`,
            barcode: null,
            priceKurus: null,
            stock: stockOf(combo.color, combo.size),
            images: product.colors[combo.color]!.map(IMG),
            active: true,
          })),
        },
      });
      added += 1;
      console.log(`  + ${product.title} — ${combos.length} variant(s)`);
    } catch (productError) {
      if (createdId) await deleteProductAdmin(createdId).catch(() => undefined);
      console.log(`  ✗ ${product.title}: ${productError instanceof Error ? productError.message : productError}`);
    }
  }
  console.log(`\nDone: ${added} added. Remove them before launch with --remove.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
