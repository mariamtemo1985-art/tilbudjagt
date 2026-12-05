import { ArrowRight, CalendarDays, ShieldCheck } from "lucide-react";
import { DEALS, type Deal } from "@/lib/deals";

type Language = "da" | "en" | "ar";

const campaign = DEALS.find(
  (deal) => deal.storeSlug === "topsko" && deal.campaign === true,
) as Deal | undefined;

const COPY: Record<
  Language,
  {
    kicker: string;
    title: string;
    text: string;
    price: string;
    oldPrice: string;
    shipping: string;
    dates: string;
    cta: string;
    note: string;
    imageAlt: string;
  }
> = {
  da: {
    kicker: "JULEKAMPAGNE · 7.–20. DECEMBER",
    title: "3 par sko for 396 kr.",
    text: "Vælg tre par fra Topskos udvalg til 198 kr. pr. par. Det billigste par trækkes automatisk fra, så du betaler 396 kr. for skoene. DAO-fragt koster 30 kr., så du betaler 426 kr. i alt med levering. Ingen rabatkode.",
    price: "396 kr.",
    oldPrice: "594 kr.",
    shipping: "+ 30 kr. fragt = 426 kr. med levering",
    dates: "7.–20. december 2026",
    cta: "Se kampagnen hos Topsko",
    note: "Reklamelink: TilbudJagt kan modtage provision, hvis du handler hos Topsko. Din pris ændres ikke.",
    imageAlt: "Tre par sko fra Topsko: leopardprint, lyse sneakers og sorte støvler",
  },
  en: {
    kicker: "HOLIDAY CAMPAIGN · 7–20 DECEMBER",
    title: "3 pairs of shoes for 396 kr.",
    text: "Choose three pairs from Topsko’s selection at 198 kr. per pair. The cheapest pair is deducted automatically, so you pay 396 kr. for the shoes. DAO shipping is 30 kr., so you pay 426 kr. in total with delivery. No discount code.",
    price: "396 kr.",
    oldPrice: "594 kr.",
    shipping: "+ 30 kr. shipping = 426 kr. delivered",
    dates: "7–20 December 2026",
    cta: "See the Topsko campaign",
    note: "Advertising link: TilbudJagt may receive a commission if you shop at Topsko. Your price does not change.",
    imageAlt: "Three pairs of shoes from Topsko: leopard print, light sneakers and black boots",
  },
  ar: {
    kicker: "حملة الأعياد · 7–20 ديسمبر",
    title: "3 أزواج أحذية بـ396 kr.",
    text: "اختاري ثلاثة أزواج من تشكيلة Topsko بسعر 198 kr. للزوج. يُخصم أرخص زوج تلقائيًا، فتدفعين 396 kr. للأحذية. شحن DAO يكلف 30 kr.، فتدفعين 426 kr. إجمالًا مع التوصيل. بدون كود خصم.",
    price: "396 kr.",
    oldPrice: "594 kr.",
    shipping: "+ 30 kr. شحن = 426 kr. مع التوصيل",
    dates: "7–20 ديسمبر 2026",
    cta: "شاهدي حملة Topsko",
    note: "رابط إعلاني: قد تحصل TilbudJagt على عمولة إذا تسوّقتِ من Topsko. سعرك لا يتغير.",
    imageAlt: "ثلاثة أزواج أحذية من Topsko: نقشة الفهد، حذاء رياضي فاتح، وحذاء أسود طويل",
  },
};

export default function TopskoCampaign({ lang = "da" }: { lang?: Language }) {
  if (!campaign) return null;
  const t = COPY[lang];
  const title =
    lang === "ar"
      ? campaign.titleAr ?? campaign.title
      : lang === "en"
        ? campaign.titleEn ?? campaign.title
        : campaign.title;

  return (
    <section className="wrap topsko-campaign" aria-labelledby="topsko-campaign-title">
      <div className="tc-head">
        <span className="tc-kicker">
          <CalendarDays size={14} /> {t.kicker}
        </span>
        <h2 id="topsko-campaign-title">{t.title}</h2>
        <p>{t.text}</p>
      </div>

      <div className="tc-card">
        <a
          className="tc-image"
          href={campaign.url}
          target="_blank"
          rel="sponsored nofollow noopener noreferrer"
          aria-label={title}
        >
          <img
            src={campaign.image}
            alt={t.imageAlt}
            width={1200}
            height={750}
            loading="lazy"
            decoding="async"
          />
          <span className="tc-badge">3 par</span>
        </a>

        <div className="tc-body">
          <span className="tc-store" translate="no">
            Topsko.dk
          </span>
          <div className="tc-info">
            <div className="tc-price">
              <strong>{t.price}</strong>
              <s>{t.oldPrice}</s>
            </div>
            <p className="tc-shipping">{t.shipping}</p>
            <p className="tc-dates">{t.dates}</p>
          </div>
          <a
            className="tc-cta"
            href={campaign.url}
            target="_blank"
            rel="sponsored nofollow noopener noreferrer"
          >
            {t.cta} <ArrowRight size={16} />
          </a>
          <p className="tc-note">
            <ShieldCheck size={13} /> {t.note}
          </p>
        </div>
      </div>
    </section>
  );
}
