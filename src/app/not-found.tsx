import Link from "next/link";
import { BrandBag } from "@/components/landing/BrandBag";
import s from "./not-found.module.css";

export default function NotFound() {
  return (
    <section className={s.page}>
      <div>
        <p className={s.code}>404</p>
        <h1>Oups, ce panier est déjà parti.</h1>
        <p>La page que vous cherchez n’existe pas ou a été déplacée. Les paniers du jour, eux, sont toujours là.</p>
        <form action="/offers" className={s.search}>
          <input name="q" placeholder="Votre ville ou quartier" aria-label="Votre ville ou quartier" />
          <button>Voir les paniers</button>
        </form>
        <Link href="/">Retour à l’accueil</Link>
      </div>
      <div className={s.bag} aria-hidden="true"><BrandBag variant="idle" sunColor="rgb(253 190 46 / .3)" sizes="380px" /></div>
    </section>
  );
}
