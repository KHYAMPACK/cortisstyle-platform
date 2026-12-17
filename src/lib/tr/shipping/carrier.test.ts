import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CarrierError, CarrierLabelGoneError, orderMayCreateShipment } from "./carrier";
import { getCarrier, getCarrierById } from "./carriers";
import {
  autoFulfillPaidShipment,
  cancelLiveShipmentForCancelledOrder,
  createBoutiqueShipment,
  getBoutiqueShipmentLabel,
  refreshCarrierOrder,
  refreshCarrierShipmentsForOrders,
  retryShipmentAfterAddressEdit,
} from "./ownerShipment";
import { BasitKargoError } from "./providers/basitKargo";
import { BasitLabelGoneError, basitKargoCarrier } from "./providers/basitKargoCarrier";
import { getShippingProviderId, isShippingProviderId } from "./registry";
import type { TrOrderWithItems } from "@/types/tr-marketplace";

const order = (patch: Partial<TrOrderWithItems> = {}) =>
  ({
    id: "11111111-2222-3333-4444-555555555555",
    paymentStatus: "paid",
    fulfillmentStatus: "created",
    isSandbox: false,
    items: [],
    ...patch,
  }) as unknown as TrOrderWithItems;

describe("carrier errors", () => {
  it("Basit Kargo's error is a CarrierError that keeps its status and classification", () => {
    const balance = new BasitKargoError("Bakiye yetersiz", 400);
    assert.ok(balance instanceof CarrierError);
    assert.ok(balance instanceof Error);
    assert.equal(balance.name, "BasitKargoError");
    assert.equal(balance.status, 400);
    assert.equal(balance.kind, "balance");
    assert.equal(new BasitKargoError("x", 401).kind, "auth");
    assert.equal(new BasitKargoError("x", 429).kind, "rate_limit");
    assert.equal(new BasitKargoError("Bu adrese teslimat yok", 400).kind, "address");
    assert.equal(new BasitKargoError("başka bir şey", 500).kind, "unknown");
  });

  it("a generic CarrierError defaults to an unknown kind", () => {
    const error = new CarrierError("boom", 502);
    assert.equal(error.kind, "unknown");
    assert.equal(error.status, 502);
  });

  it("Basit's label-gone error is a CarrierLabelGoneError carrying the order", () => {
    const gone = new BasitLabelGoneError(order());
    assert.ok(gone instanceof CarrierLabelGoneError);
    assert.equal(gone.name, "BasitLabelGoneError");
    assert.match(gone.message, /Basit Kargo/);
    assert.equal(gone.order.id, "11111111-2222-3333-4444-555555555555");
  });
});

describe("orderMayCreateShipment", () => {
  it("allows paid and sandbox orders, never cancelled or refunded ones", () => {
    assert.equal(orderMayCreateShipment(order()), true);
    assert.equal(orderMayCreateShipment(order({ paymentStatus: "sandbox" })), true);
    assert.equal(orderMayCreateShipment(order({ paymentStatus: "pending", isSandbox: true })), true);
    assert.equal(orderMayCreateShipment(order({ paymentStatus: "pending" })), false);
    assert.equal(orderMayCreateShipment(order({ paymentStatus: "failed" })), false);
    assert.equal(orderMayCreateShipment(order({ paymentStatus: "refunded" })), false);
    assert.equal(orderMayCreateShipment(order({ fulfillmentStatus: "cancelled" })), false);
  });
});

describe("carrier lookup", () => {
  it("finds Basit Kargo for lilabutik, whatever the casing, and nothing for a hand-shipping store", () => {
    assert.equal(getCarrier("lilabutik"), basitKargoCarrier);
    assert.equal(getCarrier(" LilaButik ")?.id, "basitkargo");
    assert.equal(getCarrier("ornek-dukkan"), null);
    assert.equal(getCarrier(""), null);
  });

  it("every provider id has an implementation", () => {
    const id = getShippingProviderId("lilabutik");
    assert.ok(id);
    assert.equal(getCarrierById(id).id, id);
  });

  it("recognises provider ids when reading them back from the database", () => {
    assert.equal(isShippingProviderId("basitkargo"), true);
    assert.equal(isShippingProviderId("yurtici"), false);
    assert.equal(isShippingProviderId(null), false);
    assert.equal(isShippingProviderId(undefined), false);
    assert.equal(isShippingProviderId("toString"), false);
  });
});

describe("a store with no carrier integration", () => {
  const manual = { id: "b1", slug: "ornek-dukkan" };

  it("reads give back what they were given", async () => {
    const o = order();
    assert.equal(await refreshCarrierOrder("ornek-dukkan", o), o);
    const list = [o];
    assert.equal(await refreshCarrierShipmentsForOrders("ornek-dukkan", list), list);
  });

  it("auto-fulfilment does nothing, and cancelling a live shipment is a no-op", async () => {
    assert.equal(await autoFulfillPaidShipment(manual, "o1"), null);
    assert.equal(await cancelLiveShipmentForCancelledOrder(manual, "o1"), undefined);
  });

  it("actions that need a carrier say there is none", async () => {
    await assert.rejects(createBoutiqueShipment(manual, "o1"), /entegrasyonu yok/);
    await assert.rejects(getBoutiqueShipmentLabel(manual, "o1"), /entegrasyonu yok/);
    await assert.rejects(
      retryShipmentAfterAddressEdit(manual, "o1", {
        line1: "x",
        city: "Ankara",
        district: "Çankaya",
        postalCode: "06000",
        country: "TR",
      }),
      /entegrasyonu yok/,
    );
  });
});
