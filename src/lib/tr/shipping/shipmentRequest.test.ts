import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCarrierShipmentRequest,
  DEFAULT_PARCEL_DESI,
  normalizeTrPhone,
  splitFullName,
  totalDesi,
} from "./shipmentRequest";
import type { TrOrderWithItems } from "@/types/tr-marketplace";

const item = (patch: Record<string, unknown>) => ({
  id: "line-1",
  boutiqueId: "b1",
  productId: "p1",
  title: "Zeytinyağı 2 LT",
  quantity: 1,
  variantLabel: null,
  ...patch,
});

const order = (patch: Record<string, unknown> = {}) =>
  ({
    id: "abcd1234-0000-0000-0000-000000000000",
    customerName: "  Ayşe   Nur  Yılmaz ",
    customerEmail: " ayse@example.com ",
    customerPhone: "+90 532 123 45 67",
    shippingAddress: {
      line1: "Atatürk Bulvarı No:1",
      line2: " Kat 3 ",
      district: "Altındağ ",
      city: " Ankara",
      postalCode: "06050",
      country: "TR",
    },
    items: [item({})],
    ...patch,
  }) as unknown as TrOrderWithItems;

describe("normalizeTrPhone", () => {
  it("reduces the usual ways of writing a Turkish number to 10 digits", () => {
    for (const written of [
      "+90 532 123 45 67",
      "0532 123 45 67",
      "905321234567",
      "5321234567",
      "(0532) 123-45-67",
      "00905321234567",
    ]) {
      assert.equal(normalizeTrPhone(written), "5321234567", written);
    }
  });

  it("gives an empty string for anything unusable", () => {
    assert.equal(normalizeTrPhone(null), "");
    assert.equal(normalizeTrPhone(""), "");
    assert.equal(normalizeTrPhone("12345"), "");
    assert.equal(normalizeTrPhone("0000000000"), "");
    assert.equal(normalizeTrPhone("+1 415 555 2671"), "");
  });
});

describe("splitFullName", () => {
  it("takes the last word as the surname", () => {
    assert.deepEqual(splitFullName("Ayşe Nur Yılmaz"), { firstName: "Ayşe Nur", lastName: "Yılmaz" });
    assert.deepEqual(splitFullName("Mert Ekiz"), { firstName: "Mert", lastName: "Ekiz" });
  });

  it("copes with one word and with nothing", () => {
    assert.deepEqual(splitFullName("Mert"), { firstName: "Mert", lastName: "" });
    assert.deepEqual(splitFullName("   "), { firstName: "", lastName: "" });
  });
});

describe("totalDesi", () => {
  it("adds quantity × desi and rounds to two decimals", () => {
    assert.equal(
      totalDesi([
        { quantity: 2, desi: 1.5 },
        { quantity: 1, desi: 0.333 },
      ]),
      3.33,
    );
    assert.equal(totalDesi([]), 0);
  });
});

describe("buildCarrierShipmentRequest", () => {
  it("collects recipient, address and parcel in one carrier-neutral shape", () => {
    const request = buildCarrierShipmentRequest(order(), "b1", new Map([["p1", 2]]));
    assert.equal(request.reference, "abcd1234-0000-0000-0000-000000000000");
    assert.equal(request.shortReference, "ABCD1234");
    assert.deepEqual(request.recipient, {
      name: "Ayşe Nur Yılmaz",
      firstName: "Ayşe Nur",
      lastName: "Yılmaz",
      phone: "5321234567",
      email: "ayse@example.com",
    });
    assert.deepEqual(request.address, {
      city: "Ankara",
      district: "Altındağ",
      line: "Atatürk Bulvarı No:1 Kat 3",
      postalCode: "06050",
    });
    assert.deepEqual(request.lines, [
      { name: "Zeytinyağı 2 LT", code: "p1", quantity: 1, desi: 2 },
    ]);
    assert.equal(request.totalDesi, 2);
  });

  it("uses the default desi for a product without one, a deleted product, or a bad value", () => {
    const o = order({
      items: [
        item({ id: "l1", productId: "p1" }),
        item({ id: "l2", productId: "p2", quantity: 2 }),
        item({ id: "l3", productId: null, title: "Silinmiş ürün" }),
        item({ id: "l4", productId: "p3" }),
      ],
    });
    const request = buildCarrierShipmentRequest(
      o,
      "b1",
      new Map<string, number | null>([
        ["p1", null],
        ["p3", -4],
      ]),
    );
    assert.deepEqual(
      request.lines.map((line) => line.desi),
      [DEFAULT_PARCEL_DESI, DEFAULT_PARCEL_DESI, DEFAULT_PARCEL_DESI, DEFAULT_PARCEL_DESI],
    );
    assert.equal(request.lines[2]!.code, "l3");
    assert.equal(request.totalDesi, 5);
    assert.equal(
      buildCarrierShipmentRequest(o, "b1", new Map(), 3).totalDesi,
      15,
    );
  });

  it("only includes the boutique's own lines, and names the variant", () => {
    const o = order({
      items: [
        item({ id: "l1", variantLabel: "Mavi / M" }),
        item({ id: "l2", boutiqueId: "other", productId: "p9" }),
      ],
    });
    const request = buildCarrierShipmentRequest(o, "b1", new Map([["p1", 1]]));
    assert.equal(request.lines.length, 1);
    assert.equal(request.lines[0]!.name, "Zeytinyağı 2 LT (Mavi / M)");
  });

  it("leaves the phone empty rather than inventing one", () => {
    const request = buildCarrierShipmentRequest(order({ customerPhone: null }), "b1", new Map());
    assert.equal(request.recipient.phone, "");
  });
});
