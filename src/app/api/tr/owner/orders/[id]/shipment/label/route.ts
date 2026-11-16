import {
  requireOwnedBoutique,
  requireTrOwner,
} from "@/lib/tr/ownerAuth";
import { CarrierError, CarrierLabelGoneError } from "@/lib/tr/shipping/carrier";
import { wrapShipmentLabelHtml } from "@/lib/tr/shipping/labelHtml";
import { getBoutiqueShipmentLabel } from "@/lib/tr/shipping/ownerShipment";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/tr/owner/orders/[id]/shipment/label?boutiqueId=
 *
 * An SVG label (Basit Kargo) is also offered wrapped in a printable HTML page; any other
 * format a carrier delivers (a PDF, say) is passed through as it is.
 */
export async function GET(request: Request, context: RouteContext) {
  const authResult = await requireTrOwner(request);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const boutiqueId =
    new URL(request.url).searchParams.get("boutiqueId")?.trim() ?? "";
  const boutique = requireOwnedBoutique(authResult.auth, boutiqueId);
  if (!boutique) {
    return Response.json(
      { error: "Bu butik için yetkiniz yok." },
      { status: 403 },
    );
  }

  try {
    const label = await getBoutiqueShipmentLabel(boutique, id);
    if (
      /^image\/svg\+xml/i.test(label.contentType) &&
      typeof label.body === "string"
    ) {
      const accept = request.headers.get("accept") ?? "";
      if (/\btext\/html\b/i.test(accept)) {
        return new Response(wrapShipmentLabelHtml(label.body), {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Content-Disposition": `inline; filename="kargo-${id.slice(0, 8)}.html"`,
          },
        });
      }
      return new Response(label.body, {
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Content-Disposition": `inline; filename="kargo-${id.slice(0, 8)}.svg"`,
        },
      });
    }
    const extension = /^application\/pdf/i.test(label.contentType) ? ".pdf" : "";
    return new Response(Buffer.from(label.body), {
      headers: {
        "Content-Type": label.contentType,
        "Content-Disposition": `inline; filename="kargo-${id.slice(0, 8)}${extension}"`,
      },
    });
  } catch (error) {
    if (error instanceof CarrierLabelGoneError) {
      return Response.json(
        { error: error.message, order: error.order, stale: true },
        { status: 409 },
      );
    }
    if (error instanceof CarrierError) {
      return Response.json({ error: error.message }, { status: 502 });
    }
    const message =
      error instanceof Error ? error.message : "Etiket alınamadı.";
    const status = message.includes("bulunamadı") ? 404 : 400;
    return Response.json({ error: message }, { status });
  }
}
