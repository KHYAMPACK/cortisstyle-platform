import type { TrOrderWithItems } from "@/types/tr-marketplace";

/**
 * What any carrier needs to know about an order to make a shipment, worked out once and
 * independent of the carrier: who gets it, where, and how big the parcel is. A carrier
 * integration maps this to its own request. Pure — the parcel size needs the products'
 * desi, which the caller loads (`shipmentRequestData.ts`) and passes in.
 */

/** Desi assumed for a product that has none set (a small, light parcel). */
export const DEFAULT_PARCEL_DESI = 1;

export type CarrierShipmentLine = {
  name: string;
  /** The catalog product (or, when it was deleted, the order line) — a stable reference. */
  code: string;
  quantity: number;
  /** Desi of one unit. */
  desi: number;
};

export type CarrierShipmentRequest = {
  /** Our order id: what the carrier stores as the customer's reference. */
  reference: string;
  /** The short form shoppers and owners see ("A1B2C3D4"). */
  shortReference: string;
  recipient: {
    name: string;
    firstName: string;
    lastName: string;
    /** 10 digits without the country code or a leading 0 ("5321234567"); "" if unusable. */
    phone: string;
    email: string;
  };
  address: {
    city: string;
    district: string;
    /** Street, number, neighbourhood — `line1` and `line2` joined. */
    line: string;
    postalCode: string;
  };
  lines: CarrierShipmentLine[];
  /** Whole parcel, in desi (2 decimals at most). */
  totalDesi: number;
};

/**
 * A Turkish phone number as 10 national digits. Accepts "+90 532 123 45 67",
 * "0532 123 45 67", "905321234567", "5321234567"; anything else gives "".
 */
export function normalizeTrPhone(phone: string | null | undefined): string {
  let digits = (phone ?? "").replace(/\D/g, "");
  if (digits.startsWith("0090")) digits = digits.slice(4);
  else if (digits.startsWith("90") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  return /^[1-9]\d{9}$/.test(digits) ? digits : "";
}

/** "Ayşe Nur Yılmaz" → first "Ayşe Nur", last "Yılmaz". One word is a first name only. */
export function splitFullName(name: string): { firstName: string; lastName: string } {
  const words = name.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (words.length <= 1) return { firstName: words[0] ?? "", lastName: "" };
  return { firstName: words.slice(0, -1).join(" "), lastName: words[words.length - 1]! };
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** A usable desi: a finite number above 0, else null. */
function usableDesi(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

export function totalDesi(lines: readonly Pick<CarrierShipmentLine, "quantity" | "desi">[]): number {
  return round2(lines.reduce((sum, line) => sum + line.quantity * line.desi, 0));
}

/**
 * The carrier-neutral request for one boutique's part of an order. `desiByProductId`
 * holds each product's desi (null/absent = not set → `fallbackDesi`).
 */
export function buildCarrierShipmentRequest(
  order: TrOrderWithItems,
  boutiqueId: string,
  desiByProductId: ReadonlyMap<string, number | null>,
  fallbackDesi: number = DEFAULT_PARCEL_DESI,
): CarrierShipmentRequest {
  const address = order.shippingAddress;
  const lines: CarrierShipmentLine[] = order.items
    .filter((item) => item.boutiqueId === boutiqueId && item.quantity > 0)
    .map((item) => ({
      name: item.variantLabel ? `${item.title} (${item.variantLabel})` : item.title,
      code: item.productId ?? item.id,
      quantity: item.quantity,
      desi: usableDesi(item.productId ? desiByProductId.get(item.productId) : null) ?? fallbackDesi,
    }));

  const name = order.customerName.replace(/\s+/g, " ").trim();
  return {
    reference: order.id,
    shortReference: order.id.slice(0, 8).toUpperCase(),
    recipient: {
      name,
      ...splitFullName(name),
      phone: normalizeTrPhone(order.customerPhone),
      email: order.customerEmail.trim(),
    },
    address: {
      city: address.city.trim(),
      district: address.district.trim(),
      line: [address.line1, address.line2]
        .map((part) => (part ?? "").replace(/\s+/g, " ").trim())
        .filter(Boolean)
        .join(" "),
      postalCode: address.postalCode.trim(),
    },
    lines,
    totalDesi: totalDesi(lines),
  };
}
