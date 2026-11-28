"use client";

import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { InstagramIcon } from "@/components/icons/InstagramIcon";
import { TrSoftWordmark } from "@/components/tr/boutique/soft/TrSoftWordmark";
import { useStorefrontTaxonomy } from "@/components/tr/boutique/TrBoutiqueTaxonomy";
import { TrIyzicoFooterPaymentBand } from "@/components/tr/TrIyzicoPaymentBadges";
import { TrPlatformCredit } from "@/components/tr/TrPlatformCredit";
import { resolveBoutiqueLogoUrl } from "@/lib/tr/boutiqueBrand";
import { resolveBoutiqueContactEmail } from "@/lib/tr/checkoutMode";
import {
  trBoutiqueAuthPath,
  trBoutiqueCartPath,
  trBoutiqueLegalPath,
  trBoutiquePath,
  trBoutiqueProductsPath,
} from "@/lib/tr/paths";
import { instagramProfileUrl } from "@/lib/tr/whatsapp";
import type { TrBoutiquePublic } from "@/types/tr-marketplace";

/** "905382532129" → "+90 538 253 21 29"; anything else as typed. */
function phoneLabel(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("90") && digits.length === 12) {
    return `+90 ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10)}`;
  }
  return phone;
}

const HEADING = "text-[12px] font-semibold tracking-[0.14em] text-[color:var(--soft-ink)] uppercase soft-caps";
const LINK =
  "text-[14px] text-[color:var(--soft-muted)] transition-colors duration-300 hover:text-[color:var(--soft-ink)]";

export function TrBoutiqueSoftFooter({ boutique }: { boutique: TrBoutiquePublic }) {
  const taxonomy = useStorefrontTaxonomy();
  const slug = boutique.slug;
  const logoUrl = resolveBoutiqueLogoUrl(boutique);
  const legal = (doc: string) => trBoutiqueLegalPath(slug, doc);
  const email = resolveBoutiqueContactEmail(boutique);
  const instagram = boutique.instagramHandle ? instagramProfileUrl(boutique.instagramHandle) : null;

  return (
    <footer className="mt-auto bg-[color:var(--soft-paper)]">
      <div className="mx-auto max-w-[1180px] px-5 pt-14 pb-8 md:px-8 md:pt-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-12">
          <div>
            <Link href={trBoutiquePath(slug)} aria-label={boutique.name} className="inline-block">
              {logoUrl ? (
                <Image src={logoUrl} alt={boutique.name} width={200} height={56} unoptimized className="h-11 w-auto object-contain" />
              ) : (
                <TrSoftWordmark name={boutique.name} className="h-11 text-[color:var(--soft-ink)]" />
              )}
            </Link>
            {boutique.description ? (
              <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-[color:var(--soft-muted)]">
                {boutique.description}
              </p>
            ) : null}
            <ul className="mt-5 space-y-2.5 text-[14px] text-[color:var(--soft-muted)]">
              {boutique.whatsappPhone ? (
                <li>
                  <a
                    href={`tel:+${boutique.whatsappPhone.replace(/\D/g, "")}`}
                    className="inline-flex items-center gap-2.5 transition-colors hover:text-[color:var(--soft-ink)]"
                  >
                    <Phone className="h-4 w-4" strokeWidth={1.7} />
                    {phoneLabel(boutique.whatsappPhone)}
                  </a>
                </li>
              ) : null}
              <li>
                <a
                  href={`mailto:${email}`}
                  className="inline-flex items-center gap-2.5 break-all transition-colors hover:text-[color:var(--soft-ink)]"
                >
                  <Mail className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                  {email}
                </a>
              </li>
              {boutique.physicalAddress ? (
                <li className="flex gap-2.5 leading-relaxed">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.7} />
                  {boutique.physicalAddress}
                </li>
              ) : null}
            </ul>
            {instagram ? (
              <a
                href={instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="mt-5 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[color:var(--soft-line)] bg-white transition-colors duration-300 hover:border-[color:var(--soft-ink)]"
              >
                <InstagramIcon className="h-[18px] w-[18px]" strokeWidth={1.7} />
              </a>
            ) : null}
          </div>

          <div>
            <h3 className={HEADING}>Kategoriler</h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link href={trBoutiqueProductsPath(slug)} className={LINK}>
                  Tüm ürünler
                </Link>
              </li>
              {taxonomy.roots().map((root) => (
                <li key={root.id}>
                  <Link href={trBoutiqueProductsPath(slug, { kategori: root.id })} className={LINK}>
                    {root.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className={HEADING}>Müşteri hizmetleri</h3>
            <ul className="mt-4 space-y-2.5">
              <li><Link href={trBoutiqueAuthPath(slug)} className={LINK}>Hesabım ve siparişlerim</Link></li>
              <li><Link href={trBoutiqueCartPath(slug)} className={LINK}>Sepetim</Link></li>
              <li><Link href={legal("iade")} className={LINK}>İade ve değişim</Link></li>
              <li><Link href={legal("on-bilgilendirme")} className={LINK}>Kargo ve teslimat</Link></li>
            </ul>
          </div>

          <div>
            <h3 className={HEADING}>Kurumsal</h3>
            <ul className="mt-4 space-y-2.5">
              <li><Link href={legal("kunye")} className={LINK}>Hakkımızda</Link></li>
              <li><Link href={legal("mesafeli-satis")} className={LINK}>Mesafeli satış sözleşmesi</Link></li>
              <li><Link href={legal("kvkk")} className={LINK}>KVKK aydınlatma metni</Link></li>
              <li><Link href={legal("gizlilik")} className={LINK}>Gizlilik ve güvenlik</Link></li>
              <li><Link href={legal("cerez")} className={LINK}>Çerez politikası</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-5 border-t border-[color:var(--soft-line)] pt-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-4">
            <p className="text-[12px] text-[color:var(--soft-muted)]">
              © {new Date().getFullYear()} {boutique.legalName ?? boutique.name}
            </p>
            <TrIyzicoFooterPaymentBand />
          </div>
          <TrPlatformCredit />
        </div>
      </div>
    </footer>
  );
}
