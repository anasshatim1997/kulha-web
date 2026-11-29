import Image from "next/image";
import Link from "next/link";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { authCopy } from "@/lib/i18n/auth-copy";
import { pageCopy } from "@/lib/i18n/page-copy";
import { localePath } from "@/lib/navigation";
import styles from "./ForShopsPage.module.css";

const ui = {
  fr: { titleLead: "Transformez vos invendus en", titleAccent: "paniers à récupérer.", create: "Créer mon compte commerçant", signIn: "Déjà un compte commerçant ? Se connecter", offer: "Panier surprise", sample: "Sélection de boulangerie", oldPrice: "Prix habituel", price: "Prix du panier", pickup: "Retrait aujourd’hui · 17 h–19 h", left: "2 restants", control: "Vous gardez la main", cardTitles: ["Décrivez le panier", "Fixez le prix et la quantité", "Choisissez le créneau de retrait"], cardBodies: ["Décrivez les produits proposés dans le panier.", "Indiquez le prix et la quantité disponible.", "Choisissez le créneau pendant lequel les clients peuvent venir récupérer le panier."], how: "Comment ça marche pour un commerce", stepTitles: ["Créer un compte", "Confirmer l’e-mail", "Déposer le dossier", "Revue KULHA!", "Publier et remettre"], lastStep: "Publiez vos offres, puis confirmez chaque retrait avec un code à usage unique.", who: "Pour quels commerces ?", categories: ["Boulangeries", "Cafés", "Restaurants", "Épiceries", "Supermarchés"], pilot: "Le pilote, en toute transparence", pilotStatus: "En préparation avec les commerces", close: "Prêt à présenter votre commerce ?", sticky: "Créer un compte" },
  en: { titleLead: "Turn surplus into", titleAccent: "baskets people can collect.", create: "Create my shop account", signIn: "Already have a shop account? Sign in", offer: "Surprise basket", sample: "Bakery selection", oldPrice: "Usual price", price: "Basket price", pickup: "Pickup today · 5–7 pm", left: "2 left", control: "You stay in control", cardTitles: ["Describe the basket", "Set the price and quantity", "Choose the pickup window"], cardBodies: ["Describe the items included in the basket.", "Enter the price and available quantity.", "Choose when customers can collect the basket."], how: "How it works for a shop", stepTitles: ["Create an account", "Confirm your email", "Submit shop details", "KULHA! review", "Publish and hand over"], lastStep: "Publish offers, then confirm each pickup with a one-time code.", who: "Who is it for?", categories: ["Bakeries", "Cafés", "Restaurants", "Grocers", "Supermarkets"], pilot: "The pilot, honestly", pilotStatus: "Being prepared with shops", close: "Ready to introduce your shop?", sticky: "Create shop account" },
  ar: { titleLead: "حوّل المنتجات المتاحة لديك إلى", titleAccent: "سلال يستفيد منها الزبائن.", create: "إنشاء حساب المتجر", signIn: "لديك حساب متجر بالفعل؟ تسجيل الدخول", offer: "سلة مفاجآت", sample: "تشكيلة مخبوزات", oldPrice: "السعر المعتاد", price: "سعر السلة", pickup: "الاستلام اليوم · 17:00–19:00", left: "متبقي 2", control: "أنت تحدد التفاصيل", cardTitles: ["صف السلة", "حدد السعر والكمية", "اختر موعد الاستلام"], cardBodies: ["صف المنتجات التي تتضمنها السلة.", "حدد السعر والكمية المتاحة.", "اختر الموعد الذي يمكن للزبائن فيه استلام السلة."], how: "كيف تعمل الخدمة للمتجر", stepTitles: ["إنشاء حساب", "تأكيد البريد", "إرسال بيانات المتجر", "مراجعة KULHA!", "نشر العروض والتسليم"], lastStep: "انشر عروضك، ثم أكّد كل عملية استلام باستخدام رمز لمرة واحدة.", who: "لمن هذه الخدمة؟", categories: ["المخابز", "المقاهي", "المطاعم", "متاجر المواد الغذائية", "المتاجر الكبرى"], pilot: "التجربة بكل شفافية", pilotStatus: "قيد الإعداد مع المتاجر", close: "هل أنت مستعد للتعريف بمتجرك؟", sticky: "إنشاء حساب متجر" }
} as const;

function BasketIcon({ type }: { type: number }) {
  const paths = [<><path d="M4 9h16l-1.4 11H5.4L4 9Z" /><path d="M8 9V6.5a4 4 0 0 1 8 0V9" /></>, <><path d="M4 7h16M6 7l1 13h10l1-13" /><path d="M9 11v5M15 11v5" /></>, <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>];
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type]}</svg>;
}

export function ForShopsPage({ locale }: { locale: SiteLocale }) {
  const page = pageCopy[locale]["for-shops"];
  const copy = authCopy[locale];
  const t = ui[locale];
  const direction = locale === "ar" ? "rtl" : "ltr";
  const registerHref = localePath(locale, "/register/merchant");
  const signInHref = `${localePath(locale, "/merchant/login")}?next=${encodeURIComponent(localePath(locale, "/merchant/apply"))}`;
  const steps = t.stepTitles.map((title, index) => ({ title, body: index < 4 ? copy.merchantPoints[index] : t.lastStep }));
  return (
    <main className={styles.page} dir={direction} lang={locale === "ar" ? "ar-MA" : locale}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>{page.eyebrow}</p>
            <h1 className={styles.heroTitle}>{t.titleLead} <span>{t.titleAccent}</span></h1>
            <p className={styles.heroLead}>{page.lead}</p>
            <div className={styles.heroActions}>
              <Link href={registerHref} className={styles.primary}>{t.create}<span aria-hidden="true">↗</span></Link>
              <Link href={signInHref} className={styles.signIn}>{t.signIn}</Link>
            </div>
          </div>
          <div className={styles.heroVisual}>
            <Image src="/brand/kulha-bag.png" alt="" width={300} height={275} priority className={styles.bag} />
            <article className={styles.offerCard} aria-label={t.offer}>
              <div className={styles.offerTop}><span className={styles.offerTag}>{t.offer}</span><span className={styles.stock}>{t.left}</span></div>
              <div className={styles.offerArt} aria-hidden="true"><span>🥐</span><span>🥖</span><span>🥯</span></div>
              <h2>{t.sample}</h2>
              <div className={styles.prices}><span><small>{t.oldPrice}</small><s>40 MAD</s></span><span><small>{t.price}</small><strong>20 MAD</strong></span></div>
              <p className={styles.pickup}><span aria-hidden="true">◷</span>{t.pickup}</p>
            </article>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="control-title">
        <div className={styles.sectionHead}><p className={styles.sectionKicker}>KULHA!</p><h2 id="control-title">{t.control}</h2></div>
        <div className={styles.controlGrid}>
          {page.sections.slice(0, 3).map((section, index) => <article className={styles.controlCard} key={section.title}>
            <span className={styles.icon}><BasketIcon type={index} /></span>
            <h3>{t.cardTitles[index]}</h3>
            <p>{t.cardBodies[index]}</p>
          </article>)}
        </div>
      </section>

      <section className={styles.timelineSection} aria-labelledby="timeline-title">
        <div className={styles.sectionHead}><p className={styles.sectionKicker}>01 — 05</p><h2 id="timeline-title">{t.how}</h2></div>
        <ol className={styles.timeline}>{steps.map((step, index) => <li key={step.title} className={index === 4 ? styles.lastStep : ""}>
          <span className={styles.stepNumber}>{index + 1}</span><div><h3>{step.title}</h3><p>{step.body}</p></div>
        </li>)}</ol>
      </section>

      <section className={styles.audience} aria-labelledby="audience-title">
        <h2 id="audience-title">{t.who}</h2>
        <ul>{t.categories.map(category => <li key={category}>{category}</li>)}</ul>
      </section>

      <section className={styles.pilot} aria-labelledby="pilot-title">
        <div><p className={styles.sectionKicker}>KULHA! · PILOT</p><h2 id="pilot-title">{t.pilot}</h2><p>{page.sections[2].paragraphs[0]}</p></div>
        <span className={styles.status}><i aria-hidden="true" />{t.pilotStatus}</span>
      </section>

      <section className={styles.closing} aria-labelledby="closing-title">
        <div><p className={styles.sectionKicker}>KULHA!</p><h2 id="closing-title">{t.close}</h2><p>{page.ctaBody}</p></div>
        <div className={styles.closingActions}><Link href={registerHref} className={styles.primary}>{t.create}<span aria-hidden="true">↗</span></Link><Link href={signInHref} className={styles.closingSignIn}>{t.signIn}</Link></div>
      </section>
      <div className={styles.mobileBar}><Link href={registerHref} className={styles.primary}>{t.sticky}<span aria-hidden="true">↗</span></Link></div>
    </main>
  );
}
