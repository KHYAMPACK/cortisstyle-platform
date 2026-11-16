import { getServiceSupabase } from "@/lib/supabaseAdmin";
import {
  buildCarrierShipmentRequest,
  type CarrierShipmentRequest,
} from "@/lib/tr/shipping/shipmentRequest";
import type { TrOrderWithItems } from "@/types/tr-marketplace";

/**
 * Server side of `shipmentRequest.ts`: reads the desi of the order's products. A database
 * without the desi column (or a failed read) just means every product gets the default.
 */
export async function loadProductDesi(
  productIds: readonly string[],
): Promise<Map<string, number | null>> {
  const desi = new Map<string, number | null>();
  const ids = [...new Set(productIds)].filter(Boolean);
  if (ids.length === 0) return desi;

  const supabase = getServiceSupabase();
  if (!supabase) return desi;
  const { data, error } = await supabase
    .from("tr_products")
    .select("id, desi")
    .in("id", ids);
  if (error) {
    console.warn("[shipping] product desi lookup failed:", error.message);
    return desi;
  }
  for (const row of data ?? []) {
    const value = typeof row.desi === "number" ? row.desi : Number(row.desi);
    desi.set(String(row.id), Number.isFinite(value) ? value : null);
  }
  return desi;
}

/** The carrier-neutral shipment request for one boutique's part of an order. */
export async function loadCarrierShipmentRequest(
  order: TrOrderWithItems,
  boutiqueId: string,
): Promise<CarrierShipmentRequest> {
  const productIds = order.items
    .filter((item) => item.boutiqueId === boutiqueId && item.productId)
    .map((item) => item.productId as string);
  return buildCarrierShipmentRequest(order, boutiqueId, await loadProductDesi(productIds));
}
