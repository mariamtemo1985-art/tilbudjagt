"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import CookieSettingsLink from "@/components/cookie-settings-link";
import {
  ArrowRight, Bell, BookOpen, CalendarDays, Check, Heart, ShieldCheck,
  Menu, Tag, X, Zap,
} from "lucide-react";
import { STORES, getStoreCategoryLabel } from "@/lib/stores";
import { isIndexableStore } from "@/lib/indexable-stores";
import { sortStoresByCommission } from "@/lib/store-commissions";
import AdSlot from "@/components/AdSlot";
import SponsoredBanner from "@/components/SponsoredBanner";
import StoreLogo from "@/components/store-logo";
import BlackFridayStrip from "@/components/pages/black-friday-strip";
import TopskoCampaign from "@/components/pages/topsko-campaign";
import GuideHighlights from "@/components/pages/guide-highlights";

type Language = "da" | "en" | "ar";
const LANG_KEY = "tilbudjagt_lang";

const copy = {
  da: {
    tagline: "Jagten på de bedste tilbud starter her",
    search: "Søg butik, fx Netto, Elgiganten, JYSK…",
    categories: "Kategorier", storesTitle: "Butikker i oversigten",
    allStores: "Se alle butikker", safe: "Trygge og tydelige links",
    hero: "De stærke tilbud. Samlet ét sted.",
    heroText: "Find butikker og tilbud i Danmark. Vi viser kun priser, når de kommer fra butikken selv.",
    explore: "Se butikker", hot: "Sådan virker det",
    howTitle: "Sådan virker TilbudJagt",
    howText: "Vi samler butikker og godkendte partnere. Når en butik deler sine priser med os, viser vi dem – ellers linker vi direkte uden at gætte.",
    partnerTitle: "Udvalgt partner", partnerText: "Bazta DK er vores udvalgte partner. Se alle godkendte partnere nedenfor.",
    partnerCta: "Besøg Bazta",
    partnerDisclosure: "Reklamelinks: TilbudJagt kan modtage provision, hvis du klikker på et partnerlink og handler hos partneren. Din pris ændres ikke.",
    vipTitle: "Gratis tilbudsbrev", vipText: "Få udvalgte tilbud, rabatkoder og guides fra danske butikker i din indbakke.",
    vipList: ["Udvalgte tilbud fra danske butikker", "Rabatkoder og praktiske guides", "Gratis tilmelding – afmeld når som helst"],
    close: "Luk", login: "Log ind", account: "Opret konto",
    footer: "TilbudJagt gør det lettere at finde butikker og tilbud. Tjek altid pris og vilkår hos butikken.",
    partnerLabel: "Godkendt partner", directoryLabel: "Direkte link",
    noOffers: "Ingen verificerede tilbud endnu – vi viser dem, når butikken deler sine data.",
    eyebrow: "DANMARKS BUTIKSOVERSIGT",
    storesEyebrow: "BUTIKKER", partnerEyebrow: "PARTNER",
    visit: "Besøg", storeInfo: "Butiksinfo", newTab: "åbner butikkens hjemmeside i ny fane",
    navProducts: "Produkter", navGuides: "Guides", navAbout: "Om os", navContact: "Kontakt",
    menu: "Menu", language: "Sprog", footerAria: "Footerlinks",
    vipWaitlistTitle: "Tilmeld tilbudsbrevet",
    vipWaitlistText: "Skriv din e-mail, så sender vi et gratis tilbudsbrev med relevante tilbud og guides. Ingen konto, ingen betaling.",
    emailLabel: "E-mail", emailPlaceholder: "Din e-mailadresse",
    consent: "Jeg accepterer at modtage TilbudJagts gratis tilbudsbrev med udvalgte tilbud, rabatkoder og guides.",
    submit: "Tilmeld", sending: "Sender…", success: "Tak! Du er nu på listen. Tjek din indbakke for velkomstmailen.", already: "Du er allerede tilmeldt tilbudsbrevet.", error: "Kunne ikke sende endnu. Prøv igen senere.",
    vipEyebrow: "GRATIS TILBUDSBREV", vipCta: "Tilmeld gratis", vipPrice: "Gratis", perMonth: "",
    vipModalNote: "Tilmeldingen er gratis og uden betaling. Du kan afmelde dig når som helst.",
    footerProducts: "Produkter", footerStores: "Butikker", footerGuides: "Guides", footerAbout: "Om os",
    footerAds: "Annoncering", footerContact: "Kontakt", footerPrivacy: "Privatlivspolitik",
    footerTerms: "Vilkår", footerCookies: "Cookies",
    homeEyebrow: "REDAKTIONEL GUIDE",
    homeTitle: "Find et bedre tilbud – ikke bare en lavere pris.",
    homeText: "TilbudJagt er en dansk redaktionel guide til tilbud, priser og smartere indkøb. Vi forklarer, hvad du bør kontrollere, før du køber, og viser tydeligt, når et link kan give os provision.",
    homePrimary: "Læs vores guides",
    homeSecondary: "Se butikker",
    homeTrust: ["Dansk redaktionelt fokus", "Tydelig reklamemærkning", "Ingen opdigtede priser"],
    methodEyebrow: "SÅDAN VURDERER VI",
    methodTitle: "Fire tjek, før et tilbud er værd at følge",
    methodIntro: "Et nedsat prisskilt er ikke nok. Vi ser på pris, vilkår og butikkens oplysninger, før vi kalder noget et godt tilbud.",
    methodSteps: [
      { title: "1. Sammenlign prisen", text: "Se på førpris, enhedspris og den pris, du faktisk kan købe varen til i dag." },
      { title: "2. Læs vilkårene", text: "Tjek levering, lager, retur og garanti, før du lægger varen i kurven." },
      { title: "3. Kontrollér butikken", text: "Læs butikkens egne oplysninger og find ud af, om linket giver provision." },
      { title: "4. Køb med overblik", text: "Brug en liste, og lad et dårligt tilbud gå. Der kommer nye tilbud." },
    ],
    methodLink: "Læs vores redaktionelle principper",
    homeStoresTitle: "Udvalgte butikker",
    homeStoresText: "Et lille udvalg af butikker med butiksinfo og købsguide. Se hele oversigten for alle butikker og kategorier.",
    homeStoresAll: "Se alle butikker",
    editorialEyebrow: "OM REDAKTIONEN",
    editorialTitle: "Vi forklarer, hvad du skal tjekke – før du køber.",
    editorialText: "TilbudJagt samler ikke bare links. Vi skriver guides om priser, retur, levering og de faldgruber, der gør et tilbud mindre godt, end det ser ud.",
    editorialByline: "Ansvarlig udgiver: Mariam Sabri Temo",
    editorialLink: "Læs om vores arbejde",
    editorialPoints: ["Vi skriver selv vores guides", "Vi viser dato og ansvarlig udgiver", "Vi retter fejl, når vi opdager dem"],
  },
  en: {
    tagline: "The hunt for great deals starts here",
    search: "Search a store, e.g. Netto, Elgiganten, JYSK…",
    categories: "Categories", storesTitle: "Stores in the directory",
    allStores: "See all stores", safe: "Clear and safer links",
    hero: "The best deals. All in one place.",
    heroText: "Find Danish stores and deals. We only show prices when the store itself provides them.",
    explore: "Browse stores", hot: "How it works",
    howTitle: "How TilbudJagt works",
    howText: "We collect stores and approved partners. When a store shares its prices, we show them – otherwise we link directly without guessing.",
    partnerTitle: "Featured partner", partnerText: "Bazta DK is our featured partner. See all approved partners below.",
    partnerCta: "Visit Bazta",
    partnerDisclosure: "Affiliate links: TilbudJagt may receive a commission if you click a partner link and buy from that partner. Your price does not change.",
    vipTitle: "Free deals newsletter", vipText: "Get selected offers, discount codes and guides from Danish shops in your inbox.",
    vipList: ["Selected offers from Danish shops", "Discount codes and practical guides", "Free signup – unsubscribe anytime"],
    close: "Close", login: "Log in", account: "Create account",
    footer: "TilbudJagt makes it easier to find stores and deals. Always check prices and terms with the retailer.",
    partnerLabel: "Approved partner", directoryLabel: "Direct link",
    noOffers: "No verified offers yet – we show them when the store shares its data.",
    eyebrow: "DENMARK'S STORE DIRECTORY",
    storesEyebrow: "STORES", partnerEyebrow: "PARTNER",
    visit: "Visit", storeInfo: "Store info", newTab: "opens the store website in a new tab",
    navProducts: "Products", navGuides: "Guides", navAbout: "About us", navContact: "Contact",
    menu: "Menu", language: "Language", footerAria: "Footer links",
    vipWaitlistTitle: "Join the newsletter",
    vipWaitlistText: "Enter your email and we will send a free newsletter with relevant offers and guides. No account, no payment.",
    emailLabel: "Email", emailPlaceholder: "Your email address",
    consent: "I agree to receive the free TilbudJagt newsletter with selected offers, discount codes and guides.",
    submit: "Sign up", sending: "Sending…", success: "Thanks! You are on the list. Check your inbox for the welcome email.", already: "You're already subscribed to the newsletter.", error: "Could not send yet. Please try again later.",
    vipEyebrow: "FREE NEWSLETTER", vipCta: "Join for free", vipPrice: "Free", perMonth: "",
    vipModalNote: "Signup is free with no payment. You can unsubscribe at any time.",
    footerProducts: "Products", footerStores: "Stores", footerGuides: "Guides", footerAbout: "About us",
    footerAds: "Advertising", footerContact: "Contact", footerPrivacy: "Privacy policy",
    footerTerms: "Terms", footerCookies: "Cookies",
    homeEyebrow: "EDITORIAL GUIDE",
    homeTitle: "Find a better deal — not just a lower price.",
    homeText: "TilbudJagt is a Danish editorial guide to offers, prices and smarter shopping. We explain what to check before you buy and clearly label links that may earn us a commission.",
    homePrimary: "Read our guides",
    homeSecondary: "Browse stores",
    homeTrust: ["Danish editorial focus", "Clear advertising labels", "No invented prices"],
    methodEyebrow: "HOW WE ASSESS A DEAL",
    methodTitle: "Four checks before a deal is worth following",
    methodIntro: "A discounted price tag is not enough. We look at price, terms and the store's own information before calling something a good deal.",
    methodSteps: [
      { title: "1. Compare the price", text: "Check the previous price, unit price and the price you can actually buy at today." },
      { title: "2. Read the terms", text: "Check delivery, stock, returns and warranty before you add the item to your basket." },
      { title: "3. Check the store", text: "Read the store's own information and see whether the link may earn us a commission." },
      { title: "4. Buy with a plan", text: "Use a list and let a weak offer go. New offers will come." },
    ],
    methodLink: "Read our editorial principles",
    homeStoresTitle: "Selected stores",
    homeStoresText: "A small selection of stores with store information and a buying guide. See the full directory for every store and category.",
    homeStoresAll: "See all stores",
    editorialEyebrow: "ABOUT THE EDITORIAL TEAM",
    editorialTitle: "We explain what to check before you buy.",
    editorialText: "TilbudJagt does more than collect links. We write guides about prices, returns, delivery and the pitfalls that can make an offer worse than it looks.",
    editorialByline: "Publisher: Mariam Sabri Temo",
    editorialLink: "Read how we work",
    editorialPoints: ["We write our own guides", "We show the date and responsible publisher", "We correct mistakes when we find them"],
  },
  ar: {
    tagline: "صيد أفضل العروض يبدأ من هون",
    search: "ابحث عن متجر، مثل Netto أو Elgiganten أو JYSK…",
    categories: "التصنيفات", storesTitle: "متاجر في الدليل",
    allStores: "شاهد كل المتاجر", safe: "روابط واضحة وموثوقة",
    hero: "أقوى العروض… كلها بمكان واحد.",
    heroText: "اكتشف المتاجر والعروض في الدنمارك. لا نعرض الأسعار إلا عندما يوفّرها المتجر نفسه.",
    explore: "استعرض المتاجر", hot: "كيف يعمل",
    howTitle: "كيف تعمل TilbudJagt",
    howText: "نجمع المتاجر والشركاء المعتمدين. عندما يشارك المتجر أسعاره نعرضها، وإلا نضع رابطًا مباشرًا دون تخمين.",
    partnerTitle: "شريك مختار", partnerText: "Bazta DK هو شريكنا المختار. شاهد جميع الشركاء المعتمدين أدناه.",
    partnerCta: "زيارة Bazta",
    partnerDisclosure: "روابط تسويق بالعمولة: قد تحصل TilbudJagt على عمولة إذا ضغطت على رابط شريك وأتممت شراءً لديه. السعر عليك لا يتغير.",
    vipTitle: "نشرة العروض المجانية", vipText: "تصلك عروض مختارة وأكواد خصم وأدلة من متاجر دنماركية إلى بريدك.",
    vipList: ["عروض مختارة من متاجر دنماركية", "أكواد خصم وأدلة عملية", "تسجيل مجاني – إلغاء متى شئت"],
    close: "إغلاق", login: "تسجيل الدخول", account: "إنشاء حساب",
    footer: "TilbudJagt تساعدك تكتشف المتاجر والعروض. تحقق دائماً من السعر والشروط عند المتجر.",
    partnerLabel: "شريك معتمد", directoryLabel: "رابط مباشر",
    noOffers: "لا توجد عروض مؤكدة بعد – نعرضها عندما يشارك المتجر بياناته.",
    eyebrow: "دليل المتاجر في الدنمارك",
    storesEyebrow: "المتاجر", partnerEyebrow: "شريك",
    visit: "زيارة", storeInfo: "تفاصيل المتجر", newTab: "يفتح موقع المتجر في تبويب جديد",
    navProducts: "المنتجات", navGuides: "الأدلة", navAbout: "من نحن", navContact: "اتصل بنا",
    menu: "القائمة", language: "اللغة", footerAria: "روابط الفوتر",
    vipWaitlistTitle: "سجّلي في النشرة",
    vipWaitlistText: "أدخلي بريدك لنرسل نشرة مجانية بعروض وأدلة مناسبة. بدون حساب وبدون دفع.",
    emailLabel: "البريد الإلكتروني", emailPlaceholder: "بريدك الإلكتروني",
    consent: "أوافق على تلقي نشرة TilbudJagt المجانية بعروض مختارة وأكواد خصم وأدلة.",
    submit: "تسجيل", sending: "جارٍ الإرسال…", success: "شكرًا! أنت الآن في القائمة. تحققي من بريدك لرسالة الترحيب.", already: "أنت مشترك بالفعل في النشرة.", error: "لم نتمكن من الإرسال بعد. حاولي لاحقًا.",
    vipEyebrow: "نشرة مجانية", vipCta: "سجّل مجانًا", vipPrice: "مجانًا", perMonth: "",
    vipModalNote: "التسجيل مجاني وبدون دفع. يمكنك إلغاء الاشتراك متى شئت.",
    footerProducts: "المنتجات", footerStores: "المتاجر", footerGuides: "الأدلة", footerAbout: "من نحن",
    footerAds: "الإعلان", footerContact: "اتصل بنا", footerPrivacy: "سياسة الخصوصية",
    footerTerms: "الشروط", footerCookies: "الكوكيز",
    homeEyebrow: "دليل تحريري",
    homeTitle: "ابحث عن عرض أفضل، لا عن سعر أقل فقط.",
    homeText: "TilbudJagt دليل دنماركي تحريري للعروض والأسعار والتسوق الذكي. نشرح ما يجب أن تتحقق منه قبل الشراء، ونوضح بوضوح متى قد يعطينا الرابط عمولة.",
    homePrimary: "اقرأ الأدلة",
    homeSecondary: "استعرض المتاجر",
    homeTrust: ["تركيز تحريري دنماركي", "وسم واضح للإعلانات", "لا أسعار مختلقة"],
    methodEyebrow: "كيف نقيّم العرض",
    methodTitle: "أربعة فحوص قبل أن يستحق العرض المتابعة",
    methodIntro: "لافتة السعر المخفض ليست كافية. ننظر إلى السعر والشروط ومعلومات المتجر قبل أن نسمي شيئًا عرضًا جيدًا.",
    methodSteps: [
      { title: "1. قارن السعر", text: "تحقق من السعر السابق وسعر الوحدة والسعر الذي يمكنك الشراء به فعلاً اليوم." },
      { title: "2. اقرأ الشروط", text: "تحقق من التوصيل والمخزون والإرجاع والضمان قبل إضافة المنتج إلى السلة." },
      { title: "3. تحقق من المتجر", text: "اقرأ معلومات المتجر نفسه واعرف ما إذا كان الرابط قد يعطينا عمولة." },
      { title: "4. اشترِ بخطة", text: "استخدم قائمة، واترك العرض الضعيف. ستأتي عروض جديدة." },
    ],
    methodLink: "اقرأ مبادئنا التحريرية",
    homeStoresTitle: "متاجر مختارة",
    homeStoresText: "مجموعة صغيرة من المتاجر مع معلومات ودليل شراء. شاهد الدليل الكامل لكل المتاجر والتصنيفات.",
    homeStoresAll: "شاهد كل المتاجر",
    editorialEyebrow: "عن فريق التحرير",
    editorialTitle: "نشرح ما يجب التحقق منه قبل الشراء.",
    editorialText: "TilbudJagt لا تجمع الروابط فقط. نكتب أدلة عن الأسعار والإرجاع والتوصيل والمزالق التي قد تجعل العرض أسوأ مما يبدو.",
    editorialByline: "الناشر: مريم صبري تيمو",
    editorialLink: "اقرأ كيف نعمل",
    editorialPoints: ["نكتب أدلتنا بأنفسنا", "نعرض التاريخ والناشر المسؤول", "نصحح الأخطاء عندما نكتشفها"],
  },
} as const;

const bazta = STORES.find((store) => store.slug === "bazta-dk")!;
const partners = sortStoresByCommission(
  STORES.filter(
    (store) => store.status === "partner" && isIndexableStore(store.slug),
  ),
);
const HOME_STORE_SLUGS = [
  "power",
  "elgiganten",
  "proshop",
  "matas",
  "jysk",
  "netto",
  "boozt",
  "sephora",
  "topsko",
  "dyson",
  "global-urban-jewelry",
  "gucca",
];
const homeStores = HOME_STORE_SLUGS.map((slug) =>
  STORES.find((store) => store.slug === slug),
).filter((store): store is (typeof STORES)[number] => Boolean(store));

type HomePageProps = {
  initialLang?: Language;
  forcedLang?: boolean;
  categoryLinks?: { slug: string; h1: string; count: number }[];
};

export default function HomePage({
  initialLang = "da",
  forcedLang = false,
  categoryLinks = [],
}: HomePageProps) {
  const [lang, setLang] = useState<Language>(initialLang);
  const [langReady, setLangReady] = useState(forcedLang);
  useEffect(() => {
    if (forcedLang) return;
    const saved = window.localStorage.getItem(LANG_KEY);
    if (saved === "da" || saved === "en" || saved === "ar") setLang(saved);
    setLangReady(true);
  }, [forcedLang]);
  useEffect(() => {
    if (!langReady) return;
    if (!forcedLang) {
      window.localStorage.setItem(LANG_KEY, lang);
      document.cookie = `${LANG_KEY}=${lang}; path=/; max-age=31536000; SameSite=Lax`;
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    window.dispatchEvent(new CustomEvent("tilbudjagt:langchange", { detail: lang }));
  }, [lang, langReady, forcedLang]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [newsletterStatus, setNewsletterStatus] = useState("");
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const newsletterSubmittingRef = useRef(false);
  const t = copy[lang];
  const rtl = lang === "ar";
  const localHref = (path: string) => {
    if (!forcedLang) return path;
    if (path === "/") return `/${initialLang}`;
    if (path.startsWith("/#")) return `/${initialLang}${path}`;
    if (
      path.startsWith("/produkter") ||
      path.startsWith("/rabatkoder") ||
      path.startsWith("/guides") ||
      path.startsWith("/butikker")
    ) {
      return `/${initialLang}${path}`;
    }
    return path;
  };

  const joinVipWaitlist = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newsletterSubmittingRef.current) return;
    newsletterSubmittingRef.current = true;
    setNewsletterSubmitting(true);
    setNewsletterStatus(copy[lang].sending);
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newsletterEmail, consent: newsletterConsent }),
      });
      const data = await response.json().catch(() => null);
      setNewsletterStatus(
        response.ok
          ? data?.alreadySubscribed
            ? copy[lang].already
            : copy[lang].success
          : copy[lang].error,
      );
      if (response.ok) setNewsletterEmail("");
    } catch {
      setNewsletterStatus(copy[lang].error);
    } finally {
      newsletterSubmittingRef.current = false;
      setNewsletterSubmitting(false);
    }
  };

  return (
    <main lang={lang} dir={rtl ? "rtl" : "ltr"} data-no-translate>
      <div className="top-strip">
        <span><Zap size={14} /> {t.tagline}</span>
        <span><ShieldCheck size={14} /> {t.safe}</span>
      </div>
      <header className="header wrap">
        <a className="brand" href={localHref("/")}>
          <span className="brand-mark"><Tag size={22} /></span>
          <span>Tilbud<span className="brand-accent">Jagt</span><small>.dk</small></span>
        </a>
        <nav className={`nav${menuOpen ? " nav-open" : ""}`}>
          <a href={localHref("/produkter")} onClick={() => setMenuOpen(false)}>{t.navProducts}</a>
          <a href={localHref("/rabatkoder")} onClick={() => setMenuOpen(false)}>Rabatkoder</a>
          {lang === "da" && (
            <a href="/ugens-tilbud" onClick={() => setMenuOpen(false)}>Ugens tilbud</a>
          )}
          <a href={localHref("/#butikker")} onClick={() => setMenuOpen(false)}>{t.explore}</a>
          <a href={localHref("/guides")} onClick={() => setMenuOpen(false)}>{t.navGuides}</a>
          <a href="/about.html" onClick={() => setMenuOpen(false)}>{t.navAbout}</a>
          <a href="/contact.html" onClick={() => setMenuOpen(false)}>{t.navContact}</a>
        </nav>
        <div className="header-actions">
          {!forcedLang && (
            <select
              aria-label={t.language}
              className="language"
              value={lang}
              onChange={(event) => setLang(event.target.value as Language)}
            >
              <option value="da">DA</option>
              <option value="en">EN</option>
              <option value="ar">AR</option>
            </select>
          )}
          <a className="vip-btn" href="/vip">
            <Bell size={15} /> Tilbudsbrev
          </a>
          <button
            className="menu-btn"
            type="button"
            aria-label={t.menu}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      <section className="home-editorial" aria-labelledby="home-title">
        <div className="wrap home-editorial-inner">
          <div>
            <span className="eyebrow">
              <BookOpen size={14} /> {t.homeEyebrow}
            </span>
            <h1 id="home-title">{t.homeTitle}</h1>
            <p>{t.homeText}</p>
            <div className="home-editorial-actions">
              <a className="partner-cta" href={localHref("/guides")}>
                {t.homePrimary} <ArrowRight size={16} />
              </a>
              <a className="text-link" href="#butikker">
                {t.homeSecondary} <ArrowRight size={15} />
              </a>
            </div>
            <div className="home-trust">
              {t.homeTrust.map((item) => (
                <span key={item}>
                  <Check size={14} /> {item}
                </span>
              ))}
            </div>
          </div>
          <aside className="home-editorial-aside">
            <span className="eyebrow">{t.editorialEyebrow}</span>
            <h2>{t.editorialTitle}</h2>
            <p>{t.editorialText}</p>
            <ul>
              {t.editorialPoints.map((item) => (
                <li key={item}>
                  <Check size={15} /> {item}
                </li>
              ))}
            </ul>
            <a className="text-link" href="/redaktion">
              {t.editorialLink} <ArrowRight size={14} />
            </a>
            <small className="home-editorial-byline">{t.editorialByline}</small>
          </aside>
        </div>
      </section>

      <GuideHighlights lang={lang} />

      <section className="wrap home-method" aria-labelledby="home-method-title">
        <div className="section-title">
          <div>
            <p className="eyebrow">{t.methodEyebrow}</p>
            <h2 id="home-method-title">{t.methodTitle}</h2>
            <p className="home-method-intro">{t.methodIntro}</p>
          </div>
        </div>
        <div className="home-method-grid">
          {t.methodSteps.map((step) => (
            <div className="home-method-card" key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
        <a className="text-link" href="/redaktion">
          {t.methodLink} <ArrowRight size={14} />
        </a>
      </section>

      {lang === "da" && (
        <section className="wrap guides-cta" aria-labelledby="weekly-deals-cta">
          <div>
            <span className="eyebrow muted">
              <CalendarDays size={14} /> UGENS TILBUD
            </span>
            <h2 id="weekly-deals-cta">Ti udvalgte tilbud til ugen</h2>
            <p>
              Se ugens bedste priser fra godkendte partnere – samlet på ét
              sted og opdateret hver uge.
            </p>
          </div>
          <a className="partner-cta" href="/ugens-tilbud">
            Se ugens tilbud <ArrowRight size={16} />
          </a>
        </section>
      )}

      <div id="butikker">
        <section className="wrap home-stores" aria-labelledby="home-stores-title">
          <div className="section-title">
            <div>
              <p className="eyebrow">{t.storesEyebrow}</p>
              <h2 id="home-stores-title">{t.homeStoresTitle}</h2>
              <p className="home-stores-intro">{t.homeStoresText}</p>
            </div>
            <a className="text-link" href={localHref("/butikker")}>
              {t.homeStoresAll} <ArrowRight size={14} />
            </a>
          </div>
          <div className="home-store-grid">
            {homeStores.map((store) => (
              <a
                className="home-store-card"
                href={localHref(`/butikker/${store.slug}`)}
                key={store.slug}
              >
                <StoreLogo slug={store.slug} name={store.name} large />
                <strong>{store.name}</strong>
                <small>{getStoreCategoryLabel(store, lang)}</small>
              </a>
            ))}
          </div>
        </section>
      </div>

      <TopskoCampaign lang={lang} />
      <BlackFridayStrip lang={lang} />

      {lang === "da" && categoryLinks.length > 0 && (
        <section className="wrap category-pills-section" aria-labelledby="home-categories">
          <div className="section-title">
            <div>
              <p className="eyebrow">Sammenlign efter behov</p>
              <h2 id="home-categories">Populære kategorier</h2>
            </div>
            <a className="text-link" href="/tilbud">
              Se alle kategorier
            </a>
          </div>
          <div className="category-pills">
            {categoryLinks.map((category) => (
              <a className="category-pill" href={`/tilbud/${category.slug}`} key={category.slug}>
                <strong>{category.h1}</strong>
                <span>{category.count} varer</span>
              </a>
            ))}
          </div>
        </section>
      )}

      <SponsoredBanner />
      <div className="wrap">
        <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME} />
      </div>

      <section className="wrap partner-section" aria-labelledby="partner-title">
        <div className="partner-card">
          <div className="partner-copy">
            <span className="eyebrow muted">{t.partnerEyebrow}</span>
            <h2 id="partner-title">{t.partnerTitle}</h2>
            <p>{t.partnerText}</p>
            <p className="partner-disclosure">{t.partnerDisclosure}</p>
          </div>
          <a
            className="partner-cta"
            href={bazta.affiliateUrl}
            target="_blank"
            rel="sponsored nofollow noopener noreferrer"
          >
            {t.partnerCta} <ArrowRight size={16} />
          </a>
        </div>
        <div className="partner-strip" aria-label={t.partnerLabel}>
          {partners.map((store) => (
            <a
              className="partner-chip"
              key={store.slug}
              href={store.affiliateUrl!}
              target="_blank"
              rel="sponsored nofollow noopener noreferrer"
            >
              <StoreLogo slug={store.slug} name={store.name} />
              <span>{store.name}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="wrap feature-row" id="vip">
        <div className="feature-card">
          <ShieldCheck />
          <div>
            <h3>{t.safe}</h3>
            <p>{t.footer}</p>
          </div>
        </div>
        <div className="feature-card">
          <Heart />
          <div>
            <h3>{t.vipTitle}</h3>
            <p>{t.vipText}</p>
          </div>
        </div>
        <div className="feature-card">
          <Bell />
          <div>
            <h3>{t.vipWaitlistTitle}</h3>
            <p>{t.vipWaitlistText}</p>
            <form onSubmit={joinVipWaitlist}>
              <input
                aria-label={t.emailLabel}
                type="email"
                value={newsletterEmail}
                onChange={(event) => setNewsletterEmail(event.target.value)}
                placeholder={t.emailPlaceholder}
                required
                disabled={newsletterSubmitting}
              />
              <label>
                <input
                  type="checkbox"
                  checked={newsletterConsent}
                  onChange={(event) => setNewsletterConsent(event.target.checked)}
                  required
                  disabled={newsletterSubmitting}
                />{" "}
                {t.consent}
              </label>
              <button type="submit" disabled={newsletterSubmitting}>
                {newsletterSubmitting ? t.sending : t.submit}
              </button>
              <small>{newsletterStatus}</small>
            </form>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="wrap footer-inner">
          <a className="brand footer-brand" href={localHref("/")}>
            <span className="brand-mark"><Tag size={20} /></span>
            <span>Tilbud<span className="brand-accent">Jagt</span><small>.dk</small></span>
          </a>
          <p>{t.footer}</p>
          <nav aria-label={t.footerAria}>
            <a href={localHref("/produkter")}>{t.footerProducts}</a> · <a href={localHref("/#butikker")}>{t.footerStores}</a> · <a href={localHref("/guides")}>{t.footerGuides}</a> · <a href="/about.html">{t.footerAbout}</a> · <a href="/saadan-vaelger-vi-tilbud.html">Sådan vælger vi tilbud</a> · <a href="/redaktion">Redaktion</a> ·{" "}
            <a href="/annoncering">{t.footerAds}</a> · <a href="/contact.html">{t.footerContact}</a> · <a href="/privacy.html">{t.footerPrivacy}</a> · <a href="/vilkaar.html">{t.footerTerms}</a> · <a href="/cookies.html">{t.footerCookies}</a> · <CookieSettingsLink />
          </nav>
          <span>Ansvarlig udgiver: Mariam Sabri Temo</span>
          <span>© {new Date().getFullYear()} TilbudJagt.dk</span>
        </div>
      </footer>

    </main>
  );
}
