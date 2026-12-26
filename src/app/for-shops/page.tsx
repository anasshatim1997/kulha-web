import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import styles from "./for-shops.module.css";

export const metadata: Metadata = {
  title: "Pour les commerces | KULHA!",
  description: "Proposez vos invendus en paniers à prix réduit. Gardez la main sur vos produits, vos prix et vos horaires de retrait avec KULHA!.",
};

const steps = [
  { number: "01", title: "Vous composez", text: "Choisissez les produits encore disponibles, décrivez votre panier et fixez le prix qui vous convient." },
  { number: "02", title: "Vos voisins réservent", text: "Les clients découvrent votre offre et réservent leur panier en ligne, selon les quantités que vous avez publiées." },
  { number: "03", title: "Ils passent le chercher", text: "Vous préparez les paniers et confirmez chaque retrait en boutique avec un code à usage unique." },
];

const benefits = [
  { number: "A", title: "Vous gardez le contrôle", text: "Vous décidez du contenu, du prix, du nombre de paniers et du créneau de retrait." },
  { number: "B", title: "Un outil pensé pour le quotidien", text: "Publiez vos offres, suivez les réservations et gérez les retraits depuis votre espace commerçant." },
  { number: "C", title: "Une démarche locale", text: "Donnez une seconde chance à vos produits et faites découvrir votre commerce aux habitants du quartier." },
];

export default function Page() {
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}><span /> KULHA! POUR LES PROFESSIONNELS</p>
            <h1>Vos bons produits méritent <em>une seconde chance.</em></h1>
            <p className={styles.lead}>Transformez vos invendus du jour en paniers à prix doux. Attirez de nouveaux clients, valorisez vos produits et gardez la main sur chaque offre.</p>
            <div className={styles.actions}>
              <Link href="/register/merchant" className={styles.primary}>Créer mon compte pro <span aria-hidden="true">↗</span></Link>
              <a href="#comment-ca-marche" className={styles.secondary}>Découvrir le fonctionnement <span aria-hidden="true">↓</span></a>
            </div>
            <p className={styles.note}>Inscription professionnelle · Validation du commerce avant publication</p>
          </div>
          <div className={styles.visual} aria-label="Des produits de boulangerie et des paniers de produits frais">
            <div className={styles.photoMain}><Image src="/landing/art-bakery.webp" alt="Pain et viennoiseries d'une boulangerie" fill priority sizes="(max-width: 800px) 85vw, 42vw" /></div>
            <div className={styles.photoSmall}><Image src="/landing/art-produce.webp" alt="Fruits et légumes frais" fill sizes="220px" /></div>
            <div className={styles.sticker}><strong>Moins de perte.</strong><span>Plus de valeur.</span></div>
            <span className={styles.visualIndex}>01 — 03 / LE BON GESTE</span>
          </div>
        </div>
        <div className={styles.heroFoot}><span>POUR LES BOULANGERIES, CAFÉS, RESTAURANTS & COMMERCES DE PROXIMITÉ</span><span>MAROC · KULHA!</span></div>
      </section>

      <section className={styles.intro} id="comment-ca-marche">
        <div className={styles.introLabel}>LE PRINCIPE</div>
        <div className={styles.introContent}>
          <h2>La bonne surprise de fin de journée, <em>c’est aussi la vôtre.</em></h2>
          <p>Un panier à composer avec ce qu’il vous reste. Un prix que vous choisissez. Un retrait directement chez vous. KULHA! relie votre surplus du jour aux personnes qui peuvent en profiter.</p>
        </div>
      </section>

      <section className={styles.steps}>
        <div className={styles.sectionHead}>
          <p className={styles.eyebrowDark}>SIMPLE COMME BONJOUR</p>
          <h2>De votre comptoir<br />à leur panier.</h2>
        </div>
        <div className={styles.stepList}>
          {steps.map((step) => (
            <article className={styles.step} key={step.number}>
              <span className={styles.stepNumber}>{step.number}</span>
              <div><h3>{step.title}</h3><p>{step.text}</p></div>
              <span className={styles.stepArrow} aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.benefits}>
        <div className={styles.benefitVisual}>
          <Image src="/landing/art-meals.webp" alt="Préparation de produits alimentaires à partager" fill sizes="(max-width: 800px) 100vw, 48vw" />
          <div className={styles.imageCaption}>CHAQUE PRODUIT COMPTE.</div>
        </div>
        <div className={styles.benefitCopy}>
          <p className={styles.eyebrow}>POUR VOTRE COMMERCE</p>
          <h2>Une solution utile. <em>Sans vous compliquer la journée.</em></h2>
          <div className={styles.benefitList}>
            {benefits.map((benefit) => (
              <article className={styles.benefit} key={benefit.number}>
                <span>{benefit.number}</span>
                <div><h3>{benefit.title}</h3><p>{benefit.text}</p></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.truth}>
        <p className={styles.eyebrowDark}>TRANSPARENCE AVANT TOUT</p>
        <h2>Vous restez aux commandes.</h2>
        <p>Le pilote KULHA! se construit avec les commerces participants. Après la création de votre compte et la validation de votre commerce, l’équipe vous précisera les critères d’intégration, les modalités pratiques et les conditions commerciales avant toute mise en ligne.</p>
        <Link href="/faq" className={styles.truthLink}>Consulter les questions fréquentes <span aria-hidden="true">↗</span></Link>
      </section>

      <section className={styles.finalCta}>
        <div><p className={styles.eyebrow}>ON COMMENCE ?</p><h2>Faites de vos invendus <em>une belle occasion.</em></h2><p>Créez votre compte professionnel. Nous vous guiderons pour présenter votre commerce à l’équipe KULHA!.</p></div>
        <Link href="/register/merchant" className={styles.primary}>Rejoindre KULHA! <span aria-hidden="true">↗</span></Link>
      </section>
    </div>
  );
}
