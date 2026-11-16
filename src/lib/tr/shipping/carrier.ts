import type {
  TrOrderWithItems,
  TrShippingAddress,
  TrShippingProviderId,
} from "@/types/tr-marketplace";
import type { TrShippingRate } from "@/lib/tr/shipping/types";

/**
 * What the panel, checkout and order code need from a shipping carrier, whatever the
 * carrier is. A carrier integration is one object that implements this; the rest of the
 * app only ever talks to `ownerShipment.ts`, which picks the object for the boutique
 * (see `carriers.ts`). Nothing outside `providers/` should name a carrier.
 *
 * Carriers differ in how a label comes about — Basit Kargo is an aggregator (a draft,
 * a fee list per carrier, a prepaid balance, a waterfall over the cheapest carriers),
 * a direct carrier is usually one call — so the operations below are the *outcomes*
 * the app asks for, not the carrier's own steps. A carrier with nothing to choose
 * returns no rates and does its work in `fulfill`.
 */

export type CarrierBoutique = { id: string; slug: string };

/** A label may only be made for a paid (or sandbox) order that is not cancelled or refunded. */
export function orderMayCreateShipment(order: TrOrderWithItems): boolean {
  if (order.fulfillmentStatus === "cancelled") return false;
  if (order.paymentStatus === "refunded") return false;
  return (
    order.paymentStatus === "paid" ||
    order.paymentStatus === "sandbox" ||
    order.isSandbox
  );
}

/** Why a carrier call failed, in the terms the panel reacts to. */
export type CarrierFailureKind =
  | "balance"
  | "address"
  | "auth"
  | "rate_limit"
  | "unknown";

/** A failed call to a carrier. Carries the HTTP status so routes can pass it on. */
export class CarrierError extends Error {
  readonly status: number;
  readonly kind: CarrierFailureKind;

  constructor(message: string, status: number, kind: CarrierFailureKind = "unknown") {
    super(message);
    this.name = "CarrierError";
    this.status = status;
    this.kind = kind;
  }
}

/** The carrier no longer has the label we thought we had (cancelled on their side). */
export class CarrierLabelGoneError extends Error {
  readonly order: TrOrderWithItems;

  constructor(message: string, order: TrOrderWithItems) {
    super(message);
    this.name = "CarrierLabelGoneError";
    this.order = order;
  }
}

/** A printable label as the carrier delivers it (an SVG for Basit; a PDF may come later). */
export type CarrierLabel = {
  contentType: string;
  body: string | Uint8Array;
};

export interface CarrierProvider {
  readonly id: TrShippingProviderId;

  /** Opens the shipment at the carrier and lists the choices the owner may have. */
  createShipment(
    boutique: CarrierBoutique,
    orderId: string,
  ): Promise<{ order: TrOrderWithItems; rates: TrShippingRate[] }>;

  /** The carrier choices for an order that already has a shipment record. */
  listRates(
    boutique: CarrierBoutique,
    orderId: string,
  ): Promise<{ order: TrOrderWithItems; rates: TrShippingRate[] }>;

  /**
   * Gets a label without the owner choosing anything. Never throws for a carrier
   * failure: the reason is stored on the order (`shipment.block` / `lastError`) and the
   * order is returned. `null` only when nothing could be done at all.
   */
  fulfill(
    boutique: CarrierBoutique,
    orderId: string,
    options?: { manual?: boolean },
  ): Promise<TrOrderWithItems | null>;

  /** One more try after the owner corrected a rejected address. */
  retryAfterAddressEdit(
    boutique: CarrierBoutique,
    orderId: string,
    address: TrShippingAddress,
  ): Promise<TrOrderWithItems>;

  /** Withdraws the label (the shipment record stays, so a new label can be made). */
  cancelLabel(
    boutique: CarrierBoutique,
    orderId: string,
  ): Promise<{ order: TrOrderWithItems }>;

  /** The order was cancelled: drop the label and the shipment at the carrier. */
  cancelForCancelledOrder(boutique: CarrierBoutique, orderId: string): Promise<void>;

  /** The printable label. Throws `CarrierLabelGoneError` if the carrier dropped it. */
  getLabel(boutique: CarrierBoutique, orderId: string): Promise<CarrierLabel>;

  /** Brings one order's shipment up to date from the carrier. Never throws. */
  refreshOrder(
    boutiqueSlug: string,
    order: TrOrderWithItems,
  ): Promise<TrOrderWithItems>;

  /** The same for a list of orders (a few at a time). */
  refreshOrders(
    boutiqueSlug: string,
    orders: TrOrderWithItems[],
  ): Promise<TrOrderWithItems[]>;
}
