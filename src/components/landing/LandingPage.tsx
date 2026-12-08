"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { localePath } from "@/lib/navigation";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import styles from "./LandingPage.module.css";

type StageCard = { title: string; image: string; x: number; y: number; rotation: number; at: number };

function PreviewBag({ className = "", label = "KULHA! food basket", priority = false }: { className?: string; label?: string; priority?: boolean }) {
  return (
    <span className={styles.previewBagArt + (className ? " " + className : "")} role="img" aria-label={label}>
      {[1, 2, 3, 4].map((slice) => (
        <Image
          key={slice}
          className={styles.previewBagSlice}
          src={"/landing/kulha-bag-slice-" + slice + ".webp"}
          alt=""
          width={400}
          height={100}
          priority={priority}
          style={{ "--slice-index": slice - 1 } as CSSProperties}
        />
      ))}
    </span>
  );
}

const qrCells = (() => {
  let seed = 7;
  const cells: { x: number; y: number; index: number }[] = [];
  const finders = [[0, 0], [14, 0], [0, 14]];
  let index = 0;
  for (let y = 0; y < 21; y += 1) {
    for (let x = 0; x < 21; x += 1) {
      const finder = finders.find(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
      let dark = false;
      if (finder) {
        const dx = x - finder[0];
        const dy = y - finder[1];
        dark = dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
      } else {
        seed = (seed * 16807) % 2147483647;
        dark = seed / 2147483647 < 0.48;
      }
      if (dark) cells.push({ x, y, index: index++ });
    }
  }
  return cells;
})();

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function ease(value: number) {
  const t = clamp(value);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function ScrollRevealStage({ locale }: { locale: SiteLocale }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  const [viewport, setViewport] = useState({ width: 1280, height: 800 });
  const copy = siteCopy[locale];
  const cards: StageCard[] = [
    { title: copy.categories.items[0][0], image: "/landing/art-bakery.webp", x: -0.35, y: -0.08, rotation: -9, at: 0.30 },
    { title: copy.categories.items[1][0], image: "/landing/art-meals.webp", x: 0.35, y: -0.12, rotation: 8, at: 0.37 },
    { title: copy.categories.items[2][0], image: "/landing/art-produce.webp", x: -0.36, y: 0.20, rotation: 6, at: 0.44 },
    { title: copy.categories.items[3][0], image: "/landing/art-grocery.webp", x: 0.36, y: 0.18, rotation: -7, at: 0.51 },
  ];
  const captions = locale === "ar"
    ? ["هناك شيء جيد في السلة.", "المتجر يجهزها، وأنت تستلمها.", "مفاجأة. إنها وجبتك."]
    : locale === "fr"
      ? ["Il reste de bonnes choses dans le panier.", "Le commerce prépare. Vous récupérez.", "Surprise. C'est le dîner."]
      : ["Something good is left in the bag.", "The shop packs it. You pick it up.", "Surprise. It's dinner."];
  const captionWindows = [[0.02, 0.1, 0.24, 0.32], [0.34, 0.42, 0.62, 0.7], [0.78, 0.88, 1.2, 1.3]];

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
        setProgress((current) => Math.abs(current - next) > 0.004 ? next : current);
        setViewport((current) => current.width === window.innerWidth && current.height === window.innerHeight
          ? current
          : { width: window.innerWidth, height: window.innerHeight });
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

  const mobile = viewport.width < 700;
  const stageSize = mobile
    ? Math.min(viewport.height * 0.55, viewport.width * 0.72)
    : Math.min(viewport.height * 0.66, viewport.width * 0.88, 600);
  const originY = -0.27 * stageSize;
  const mobileTargets = [[-0.26, -0.27], [0.26, -0.3], [-0.25, 0.3], [0.25, 0.33]];
  const sunProgress = ease((progress - 0.08) / 0.32);
  const backgroundProgress = ease((progress - 0.7) / 0.2);
  const floodProgress = ease((progress - 0.42) / 0.5);
  const floodOpacity = clamp((progress - 0.36) / 0.2) * (1 - 0.5 * backgroundProgress);
  const stageStyle = { "--stage-progress": progress, "--stage-background-progress": backgroundProgress } as CSSProperties;

  return (
    <section ref={sectionRef} className={styles.stage} style={stageStyle} aria-label={copy.categories.title}>
      <div className={styles.stageSticky}>
        <div className={styles.stageSun} style={{ opacity: floodOpacity, transform: "scale(" + (0.1 + 3 * floodProgress) + ")" }} />
        <div className={styles.stageBagWrap} style={{ transform: "translate(-50%, -50%) scale(" + (1 + 0.16 * progress) + ") rotate(" + (-4 * Math.sin(Math.PI * clamp((progress - 0.1) / 0.5))) + "deg)" }}>
          <span className={styles.stageBagSun} style={{ opacity: sunProgress, transform: "scale(" + (0.3 + 0.8 * sunProgress + 0.5 * progress) + ")" }} />
          <PreviewBag className={styles.stageBagArt} priority />
          <span
            className={styles.stageBagShine}
            style={{
              opacity: clamp((progress - 0.06) / 0.1) * (1 - clamp((progress - 0.17) / 0.08)),
              backgroundPosition: (160 - 250 * clamp((progress - 0.06) / 0.18)) + "% 0",
            }}
          />
        </div>
        {cards.map((card, index) => {
          const visible = ease((progress - card.at) / 0.26);
          const target = mobile ? mobileTargets[index] : [card.x, card.y];
          const x = target[0] * viewport.width * visible;
          const y = originY + (target[1] * viewport.height - originY) * visible;
          const cardStyle: CSSProperties = {
            opacity: clamp(visible * 3),
            transform: "translate(-50%, -50%) translate(" + x + "px, " + y + "px) rotate(" + (card.rotation * visible) + "deg) scale(" + (0.25 + 0.75 * visible) + ")",
          };
          return (
            <article className={styles.stageCard} style={cardStyle} key={card.title}>
              <Image src={card.image} alt="" width={440} height={275} />
              <strong>{card.title}</strong>
            </article>
          );
        })}
        {captions.map((caption, index) => {
          const [a0, a1, b0, b1] = captionWindows[index];
          const enter = clamp((progress - a0) / (a1 - a0));
          const leave = 1 - clamp((progress - b0) / (b1 - b0));
          return <p className={styles.stageCaption + (index === 2 ? " " + styles.stageCaptionDark : "")} style={{ opacity: enter * leave, transform: "translateY(" + ((1 - enter) * 22) + "px" }} key={caption}>{caption}</p>;
        })}
        <span className={styles.stageHint} style={{ opacity: progress < 0.03 ? 1 : 0 }}>{locale === "ar" ? "تابع التمرير" : locale === "fr" ? "Continuez à défiler" : "Keep scrolling"} <i /></span>
      </div>
    </section>
  );
}

function HowSection({ locale }: { locale: SiteLocale }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const copy = siteCopy[locale];
  const steps = locale === "ar"
    ? [
        ["اكتشف", "تصفح القائمة أو الخريطة. لا تحتاج إلى حساب."],
        ["احجز", "سجّل الدخول وحدد الكمية وموعد الاستلام."],
        ["أظهر الرمز", "رمز QR أو أرقام. يُستخدم مرة واحدة."],
        ["ادفع واستلم", "عند المتجر، خلال موعد الاستلام المحدد."],
      ]
    : locale === "fr"
      ? [
          ["Trouvez", "Parcourez la liste ou la carte. Aucun compte nécessaire."],
          ["Réservez", "Connectez-vous, choisissez la quantité et l’horaire."],
          ["Présentez le code", "QR ou chiffres. Il ne fonctionne qu’une fois."],
          ["Payez et récupérez", "Au comptoir, pendant votre créneau de retrait."],
        ]
      : [
          ["Find", "Browse the list or map. No account needed."],
          ["Reserve", "Sign in, pick a quantity and collection time."],
          ["Show your code", "QR or digits. It works once."],
          ["Pay and collect", "At the counter, in your pickup window."],
        ];
  const screenText = locale === "ar"
    ? {
        near: "بالقرب من المعاريف",
        bread: "سلة خبز المساء",
        veg: "سلة الخضار",
        meal: "علبة الطاجين",
        location: "المعاريف · المغرب",
        reserve: "تأكيد الحجز",
        quantity: "الكمية",
        pickup: "الاستلام",
        pay: "الدفع عند الاستلام",
        reserved: "تم الحجز!",
        show: "أظهر هذا الرمز في المتجر",
        baskets: "سلتان · 18:30 – 20:00",
        directions: "الاتجاهات",
        picked: "تم الاستلام. بالهناء!",
        paid: "60 درهمًا تم دفعها في المتجر",
      }
    : locale === "fr"
      ? {
          near: "Près de Maârif",
          bread: "Panier de pain du soir",
          veg: "Cagette de légumes",
          meal: "Boîte tajine",
          location: "Maârif · Maroc",
          reserve: "Confirmer la réservation",
          quantity: "Quantité",
          pickup: "Retrait",
          pay: "Paiement au retrait",
          reserved: "Réservé !",
          show: "Présentez ce code au commerce",
          baskets: "2 paniers · 18:30 – 20:00",
          directions: "Itinéraire",
          picked: "Bien récupéré. Bon appétit !",
          paid: "60 DH payés au comptoir",
        }
      : {
          near: "Near Maârif",
          bread: "Evening bread basket",
          veg: "Veg crate",
          meal: "Tagine box",
          location: "Maârif · Morocco",
          reserve: "Confirm reservation",
          quantity: "Quantity",
          pickup: "Pickup",
          pay: "Pay at pickup",
          reserved: "Reserved!",
          show: "Show this at the shop",
          baskets: "2 baskets · 18:30 – 20:00",
          directions: "Get directions",
          picked: "Picked up. Enjoy!",
          paid: "60 DH paid at the counter",
        };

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
        const next = Math.min(3, Math.floor(progress * 4 + 0.0001));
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

  const goToStep = (index: number) => {
    const element = sectionRef.current;
    if (!element) return;
    const range = element.offsetHeight - window.innerHeight;
    const top = window.scrollY + element.getBoundingClientRect().top + range * ((index + 0.5) / 4);
    window.scrollTo({
      top,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  const title = locale === "ar" ? "من وقت الإغلاق إلى مائدتك" : locale === "fr" ? "De la fermeture à votre table" : "Closing time to your table";

  return (
    <section className={styles.how} id="how" ref={sectionRef} aria-label={title}>
      <div className={styles.howSticky}>
        <div className={styles.howInner}>
          <div className={styles.howCopy}>
            <p className={styles.kicker}>{locale === "ar" ? "بكل بساطة" : locale === "fr" ? "EN TOUTE SIMPLICITÉ" : "SIMPLE FROM START TO FINISH"}</p>
            <h2 className={styles.howTitle}>{title}</h2>
            <div className={styles.stepList}>
              <span className={styles.stepRail}><i style={{ height: ((activeStep + 1) * 25) + "%" }} /></span>
              {steps.map(([stepTitle, body], index) => (
                <button type="button" className={activeStep === index ? styles.stepActive : styles.step} onClick={() => goToStep(index)} key={stepTitle} aria-current={activeStep === index ? "step" : undefined}>
                  <span className={styles.stepNumber}>0{index + 1}</span>
                  <span className={styles.stepText}><strong>{stepTitle}</strong><small>{body}</small></span>
                </button>
              ))}
            </div>
          </div>
          <div className={styles.phoneStage}>
            <div className={styles.phone}>
              <div className={styles.phoneNotch} />
              <div className={styles.phoneScreen}>
                <div className={styles.phoneScreenStage} data-active={activeStep === 0} data-past={activeStep > 0} aria-hidden={activeStep !== 0}>
                  <svg className={styles.phoneMap} viewBox="0 0 244 150" aria-hidden="true">
                    <path d="M0 40L244 90M0 120L244 100M70 0L110 150M180 0L160 150" />
                    <circle cx="60" cy="60" r="11" /><circle cx="150" cy="95" r="11" /><circle cx="190" cy="45" r="11" />
                  </svg>
                  <div className={styles.phoneScreenPad}>
                    <strong className={styles.phoneScreenTitle}>{screenText.near}</strong>
                    {[
                      { name: screenText.bread, meta: "18:30 · 400 m", price: "30 DH", image: "/landing/art-bakery.webp" },
                      { name: screenText.veg, meta: "19:00 · 900 m", price: "25 DH", image: "/landing/art-produce.webp" },
                      { name: screenText.meal, meta: "20:00 · 1.2 km", price: "35 DH", image: "/landing/art-meals.webp" },
                    ].map((item) => (
                      <div className={styles.phoneOfferRow} key={item.name}>
                        <Image src={item.image} alt="" width={54} height={54} />
                        <span><b>{item.name}</b><small>{item.meta}</small></span>
                        <strong>{item.price}</strong>
                      </div>
                    ))}
                  </div>
                </div>
                <div className={styles.phoneScreenStage} data-active={activeStep === 1} data-past={activeStep > 1} aria-hidden={activeStep !== 1}>
                  <Image className={styles.phoneDetailHero} src="/landing/art-bakery.webp" alt="" width={330} height={210} />
                  <div className={styles.phoneScreenPad}>
                    <strong className={styles.phoneScreenTitle}>{screenText.bread}</strong>
                    <div className={styles.phoneKeyValue}><span>{screenText.quantity}</span><b>− 2 +</b></div>
                    <div className={styles.phoneKeyValue}><span>{screenText.pickup}</span><b>18:30 – 20:00</b></div>
                    <div className={styles.phonePayLine}><span>{screenText.pay}</span><b>60 DH</b></div>
                    <div className={styles.phonePrimary}>{screenText.reserve}</div>
                  </div>
                </div>
                <div className={styles.phoneScreenStage} data-active={activeStep === 2} data-past={activeStep > 2} aria-hidden={activeStep !== 2}>
                  <div className={styles.phoneReservedHead}>
                    <strong>{screenText.reserved}</strong>
                    <span>{screenText.show}</span>
                  </div>
                  <div className={styles.phoneQrCard}>
                    <svg className={styles.phoneQr} viewBox="0 0 21 21" shapeRendering="crispEdges" role="img" aria-label={locale === "ar" ? "رمز QR تجريبي" : locale === "fr" ? "Code QR de démonstration" : "Example QR code"}>
                      {qrCells.map((cell) => <rect key={cell.index} style={{ "--qr-index": cell.index } as CSSProperties} x={cell.x} y={cell.y} width="1" height="1" />)}
                    </svg>
                    <strong>482 916</strong>
                    <span>{screenText.baskets}</span>
                  </div>
                  <div className={styles.phoneDirections}>{screenText.directions}</div>
                </div>
                <div className={styles.phoneScreenStage + " " + styles.phoneDoneScreen} data-active={activeStep === 3} data-past={activeStep > 3} aria-hidden={activeStep !== 3}>
                  <div className={styles.phoneDoneSun} />
                  <div className={styles.phoneDoneMark}>
                    <span className={styles.phoneDoneSunburst} />
                    <PreviewBag className={styles.phoneDoneBag} />
                    <span className={styles.phoneDoneShine} />
                  </div>
                  <strong>{screenText.picked}</strong>
                  <span>{screenText.paid}</span>
                </div>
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

function FinalMark() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (!("IntersectionObserver" in window)) {
      element.dataset.visible = "true";
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.4 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={styles.finalBagMark} data-visible={visible}>
      <span className={styles.finalBagSun} />
      <PreviewBag className={styles.finalPreviewBag} />
      <span className={styles.finalBagShine} />
    </div>
  );
}

function IntroReveal() {
  const [visible, setVisible] = useState(true);
  const [wiping, setWiping] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wipe = window.setTimeout(() => setWiping(true), 2700);
    const remove = window.setTimeout(() => {
      setVisible(false);
      document.body.style.overflow = "";
    }, 3850);
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(wipe);
      window.clearTimeout(remove);
      document.body.style.overflow = "";
    };
  }, []);

  if (!visible) return null;
  return (
    <div className={styles.introLoader + " landing-gate"} data-wipe={wiping} aria-hidden="true">
      <div className={styles.introMark}>
        <div className={styles.introSun} />
        <PreviewBag className={styles.introPreviewBag} priority />
        <span className={styles.introShine} />
      </div>
    </div>
  );
}

function LandingNav({ locale }: { locale: SiteLocale }) {
  const [hidden, setHidden] = useState(false);
  const navText = locale === "ar"
    ? { baskets: "اكتشف السلال", how: "كيف تعمل", shops: "للمتاجر", faq: "أسئلة", action: "اكتشف" }
    : locale === "fr"
      ? { baskets: "Les paniers", how: "Comment ça marche", shops: "Pour les commerces", faq: "Questions", action: "Découvrir" }
      : { baskets: "Find baskets", how: "How it works", shops: "For shops", faq: "Questions", action: "Explore" };

  useEffect(() => {
    let previous = window.scrollY;
    let frame = 0;
    const update = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const current = window.scrollY;
        setHidden(current > previous && current > 500);
        previous = current;
      });
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
    };
  }, []);

  return (
    <nav className={styles.landingNav} data-hidden={hidden} aria-label={locale === "ar" ? "التنقل الرئيسي" : "Main navigation"}>
      <Link className={styles.landingBrand} href={localePath(locale, "/")} aria-label="KULHA!">
        <Image src="/brand/kulha-app-icon.png" alt="" width={38} height={38} priority />
        <span>Kulha<span>!</span></span>
      </Link>
      <div className={styles.landingNavLinks}>
        <a href="#baskets">{navText.baskets}</a>
        <a href="#how">{navText.how}</a>
        <a href="#shops">{navText.shops}</a>
        <a href="#faq">{navText.faq}</a>
      </div>
      <Link className={styles.landingNavAction} href={localePath(locale, "/offers")}>{navText.action}<span aria-hidden="true">↗</span></Link>
    </nav>
  );
}

function ParallaxFoodArt() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const root = ref.current;
        if (!root) return;
        const bounds = root.getBoundingClientRect();
        root.querySelectorAll<HTMLElement>("[data-speed]").forEach((element) => {
          const speed = Number(element.dataset.speed || 0);
          const offset = (bounds.top + bounds.height / 2 - window.innerHeight / 2) * speed;
          element.style.transform = "translate3d(0," + offset.toFixed(1) + "px,0) rotate(" + (element.dataset.rotation || "0deg") + ")";
        });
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
    <div className={styles.promiseArt} ref={ref} aria-hidden="true">
      <Image src="/landing/khobz.svg" alt="" width={280} height={280} data-speed="0.06" data-rotation="-10deg" />
      <Image src="/landing/croissant.svg" alt="" width={220} height={220} data-speed="-0.08" data-rotation="18deg" />
      <Image src="/landing/orange.svg" alt="" width={190} height={190} data-speed="0.12" data-rotation="0deg" />
    </div>
  );
}

function PromiseIcon({ index }: { index: number }) {
  return (
    <svg className={styles.promiseIcon} viewBox="0 0 48 48" aria-hidden="true">
      {index === 0 && <>
        <circle className={styles.promiseDraw} pathLength={1} style={{ "--draw-index": 0 } as CSSProperties} cx="24" cy="24" r="19" />
        <path className={styles.promiseDraw} pathLength={1} style={{ "--draw-index": 3 } as CSSProperties} d="M15 25l6 6 12-14" />
      </>}
      {index === 1 && <>
        <circle className={styles.promiseDraw} pathLength={1} style={{ "--draw-index": 1 } as CSSProperties} cx="24" cy="24" r="19" />
        <g className={styles.promiseHand}><path d="M24 24V11M24 24l9 5" /></g>
      </>}
      {index === 2 && <>
        <path className={styles.promiseDraw} pathLength={1} style={{ "--draw-index": 2 } as CSSProperties} d="M8 40C8 20 20 8 40 8c0 20-12 32-32 32Z" />
        <path className={styles.promiseDraw} pathLength={1} style={{ "--draw-index": 4 } as CSSProperties} d="M8 40L28 20" />
      </>}
      {index === 3 && <>
        <path className={styles.promiseDraw} pathLength={1} style={{ "--draw-index": 3 } as CSSProperties} d="M24 4l17 6v13c0 10-7 17-17 21C14 40 7 33 7 23V10Z" />
        <path className={styles.promiseDraw} pathLength={1} style={{ "--draw-index": 5 } as CSSProperties} d="M16 24l6 6 11-12" />
      </>}
    </svg>
  );
}

function ShopPreview({ locale }: { locale: SiteLocale }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [activeRows, setActiveRows] = useState(0);
  const [price, setPrice] = useState(0);
  const [quantity, setQuantity] = useState(0);
  const [pressed, setPressed] = useState(false);
  const [published, setPublished] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [notificationVisible, setNotificationVisible] = useState(false);
  const timers = useRef<number[]>([]);
  const intervals = useRef<number[]>([]);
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
      element.dataset.visible = "true";
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      setVisible(true);
      setActiveRows(1);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setActiveRows(4);
        setPrice(30);
        setQuantity(6);
        setPublished(true);
        setToastVisible(true);
        setNotificationVisible(true);
        return;
      }
      const priceCounter = window.setInterval(() => {
        setPrice((value) => {
          const nextValue = Math.min(30, value + 3);
          if (nextValue === 30) window.clearInterval(priceCounter);
          return nextValue;
        });
      }, 70);
      intervals.current.push(priceCounter);
      timers.current.push(window.setTimeout(() => setActiveRows(2), 900));
      timers.current.push(window.setTimeout(() => setActiveRows(3), 1300));
      for (let i = 1; i <= 6; i += 1) {
        timers.current.push(window.setTimeout(() => setQuantity(i), 1700 + i * 170));
      }
      timers.current.push(window.setTimeout(() => setActiveRows(4), 2000));
      timers.current.push(window.setTimeout(() => setPressed(true), 3300));
      timers.current.push(window.setTimeout(() => {
        setPressed(false);
        setPublished(true);
        setToastVisible(true);
      }, 3500));
      timers.current.push(window.setTimeout(() => setToastVisible(false), 5400));
      timers.current.push(window.setTimeout(() => setNotificationVisible(true), 5000));
    }, { threshold: 0.55 });
    observer.observe(element);
    return () => {
      observer.disconnect();
      timers.current.forEach((timer) => window.clearTimeout(timer));
      intervals.current.forEach((timer) => window.clearInterval(timer));
    };
  }, []);

  return (
    <div ref={sectionRef} className={styles.shopVisual} data-visible={visible}>
      <div className={styles.shopDashboard}>
        <div className={styles.shopToast} data-visible={toastVisible}><span>✓</span>{texts.success}</div>
        <div className={styles.shopDashHead}>
          <Image src="/landing/art-bakery.webp" alt="" width={82} height={72} />
          <span><small>{texts.sample}</small><strong>{texts.title}</strong></span>
        </div>
        <div className={styles.shopRow} data-active={activeRows >= 1}><span>{texts.price}</span><b>{price} MAD</b></div>
        <div className={styles.shopRow} data-active={activeRows >= 2}><span>{texts.value}</span><b>60 MAD</b></div>
        <div className={styles.shopRow} data-active={activeRows >= 3}><span>{texts.count}</span><b>− {quantity} +</b></div>
        <div className={styles.shopRow} data-active={activeRows >= 4}><span>{texts.pickup}</span><b>18:30 – 20:00</b></div>
        <span className={styles.shopAction} data-pressed={pressed} data-published={published}>{published ? texts.success : texts.action} <span>↗</span></span>
      </div>
      <div className={styles.shopNotification} data-visible={notificationVisible}><span>✳</span><b>{locale === "ar" ? "حجز جديد" : locale === "fr" ? "Nouvelle réservation" : "New reservation"}</b><small>2 {locale === "ar" ? "سلال" : locale === "fr" ? "paniers" : "baskets"} · 18:30</small></div>
      <p className={styles.shopCaption}>{texts.note}</p>
    </div>
  );
}

export function LandingPage({ locale = "fr" }: { locale?: SiteLocale }) {
  const copy = siteCopy[locale];
  const heroTiltRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] = useState("all");
  const [introReplay, setIntroReplay] = useState(0);
  const heroLead = locale === "ar"
    ? "تملأ المخابز والمقاهي والمتاجر السلال بما لم يُبع اليوم، بسعر أقل. احجز سلتك واستلمها وادفع في المتجر."
    : locale === "fr"
      ? "Les boulangeries, cafés et épiceries réunissent les invendus du jour dans des paniers à prix réduit. Réservez, récupérez et payez en boutique."
      : "Bakeries, cafés and grocers fill baskets with what hasn’t sold today, at a lower price. Reserve yours, pick it up, pay at the shop.";
  const shopSteps = locale === "ar"
    ? [["أنشئ حساب متجرك", "أكد عنوان بريدك الإلكتروني."], ["أرسل ملف متجرك", "التفاصيل والمواعيد والوثائق."], ["نراجع طلبك", "نرسل لك القرار عبر البريد."], ["انشر سلالك", "بعد اعتماد متجرك مباشرة."]]
    : locale === "fr"
      ? [["Créez votre compte", "Confirmez votre adresse e-mail."], ["Envoyez votre dossier", "Coordonnées, horaires et documents."], ["Nous l’examinons", "Vous recevez notre réponse par e-mail."], ["Publiez vos paniers", "Dès que votre commerce est approuvé."]]
      : [["Create your account", "Confirm your email address."], ["Send your shop file", "Details, opening hours and documents."], ["We review it", "You receive the decision by email."], ["Publish your baskets", "As soon as your shop is approved."]];
  const isArabic = locale === "ar";
  const labels = locale === "ar"
    ? { all: "الكل", examples: "أمثلة توضيحية", shop: "متجر محلي", explore: "استكشف السلال", reserve: "احجز", find: "اكتشف السلال", shops: "للمتاجر", question: "أسئلة شائعة", location: "مدينتك أو حيك", trust: "الثقة والوضوح", footer: "اكتشف عروض الحي", register: "سجّل متجرك", saving: "السعر التوضيحي", details: "محتوى توضيحي؛ راجع تفاصيل كل عرض قبل الحجز." }
    : locale === "fr"
      ? { all: "Tout", examples: "EXEMPLES ILLUSTRATIFS", shop: "Commerce local", explore: "Découvrir les paniers", reserve: "Réserver", find: "Voir les paniers", shops: "Pour les commerces", question: "Questions", location: "Votre ville ou quartier", trust: "Clarté et confiance", footer: "Découvrez les paniers du quartier", register: "Inscrire mon commerce", saving: "Prix indicatif", details: "Exemples visuels uniquement. Consultez chaque offre pour connaître ses détails." }
      : { all: "All", examples: "ILLUSTRATIVE EXAMPLES", shop: "Local shop", explore: "Explore baskets", reserve: "Reserve", find: "Find baskets", shops: "For shops", question: "Questions", location: "Your city or neighbourhood", trust: "Trust and clarity", footer: "Discover neighbourhood baskets", register: "Register your shop", saving: "Example price", details: "Visual examples only. Check each offer for its actual details." };

  const categories = [
    { key: "bread", name: copy.categories.items[0][0], image: "/landing/art-bakery.webp", tone: "breadTile", wide: true },
    { key: "meals", name: copy.categories.items[1][0], image: "/landing/art-meals.webp", tone: "mealTile", wide: false },
    { key: "produce", name: copy.categories.items[2][0], image: "/landing/art-produce.webp", tone: "produceTile", wide: false },
    { key: "grocery", name: copy.categories.items[3][0], image: "/landing/art-grocery.webp", tone: "groceryTile", wide: false },
  ];

  const samples = [
    { key: "bread", category: "bread", title: locale === "ar" ? "سلة خبز المساء" : locale === "fr" ? "Panier de pain du soir" : "Evening bread basket", detail: locale === "ar" ? "مخبزة · المعاريف · 400 م" : locale === "fr" ? "Boulangerie · Maârif · 400 m" : "Bakery · Maârif · 400 m", pickup: locale === "ar" ? "18:30 – 20:00" : "18:30 – 20:00", left: locale === "ar" ? "3 متبقية" : locale === "fr" ? "3 restantes" : "3 left", current: "30 MAD", usual: "60 MAD", image: "/landing/art-bakery.webp" },
    { key: "meals", category: "meals", title: locale === "ar" ? "علبة طاجين اليوم" : locale === "fr" ? "Boîte tajine du jour" : "Today’s tagine box", detail: locale === "ar" ? "مطعم · غوتييه · 1.2 كم" : locale === "fr" ? "Restaurant · Gauthier · 1,2 km" : "Restaurant · Gauthier · 1.2 km", pickup: "20:00 – 21:00", left: locale === "ar" ? "2 متبقيتان" : locale === "fr" ? "2 restantes" : "2 left", current: "35 MAD", usual: "70 MAD", image: "/landing/art-meals.webp" },
    { key: "produce", category: "produce", title: locale === "ar" ? "سلة الخضار" : locale === "fr" ? "Cagette de légumes" : "Vegetable crate", detail: locale === "ar" ? "خضّار · بوركون · 900 م" : locale === "fr" ? "Primeur · Bourgogne · 900 m" : "Greengrocer · Bourgogne · 900 m", pickup: "19:00 – 20:30", left: locale === "ar" ? "5 متبقية" : locale === "fr" ? "5 restantes" : "5 left", current: "25 MAD", usual: "50 MAD", image: "/landing/art-produce.webp" },
    { key: "grocery", category: "grocery", title: locale === "ar" ? "كيس المؤونة" : locale === "fr" ? "Sac d’épicerie" : "Pantry bag", detail: locale === "ar" ? "بقالة · المعاريف · 700 م" : locale === "fr" ? "Épicerie · Maârif · 700 m" : "Grocery · Maârif · 700 m", pickup: "19:30 – 21:00", left: locale === "ar" ? "4 متبقية" : locale === "fr" ? "4 restantes" : "4 left", current: "40 MAD", usual: "75 MAD", image: "/landing/art-grocery.webp" },
  ];

  const visibleSamples = samples.filter((sample) => activeCategory === "all" || sample.category === activeCategory);

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-landing-reveal], [data-landing-reveal-heading]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      elements.forEach((element) => { element.dataset.revealed = "true"; });
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).dataset.revealed = "true";
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.18 });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [activeCategory, locale]);

  return (
    <div className={styles.page + " landing"} dir={copy.dir} data-landing-ready="true">
      <IntroReveal key={introReplay} />
      <LandingNav locale={locale} />
      <button type="button" className={styles.introReplay} onClick={() => setIntroReplay((value) => value + 1)}>
        {locale === "ar" ? "إعادة المقدمة" : locale === "fr" ? "Revoir l’intro" : "Replay intro"}
      </button>
      <section className={styles.hero} id="top" key={introReplay}>
        <div className={styles.heroGrid}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}><span />{copy.hero.kicker}</p>
            <h1 id="hero-title">
              {(locale === "ar" ? ["لا ترمِ", "الطعام.", "KULHA!"] : locale === "fr" ? ["Ne jetez", "plus.", "Kulha!"] : ["Don’t", "bin it.", "Kulha!"]).map((line, index) => (
                <span className={styles.heroLine} key={line}>
                  <span className={styles.heroLineInner} style={{ "--line-index": index } as CSSProperties}>{index === 2 ? <em>{line}</em> : line}</span>
                </span>
              ))}
            </h1>
            <p className={styles.heroLead}>{heroLead}</p>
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
          <div
            className={styles.heroArt}
            aria-label={copy.hero.visualLabel}
            onPointerMove={(event) => {
              if (window.matchMedia("(hover: hover)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && heroTiltRef.current) {
                const bounds = event.currentTarget.getBoundingClientRect();
                heroTiltRef.current.style.setProperty("--rx", clamp((event.clientX - bounds.left) / bounds.width - 0.5, -0.8, 0.8).toFixed(2));
                heroTiltRef.current.style.setProperty("--ry", clamp((event.clientY - bounds.top) / bounds.height - 0.5, -0.8, 0.8).toFixed(2));
              }
            }}
            onPointerLeave={() => {
              heroTiltRef.current?.style.setProperty("--rx", "0");
              heroTiltRef.current?.style.setProperty("--ry", "0");
            }}
          >
            <div className={styles.heroDisc} />
            <div className={styles.heroSun} />
            <div className={styles.heroTilt} ref={heroTiltRef}>
              <div className={styles.heroBagWrap}>
                <span className={styles.heroBagSun} />
                <PreviewBag className={styles.heroBag} priority />
                <span className={styles.heroBagShine} />
              </div>
              {[
                { image: "/landing/art-bakery.webp", title: locale === "ar" ? "سلة المساء" : locale === "fr" ? "Panier du soir" : "Evening bread", current: "30 MAD", usual: "60 MAD", x: -42, y: -2, rotation: "-9deg" },
                { image: "/landing/art-meals.webp", title: locale === "ar" ? "وجبة اليوم" : locale === "fr" ? "Panier du jour" : "Meal box", current: "35 MAD", usual: "70 MAD", x: 42, y: -10, rotation: "8deg" },
                { image: "/landing/art-produce.webp", title: locale === "ar" ? "سلة الخضار" : locale === "fr" ? "Panier de saison" : "Veg crate", current: "25 MAD", usual: "50 MAD", x: -4, y: -31, rotation: "-4deg" },
              ].map((item, index) => (
                <div
                  className={styles.heroPop}
                  key={item.title}
                  style={{ "--x": item.x, "--y": item.y, "--rot": item.rotation, "--d": index } as CSSProperties}
                >
                  <div className={styles.heroPopInner}>
                    <Image src={item.image} alt="" width={190} height={135} />
                    <strong>{item.title}</strong>
                  </div>
                  <b className={styles.heroPopPrice}><small>{item.usual}</small>{item.current}</b>
                </div>
              ))}
            </div>
            <span className={styles.heroSpark}>✳</span>
            <span className={styles.heroVisualLabel}>{copy.hero.visualLabel} · {copy.hero.visualNote}</span>
          </div>
        </div>
        <span className={styles.heroBottom}>{locale === "ar" ? "اكتشف، احجز، واستلم" : locale === "fr" ? "Découvrez · Réservez · Récupérez" : "Discover · Reserve · Collect"} <span>↓</span></span>
      </section>

      <ScrollRevealStage locale={locale} />

      <section className={styles.categories} id="baskets">
        <div className={styles.sectionHead}>
          <div><p className={styles.kicker}>{locale === "ar" ? "اكتشف السلال" : locale === "fr" ? "À DÉCOUVRIR" : "THE GOOD STUFF"}</p><h2 data-landing-reveal-heading>{copy.categories.title}</h2></div>
          <p>{copy.categories.lead}</p>
        </div>
        <div className={styles.categoryGrid}>
          {categories.map((category) => (
            <Link href={localePath(locale, "/offers")} className={styles.category + " " + styles[category.tone] + (category.wide ? " " + styles.categoryWide : "")} data-landing-reveal key={category.key}>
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
          <div><p className={styles.kicker}>{locale === "ar" ? "اكتشافات مميزة" : locale === "fr" ? "DE BONNES TROUVAILLES" : "GOOD FOOD, GREAT FINDS"}</p><h2 data-landing-reveal-heading>{locale === "ar" ? "جيد اليوم. لذيذ الليلة." : locale === "fr" ? "Encore bon. À savourer ce soir." : "Still good. Still here tonight."}</h2></div>
          <div className={styles.filters} role="group" aria-label={labels.explore}>
            <button type="button" aria-pressed={activeCategory === "all"} className={activeCategory === "all" ? styles.filterActive : ""} onClick={() => setActiveCategory("all")}>{labels.all}</button>
            {categories.map((category) => <button type="button" key={category.key} aria-pressed={activeCategory === category.key} className={activeCategory === category.key ? styles.filterActive : ""} onClick={() => setActiveCategory(category.key)}>{category.name}</button>)}
          </div>
        </div>
        <div className={styles.offerGrid} aria-live="polite">
          {visibleSamples.map((sample, index) => (
            <article className={styles.offerCard} data-landing-reveal key={sample.key} style={{ "--card-index": index } as CSSProperties}>
              <div className={styles.offerImage}>
                <Image src={sample.image} alt="" width={440} height={300} />
                <span className={styles.offerExample}>{labels.examples}</span>
                <span className={styles.offerLeft}>{sample.left}</span>
                <div className={styles.offerPrice}><del>{sample.usual}</del><strong>{sample.current}</strong></div>
              </div>
              <div className={styles.offerBody}>
                <small>{labels.shop}</small>
                <h3>{sample.title}</h3>
                <p>{sample.detail}</p>
                <span className={styles.offerPickup}>{locale === "ar" ? "الاستلام" : locale === "fr" ? "Retrait" : "Pick up"} · {sample.pickup}</span>
                <Link href={localePath(locale, "/offers")}>{labels.reserve} <span>↗</span></Link>
              </div>
            </article>
          ))}
        </div>
        <p className={styles.offerNote}>{labels.details} <Link href={localePath(locale, "/offers")}>{locale === "ar" ? "عرض العروض المتاحة" : locale === "fr" ? "Voir les offres disponibles" : "See available offers"} ↗</Link></p>
      </section>

      <HowSection locale={locale} />

      <section className={styles.promise}>
        <div className={styles.promiseInner}>
          <div className={styles.promiseTop}>
            <div className={styles.promiseCopy}>
              <p className={styles.kicker}>{copy.trust.eyebrow}</p>
              <h2 data-landing-reveal-heading>{copy.trust.title}</h2>
              <p className={styles.sectionLead}>{copy.trust.lead}</p>
            </div>
            <ParallaxFoodArt />
          </div>
          <div className={styles.promiseList}>
            {copy.trust.items.slice(0, 4).map(([title, body], index) => (
              <article className={styles.promiseItem} data-landing-reveal key={title}>
                <PromiseIcon index={index} />
                <div><strong>{title}</strong><small>{body}</small></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.shops} id="shops">
        <div className={styles.shopsInner}>
          <div className={styles.shopsCopy}>
            <p className={styles.kicker}>{locale === "ar" ? "للمتاجر المحلية" : locale === "fr" ? "POUR LES COMMERCES" : "FOR LOCAL SHOPS"}</p>
            <h2 data-landing-reveal-heading>{copy.shops.title}</h2>
            <p className={styles.sectionLead}>{copy.shops.lead}</p>
            <Link className={styles.shopCta} href={localePath(locale, "/register/merchant")}>{copy.shops.cta}<span>↗</span></Link>
            <p className={styles.shopFine}>{locale === "ar" ? "ابدأ بإنشاء حساب مهني." : locale === "fr" ? "Commencez par créer votre compte professionnel." : "Start by creating your shop account."}</p>
          </div>
          <ShopPreview locale={locale} />
        </div>
        <div className={styles.shopSteps}>
          {shopSteps.map(([title, body], index) => (
            <article data-landing-reveal key={title}><span>0{index + 1}</span><strong>{title}</strong><small>{body}</small></article>
          ))}
        </div>
      </section>

      <section className={styles.faq} id="faq">
        <div className={styles.faqIntro}>
          <p className={styles.kicker}>{locale === "ar" ? "هل لديك أسئلة؟" : locale === "fr" ? "BESOIN DE SAVOIR ?" : "NEED TO KNOW?"}</p>
          <h2 data-landing-reveal-heading>{copy.faq.title}</h2>
          <p className={styles.sectionLead}>{copy.faq.lead}</p>
          <Link href={localePath(locale, "/faq")}>{labels.question} <span>↗</span></Link>
        </div>
        <div className={styles.faqList}>
          {copy.faq.items.map(([question, answer], index) => (
            <details className={styles.faqItem} data-landing-reveal key={question} open={index === 0}>
              <summary>{question}<span aria-hidden="true">+</span></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.final} id="final">
        <div className={styles.finalSun} />
        <FinalMark />
        <p className={styles.finalKicker}>KULHA! · MAROC</p>
        <h2 data-landing-reveal-heading>{copy.cta.title}</h2>
        <p>{copy.cta.lead}</p>
        <div className={styles.finalActions}>
          <Link href={localePath(locale, "/offers")}>{copy.cta.primary}<span>↗</span></Link>
          <Link href={localePath(locale, "/register/merchant")}>{copy.cta.secondary}<span>↗</span></Link>
        </div>
      </section>
    </div>
  );
}
