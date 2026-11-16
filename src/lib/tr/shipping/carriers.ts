import type { CarrierProvider } from "@/lib/tr/shipping/carrier";
import { basitKargoCarrier } from "@/lib/tr/shipping/providers/basitKargoCarrier";
import { getShippingProviderId } from "@/lib/tr/shipping/registry";
import type { TrShippingProviderId } from "@/types/tr-marketplace";

/**
 * Every carrier integration, by id. Typed as a full `Record` so that adding an id to
 * `TrShippingProviderId` does not compile until its implementation is listed here.
 */
const CARRIERS: Record<TrShippingProviderId, CarrierProvider> = {
  basitkargo: basitKargoCarrier,
};

export function getCarrierById(id: TrShippingProviderId): CarrierProvider {
  return CARRIERS[id];
}

/** The carrier integration of a boutique, or null when it ships by hand. */
export function getCarrier(boutiqueSlug: string): CarrierProvider | null {
  const id = getShippingProviderId(boutiqueSlug);
  return id ? CARRIERS[id] : null;
}
