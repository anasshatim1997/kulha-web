"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { localePath } from "@/lib/navigation";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import styles from "./LandingPage.module.css";

type StageCard = { title: string; image: string; x: number; y: number; rotation: number };

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function ScrollRevealStage({ locale }: { locale: SiteLocale }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  const copy = siteCopy[locale];
  const cards: StageCard[] = [
    { title: copy.categories.items[0][0], image: "/offer-art/baguette.webp", x: -33, y: -12, rotation: -8 },
    { title: copy.categories.items[1][0], image: "/offer-art/produce.webp", x: 32, y: -15, rotation: 7 },
    { title: copy.categories.items[2][0], image: "/offer-art/greens.webp", x: -32, y: 22, rotation: 6 },
    { title: copy.categories.items[3][0], image: "/offer-art/leaf.webp", x: 32, y: 21, rotation: -7 },
  ];
  const captions = locale === "ar"
    ? ["هناك شيء جيد في السلة.", "المتجر يجهزها، وأنت تستلمها.", "مفاجأة لذيذة، من دون هدر."]
    : locale === "fr"
      ? ["Il reste de bonnes choses dans le panier.", "Le commerce prépare. Vous récupérez.", "Une surprise à savourer, pas à jeter."]
      : ["Something good is left in the bag.", "The shop packs it. You pick it up.", "Surprise. It’s dinner."];

  useEffect(() => {
    let frame = 0;
    const update = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const element = sectionRef.current;
        if (!element) return;
        const bounds = element.getBoundingClientRect();
        const range = element.offsetHeight - window.innerHeight;
        const next = clamp(range > 0 ? -bounds.top / range : 0);
        setProgress((current) => Math.abs(current - next) > 0.012 ? next : current);
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const captionIndex = progress < 0.36 ? 0 : progress < 0.72 ? 1 : 2;
  const stageStyle = { "--stage-progress": progress } as CSSProperties;

  return (
    <section ref={sectionRef} className={styles.stage} style={stageStyle} aria-label={copy.categories.title}>
      <div className={styles.stageSticky}>
        <div className={styles.stageSun} />
        <div className={styles.stageBagWrap}>
          <Image src="/brand/kulha-bag.png" alt="KULHA! food basket" width={560} height={560} priority />
        </div>
        {cards.map((card, index) => {
          const visible = clamp((progress - (0.2 + index * 0.085)) / 0.19);
          const cardStyle: CSSProperties = {
            opacity: visible,
            transform: "translate(" + (card.x * visible) + "vw, " + (card.y * visible) + "vh) rotate(" + (card.rotation * visible) + "deg) scale(" + (0.55 + visible * 0.45) + ")",
          };
          return (
            <article className={styles.stageCard} style={cardStyle} key={card.title}>
              <Image src={card.image} alt="" width={220} height={145} />
              <strong>{card.title}</strong>
            </article>
          );
        })}
        <p className={styles.stageCaption} key={captionIndex}>{captions[captionIndex]}</p>
        <span className={styles.stageHint}>{locale === "ar" ? "تابع التمرير" : locale === "fr" ? "Continuez à défiler" : "Keep scrolling"} <i /></span>
      </div>
    </section>
  );
}

function HowSection({ locale }: { locale: SiteLocale }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const copy = siteCopy[locale];
  const codeStep = locale === "ar"
    ? ["أظهر رمز الاستلام", "قدم الرمز الخاص بك للمتجر لتأكيد الحجز."]
    : locale === "fr"
      ? ["Présentez votre code", "Montrez votre code de retrait au commerçant."]
      : ["Show your code", "Show your pickup code to the shopkeeper."];
  const steps = [copy.how.steps[0], copy.how.steps[1], codeStep, copy.how.steps[2]];
  const screenText = locale === "ar"
    ? { title: "سلال قريبة منك", basket: "سلة المساء", reserve: "تأكيد الحجز", reserved: "تم تأكيد الحجز", picked: "تم الاستلام", pay: "الدفع عند المتجر" }
    : locale === "fr"
      ? { title: "Des paniers près de vous", basket: "Panier du soir", reserve: "Confirmer", reserved: "Réservation confirmée", picked: "Bien récupéré", pay: "Paiement en boutique" }
      : { title: "Baskets near you", basket: "Evening bread basket", reserve: "Confirm reservation", reserved: "Reservation confirmed", picked: "Picked up. Enjoy!", pay: "Pay at the shop" };

  useEffect(() => {
    let frame = 0;
    const update = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const element = sectionRef.current;
        if (!element) return;
        const bounds = element.getBoundingClientRect();
        const range = element.offsetHeight - window.innerHeight;
        const progress = clamp(range > 0 ? -bounds.top / range : 0);
        const next = Math.min(3, Math.floor(progress * 4));
        setActiveStep((current) => current === next ? current : next);
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <section className={styles.how} id="how" ref={sectionRef} aria-label={copy.how.title}>
      <div className={styles.howSticky}>
        <div className={styles.howInner}>
          <div className={styles.howCopy}>
            <p className={styles.kicker}>{locale === "ar" ? "بكل بساطة" : locale === "fr" ? "EN TOUTE SIMPLICITÉ" : "SIMPLE FROM START TO FINISH"}</p>
            <h2>{copy.how.title}</h2>
            <p className={styles.sectionLead}>{copy.how.lead}</p>
            <div className={styles.stepList}>
              <span className={styles.stepRail}><i style={{ height: ((activeStep + 1) * 25) + "%" }} /></span>
              {steps.map(([title, body], index) => (
                <button type="button" className={activeStep === index ? styles.stepActive : styles.step} onClick={() => setActiveStep(index)} key={title} aria-current={activeStep === index ? "step" : undefined}>
                  <span className={styles.stepNumber}>0{index + 1}</span>
                  <span className={styles.stepText}><strong>{title}</strong><small>{body}</small></span>
                </button>
              ))}
            </div>
          </div>
          <div className={styles.phoneStage}>
            <div className={styles.phone}>
              <div className={styles.phoneNotch} />
              <div className={styles.phoneScreen}>
                <div className={styles.phoneStatus}><b>KULHA<span>!</span></b><span>9:41</span></div>
                {activeStep === 0 && (
                  <div className={styles.phonePanel}>
                    <small>{locale === "ar" ? "مرحباً بك" : locale === "fr" ? "BONJOUR" : "GOOD EVENING"}</small>
                    <h3>{screenText.title}</h3>
                    <div className={styles.phoneSearch}>⌕ <span>{locale === "ar" ? "مدينتك أو حيك" : locale === "fr" ? "Votre ville ou quartier" : "Your city or neighbourhood"}</span></div>
                    <div className={styles.phoneCategoryRow}><span>🥖</span><span>🥘</span><span>🥬</span><span>🛒</span></div>
                    <div className={styles.phoneBasket}><Image src="/offer-art/baguette.webp" alt="" width={78} height={70} /><span><b>{screenText.basket}</b><small>30 MAD · 50% off</small></span></div>
                    <span className={styles.phoneNav}>⌂　　 ◉　　 ♡　　 ☻</span>
                  </div>
                )}
                {activeStep === 1 && (
                  <div className={styles.phonePanel}>
                    <small>{locale === "ar" ? "تفاصيل السلة" : locale === "fr" ? "DÉTAILS DU PANIER" : "BASKET DETAILS"}</small>
                    <div className={styles.phoneFoodImage}><Image src="/offer-art/baguette.webp" alt="" width={180} height={130} /></div>
                    <h3>{screenText.basket}</h3>
                    <p>{locale === "ar" ? "منتجات المخبز المتاحة اليوم." : locale === "fr" ? "Une sélection de produits de boulangerie disponibles aujourd’hui." : "A selection of bakery items available today."}</p>
                    <div className={styles.phonePrice}><del>60 MAD</del><b>30 MAD</b></div>
                    <div className={styles.phonePrimary}>{screenText.reserve}</div>
                  </div>
                )}
                {activeStep === 2 && (
                  <div className={styles.phonePanel + " " + styles.phoneQrPanel}>
                    <small>{screenText.reserved}</small>
                    <h3>{locale === "ar" ? "رمز الاستلام" : locale === "fr" ? "CODE DE RETRAIT" : "YOUR PICKUP CODE"}</h3>
                    <div className={styles.qrMock} role="img" aria-label={locale === "ar" ? "رمز استلام تجريبي" : locale === "fr" ? "Code de retrait de démonstration" : "Example pickup code"} />
                    <b className={styles.pickupCode}>482 916</b>
                    <p>{locale === "ar" ? "اعرض هذا الرمز في المتجر." : locale === "fr" ? "Présentez ce code au commerce." : "Show this code at the shop."}</p>
                  </div>
                )}
                {activeStep === 3 && (
                  <div className={styles.phoneDone}>
                    <span className={styles.doneMark}>✓</span>
                    <h3>{screenText.picked}</h3>
                    <p>{screenText.pay}</p>
                    <Image src="/brand/kulha-app-icon.png" alt="" width={92} height={92} />
                    <strong>30 MAD</strong>
                    <small>{locale === "ar" ? "شكراً لاختيارك KULHA!" : locale === "fr" ? "Merci d’avoir choisi KULHA!" : "Thanks for choosing KULHA!"}</small>
                  </div>
                )}
              </div>
            </div>
            <span className={styles.phoneOrbit}>{activeStep === 2 ? "✓" : "✳"}</span>
            <span className={styles.phoneCaption}>{copy.hero.visualNote}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function ShopPreview({ locale }: { locale: SiteLocale }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const copy = siteCopy[locale];
  const texts = locale === "ar"
    ? { sample: "معاينة توضيحية", title: "سلة خبز المساء", value: "القيمة المعتادة", price: "السعر المقترح", count: "سلال اليوم", pickup: "موعد الاستلام", action: "نشر السلة", success: "تم نشر السلة", note: "تجربة توضيحية للوحة المتجر" }
    : locale === "fr"
      ? { sample: "APERÇU ILLUSTRATIF", title: "Panier de boulangerie du soir", value: "Valeur habituelle", price: "Votre prix", count: "Paniers aujourd’hui", pickup: "Créneau de retrait", action: "Publier le panier", success: "Panier publié", note: "Aperçu de l’espace commerçant" }
      : { sample: "ILLUSTRATIVE PREVIEW", title: "Evening bread basket", value: "Usual value", price: "Your price", count: "Baskets today", pickup: "Pickup window", action: "Publish basket", success: "Basket published", note: "A preview of the shop workspace" };

  useEffect(() => {
    const element = sectionRef.current;
    if (!element) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.25 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={sectionRef} className={styles.shopVisual} data-visible={visible}>
      <div className={styles.shopDashboard}>
        <div className={styles.shopToast}><span>✓</span>{texts.success}</div>
        <div className={styles.shopDashHead}>
          <Image src="/offer-art/baguette.webp" alt="" width={82} height={72} />
          <span><small>{texts.sample}</small><strong>{texts.title}</strong></span>
        </div>
        <div className={styles.shopRow}><span>{texts.price}</span><b>30 MAD</b></div>
        <div className={styles.shopRow}><span>{texts.value}</span><b>60 MAD</b></div>
        <div className={styles.shopRow}><span>{texts.count}</span><b>04</b></div>
        <div className={styles.shopRow}><span>{texts.pickup}</span><b>18:30 – 20:00</b></div>
        <span className={styles.shopAction}>{texts.action} <span>↗</span></span>
      </div>
      <div className={styles.shopNotification}><span>✳</span><b>{locale === "ar" ? "حجز جديد" : locale === "fr" ? "Nouvelle réservation" : "New reservation"}</b><small>2 {locale === "ar" ? "سلال" : locale === "fr" ? "paniers" : "baskets"} · 18:30</small></div>
      <p className={styles.shopCaption}>{texts.note}</p>
    </div>
  );
}

export function LandingPage({ locale = "fr" }: { locale?: SiteLocale }) {
  const copy = siteCopy[locale];
  const [activeCategory, setActiveCategory] = useState("all");
  const isArabic = locale === "ar";
  const labels = locale === "ar"
    ? { all: "الكل", examples: "أمثلة توضيحية", shop: "متجر محلي", explore: "استكشف السلال", find: "اكتشف السلال", shops: "للمتاجر", question: "أسئلة شائعة", location: "مدينتك أو حيك", trust: "الثقة والوضوح", footer: "اكتشف عروض الحي", register: "سجّل متجرك", saving: "السعر التوضيحي", details: "محتوى توضيحي؛ راجع تفاصيل كل عرض قبل الحجز." }
    : locale === "fr"
      ? { all: "Tout", examples: "EXEMPLES ILLUSTRATIFS", shop: "Commerce local", explore: "Découvrir les paniers", find: "Voir les paniers", shops: "Pour les commerces", question: "Questions", location: "Votre ville ou quartier", trust: "Clarté et confiance", footer: "Découvrez les paniers du quartier", register: "Inscrire mon commerce", saving: "Prix indicatif", details: "Exemples visuels uniquement. Consultez chaque offre pour connaître ses détails." }
      : { all: "All", examples: "ILLUSTRATIVE EXAMPLES", shop: "Local shop", explore: "Explore baskets", find: "Find baskets", shops: "For shops", question: "Questions", location: "Your city or neighbourhood", trust: "Trust and clarity", footer: "Discover neighbourhood baskets", register: "Register your shop", saving: "Example price", details: "Visual examples only. Check each offer for its actual details." };

  const categories = [
    { key: "bread", name: copy.categories.items[0][0], image: "/offer-art/baguette.webp", tone: "breadTile", wide: true },
    { key: "meals", name: copy.categories.items[1][0], image: "/offer-art/produce.webp", tone: "mealTile", wide: false },
    { key: "produce", name: copy.categories.items[2][0], image: "/offer-art/greens.webp", tone: "produceTile", wide: false },
    { key: "grocery", name: copy.categories.items[3][0], image: "/offer-art/leaf.webp", tone: "groceryTile", wide: false },
  ];

  const samples = [
    { key: "bread", category: "bread", title: locale === "ar" ? "سلة المخبوزات" : locale === "fr" ? "Panier de boulangerie" : "Bakery basket", detail: locale === "ar" ? "خبز ومعجنات متنوعة" : locale === "fr" ? "Pains et viennoiseries assortis" : "Assorted breads and pastries", current: "30 MAD", usual: "55 MAD", image: "/offer-art/baguette.webp" },
    { key: "meals", category: "meals", title: locale === "ar" ? "وجبة اليوم" : locale === "fr" ? "Panier du jour" : "Meal of the day", detail: locale === "ar" ? "منتجات غذائية يعلن عنها المتجر" : locale === "fr" ? "Sélection annoncée par le commerce" : "A shop-declared selection", current: "35 MAD", usual: "65 MAD", image: "/offer-art/produce.webp" },
    { key: "produce", category: "produce", title: locale === "ar" ? "سلة الفواكه والخضار" : locale === "fr" ? "Panier fruits & légumes" : "Fruit & veg basket", detail: locale === "ar" ? "اختيارات حسب المتوفر" : locale === "fr" ? "Sélection selon les disponibilités" : "A selection based on availability", current: "25 MAD", usual: "45 MAD", image: "/offer-art/greens.webp" },
    { key: "grocery", category: "grocery", title: locale === "ar" ? "سلة البقالة" : locale === "fr" ? "Panier d’épicerie" : "Grocery basket", detail: locale === "ar" ? "منتجات غذائية متنوعة" : locale === "fr" ? "Produits alimentaires variés" : "A mix of everyday groceries", current: "40 MAD", usual: "70 MAD", image: "/offer-art/leaf.webp" },
  ];

  const visibleSamples = samples.filter((sample) => activeCategory === "all" || sample.category === activeCategory);

  return (
    <div className={styles.page} dir={copy.dir}>
      <section className={styles.hero} id="top">
        <div className={styles.heroGrid}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}><span />{copy.hero.kicker}</p>
            <h1>
              {locale === "ar" ? <>لا ترمِ<br />الطعام.<br /><em>KULHA!</em></> : locale === "fr" ? <>Ne jetez<br />plus.<br /><em>Kulha!</em></> : <>Don’t<br />bin it.<br /><em>Kulha!</em></>}
            </h1>
            <p className={styles.heroLead}>{copy.hero.lead}</p>
            <form className={styles.search} action={localePath(locale, "/offers")}>
              <label><span aria-hidden="true">⌖</span><input name="q" aria-label={labels.location} placeholder={labels.location} /></label>
              <button type="submit">{labels.find}<span aria-hidden="true">↗</span></button>
            </form>
            <div className={styles.heroLinks}>
              <Link href={localePath(locale, "/offers")}>{labels.explore} <span>↗</span></Link>
              <Link href={localePath(locale, "/for-shops")}>{labels.shops} <span>↗</span></Link>
            </div>
            <p className={styles.heroNote}><span>✳</span>{copy.hero.note}</p>
          </div>
          <div className={styles.heroArt} aria-label={copy.hero.visualLabel}>
            <div className={styles.heroDisc} />
            <div className={styles.heroSun} />
            <div className={styles.heroPop + " " + styles.heroPopOne}>
              <Image src="/offer-art/baguette.webp" alt="" width={190} height={135} />
              <strong>{locale === "ar" ? "سلة المساء" : locale === "fr" ? "Panier du soir" : "Evening bread"}</strong>
              <b>30 MAD</b>
            </div>
            <div className={styles.heroPop + " " + styles.heroPopTwo}>
              <Image src="/offer-art/produce.webp" alt="" width={190} height={135} />
              <strong>{locale === "ar" ? "وجبة اليوم" : locale === "fr" ? "Panier du jour" : "Meal box"}</strong>
              <b>35 MAD</b>
            </div>
            <div className={styles.heroPop + " " + styles.heroPopThree}>
              <Image src="/offer-art/greens.webp" alt="" width={190} height={135} />
              <strong>{locale === "ar" ? "سلة الخضار" : locale === "fr" ? "Panier de saison" : "Veg crate"}</strong>
              <b>25 MAD</b>
            </div>
            <Image className={styles.heroBag} src="/brand/kulha-bag.png" alt="KULHA! food basket" width={560} height={560} priority />
            <span className={styles.heroSpark}>✳</span>
            <span className={styles.heroVisualLabel}>{copy.hero.visualLabel} · {copy.hero.visualNote}</span>
          </div>
        </div>
        <span className={styles.heroBottom}>{locale === "ar" ? "اكتشف، احجز، واستلم" : locale === "fr" ? "Découvrez · Réservez · Récupérez" : "Discover · Reserve · Collect"} <span>↓</span></span>
      </section>

      <ScrollRevealStage locale={locale} />

      <section className={styles.categories} id="baskets">
        <div className={styles.sectionHead}>
          <div><p className={styles.kicker}>{locale === "ar" ? "اكتشف السلال" : locale === "fr" ? "À DÉCOUVRIR" : "THE GOOD STUFF"}</p><h2>{copy.categories.title}</h2></div>
          <p>{copy.categories.lead}</p>
        </div>
        <div className={styles.categoryGrid}>
          {categories.map((category) => (
            <Link href={localePath(locale, "/offers")} className={styles.category + " " + styles[category.tone] + (category.wide ? " " + styles.categoryWide : "")} key={category.key}>
              <strong>{category.name}</strong>
              <Image src={category.image} alt="" width={340} height={230} />
              <span aria-hidden="true">↗</span>
            </Link>
          ))}
          <Link href={localePath(locale, "/offers")} className={styles.surpriseTile}>
            <strong>{locale === "ar" ? "سلة المفاجآت" : locale === "fr" ? "Panier surprise" : "Surprise basket"}</strong>
            <small>{locale === "ar" ? "المتجر يختار، وأنت تكتشف." : locale === "fr" ? "Le commerce choisit. À vous de découvrir." : "The shop picks. You discover."}</small>
            <Image src="/brand/kulha-bag-only.png" alt="" width={280} height={280} />
          </Link>
        </div>
      </section>

      <section className={styles.offers} id="offers">
        <div className={styles.offersHead}>
          <div><p className={styles.kicker}>{locale === "ar" ? "اكتشافات مميزة" : locale === "fr" ? "DE BONNES TROUVAILLES" : "GOOD FOOD, GREAT FINDS"}</p><h2>{locale === "ar" ? "جيد اليوم. لذيذ الليلة." : locale === "fr" ? "Encore bon. À savourer ce soir." : "Still good. Still here tonight."}</h2></div>
          <div className={styles.filters} role="group" aria-label={labels.explore}>
            <button type="button" aria-pressed={activeCategory === "all"} className={activeCategory === "all" ? styles.filterActive : ""} onClick={() => setActiveCategory("all")}>{labels.all}</button>
            {categories.map((category) => <button type="button" key={category.key} aria-pressed={activeCategory === category.key} className={activeCategory === category.key ? styles.filterActive : ""} onClick={() => setActiveCategory(category.key)}>{category.name}</button>)}
          </div>
        </div>
        <div className={styles.offerGrid} aria-live="polite">
          {visibleSamples.map((sample, index) => (
            <article className={styles.offerCard} key={sample.key} style={{ "--card-index": index } as CSSProperties}>
              <div className={styles.offerImage}>
                <Image src={sample.image} alt="" width={440} height={300} />
                <span className={styles.offerExample}>{labels.examples}</span>
                <div className={styles.offerPrice}><del>{sample.usual}</del><strong>{sample.current}</strong></div>
              </div>
              <div className={styles.offerBody}>
                <small>{labels.shop}</small>
                <h3>{sample.title}</h3>
                <p>{sample.detail}</p>
                <Link href={localePath(locale, "/offers")}>{labels.explore} <span>↗</span></Link>
              </div>
            </article>
          ))}
        </div>
        <p className={styles.offerNote}>{labels.details} <Link href={localePath(locale, "/offers")}>{locale === "ar" ? "عرض العروض المتاحة" : locale === "fr" ? "Voir les offres disponibles" : "See available offers"} ↗</Link></p>
      </section>

      <HowSection locale={locale} />

      <section className={styles.promise}>
        <div className={styles.promiseInner}>
          <div className={styles.promiseCopy}>
            <p className={styles.kicker}>{copy.trust.eyebrow}</p>
            <h2>{copy.trust.title}</h2>
            <p className={styles.sectionLead}>{copy.trust.lead}</p>
            <div className={styles.promiseList}>
              {copy.trust.items.slice(0, 4).map(([title, body], index) => (
                <article className={styles.promiseItem} key={title}>
                  <span>{["✓", "✳", "↗", "◌"][index]}</span>
                  <div><strong>{title}</strong><small>{body}</small></div>
                </article>
              ))}
            </div>
          </div>
          <div className={styles.promiseArt}>
            <span className={styles.promiseOrbit} />
            <Image src="/brand/kulha-bag.png" alt="" width={500} height={500} />
            <span className={styles.promiseStamp}>KULHA!<small>{locale === "ar" ? "هدر أقل" : locale === "fr" ? "MOINS DE GÂCHIS" : "LESS WASTE"}</small></span>
          </div>
        </div>
      </section>

      <section className={styles.shops} id="shops">
        <div className={styles.shopsInner}>
          <div className={styles.shopsCopy}>
            <p className={styles.kicker}>{locale === "ar" ? "للمتاجر المحلية" : locale === "fr" ? "POUR LES COMMERCES" : "FOR LOCAL SHOPS"}</p>
            <h2>{copy.shops.title}</h2>
            <p className={styles.sectionLead}>{copy.shops.lead}</p>
            <Link className={styles.shopCta} href={localePath(locale, "/register/merchant")}>{copy.shops.cta}<span>↗</span></Link>
            <p className={styles.shopFine}>{locale === "ar" ? "ابدأ بإنشاء حساب مهني." : locale === "fr" ? "Commencez par créer votre compte professionnel." : "Start by creating your shop account."}</p>
          </div>
          <ShopPreview locale={locale} />
        </div>
        <div className={styles.shopSteps}>
          {copy.shops.items.map(([title, body], index) => (
            <article key={title}><span>0{index + 1}</span><strong>{title}</strong><small>{body}</small></article>
          ))}
        </div>
      </section>

      <section className={styles.faq} id="faq">
        <div className={styles.faqIntro}>
          <p className={styles.kicker}>{locale === "ar" ? "هل لديك أسئلة؟" : locale === "fr" ? "BESOIN DE SAVOIR ?" : "NEED TO KNOW?"}</p>
          <h2>{copy.faq.title}</h2>
          <p className={styles.sectionLead}>{copy.faq.lead}</p>
          <Link href={localePath(locale, "/faq")}>{labels.question} <span>↗</span></Link>
        </div>
        <div className={styles.faqList}>
          {copy.faq.items.map(([question, answer], index) => (
            <details className={styles.faqItem} key={question} open={index === 0}>
              <summary>{question}<span aria-hidden="true">+</span></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.final} id="final">
        <div className={styles.finalSun} />
        <Image src="/brand/kulha-bag.png" alt="" width={260} height={260} />
        <p className={styles.finalKicker}>KULHA! · MAROC</p>
        <h2>{copy.cta.title}</h2>
        <p>{copy.cta.lead}</p>
        <div className={styles.finalActions}>
          <Link href={localePath(locale, "/offers")}>{copy.cta.primary}<span>↗</span></Link>
          <Link href={localePath(locale, "/register/merchant")}>{copy.cta.secondary}<span>↗</span></Link>
        </div>
      </section>
    </div>
  );
}
