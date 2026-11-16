import { createOrderConfirmToken } from "@/lib/tr/commerce/orderConfirmToken";
import type {
  CarrierBoutique,
  CarrierLabel,
  CarrierProvider,
} from "@/lib/tr/shipping/carrier";
import { getCarrier } from "@/lib/tr/shipping/carriers";
import type { TrShippingRate } from "@/lib/tr/shipping/types";
import { trBoutiqueOrderTrackingPath } from "@/lib/tr/paths";
import type { TrOrderWithItems, TrShippingAddress } from "@/types/tr-marketplace";

/**
 * The one door to a boutique's shipping carrier. Routes, checkout and payment code call
 * these; each picks the boutique's carrier (`carriers.ts`) and hands over. A boutique
 * with no carrier integration ships by hand, so the reads return what they were given
 * and the writes say so. The carrier-specific work lives in `providers/`.
 */

const NO_INTEGRATION = "Bu butik için kargo entegrasyonu yok.";

function requireCarrier(boutiqueSlug: string): CarrierProvider {
  const carrier = getCarrier(boutiqueSlug);
  if (!carrier) throw new Error(NO_INTEGRATION);
  return carrier;
}

export function shopperTrackingPath(
  boutiqueSlug: string,
  orderId: string,
): string {
  return trBoutiqueOrderTrackingPath(boutiqueSlug, orderId, {
    token: createOrderConfirmToken(orderId),
  });
}

export async function createBoutiqueShipment(
  boutique: CarrierBoutique,
  orderId: string,
): Promise<{ order: TrOrderWithItems; rates: TrShippingRate[] }> {
  return requireCarrier(boutique.slug).createShipment(boutique, orderId);
}

export async function listBoutiqueShipmentRates(
  boutique: CarrierBoutique,
  orderId: string,
): Promise<{ order: TrOrderWithItems; rates: TrShippingRate[] }> {
  return requireCarrier(boutique.slug).listRates(boutique, orderId);
}

export async function cancelBoutiqueShipmentBarcode(
  boutique: CarrierBoutique,
  orderId: string,
): Promise<{ order: TrOrderWithItems }> {
  return requireCarrier(boutique.slug).cancelLabel(boutique, orderId);
}

/** Order cancelled in the panel: drop the carrier's label and shipment, if there is a carrier. */
export async function cancelLiveShipmentForCancelledOrder(
  boutique: CarrierBoutique,
  orderId: string,
): Promise<void> {
  const carrier = getCarrier(boutique.slug);
  if (!carrier) return;
  await carrier.cancelForCancelledOrder(boutique, orderId);
}

export async function getBoutiqueShipmentLabel(
  boutique: CarrierBoutique,
  orderId: string,
): Promise<CarrierLabel> {
  return requireCarrier(boutique.slug).getLabel(boutique, orderId);
}

/** Brings the order's shipment up to date from the carrier; a boutique with no carrier gets the order back. */
export async function refreshCarrierOrder(
  boutiqueSlug: string,
  order: TrOrderWithItems,
): Promise<TrOrderWithItems> {
  const carrier = getCarrier(boutiqueSlug);
  return carrier ? carrier.refreshOrder(boutiqueSlug, order) : order;
}

export async function refreshCarrierShipmentsForOrders(
  boutiqueSlug: string,
  orders: TrOrderWithItems[],
): Promise<TrOrderWithItems[]> {
  const carrier = getCarrier(boutiqueSlug);
  return carrier ? carrier.refreshOrders(boutiqueSlug, orders) : orders;
}

/** Gets a label for a paid order without the owner choosing; null when there is no carrier. */
export async function autoFulfillPaidShipment(
  boutique: CarrierBoutique,
  orderId: string,
  options?: { manual?: boolean },
): Promise<TrOrderWithItems | null> {
  const carrier = getCarrier(boutique.slug);
  if (!carrier) return null;
  return carrier.fulfill(boutique, orderId, options);
}

export async function retryShipmentAfterAddressEdit(
  boutique: CarrierBoutique,
  orderId: string,
  nextAddress: TrShippingAddress,
): Promise<TrOrderWithItems> {
  return requireCarrier(boutique.slug).retryAfterAddressEdit(
    boutique,
    orderId,
    nextAddress,
  );
}
