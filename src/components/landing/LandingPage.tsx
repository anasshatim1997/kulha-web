"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import styles from "./LandingPage.module.css";

const categories = [
  { name: "Bread & pastry", art: "/offer-art/baguette.webp", color: "bakeryCat" },
  { name: "Cooked meals", art: "/offer-art/produce.webp", color: "meals" },
  { name: "Drinks", art: "/offer-art/leaf.webp", color: "drinks" },
  { name: "Fruit & veg", art: "/offer-art/greens.webp", color: "fruit" },
  { name: "Groceries", art: "/offer-art/produce.webp", color: "grocery" },
  { name: "Surprise basket", art: "/logo.png", color: "surprise" },
];

const offers = [
  { shop: "La mie dorée", name: "Evening bread basket", detail: "Freshly baked · assorted breads", old: "55", price: "30", art: "/offer-art/baguette.webp", tag: "−45%" },
  { shop: "Dar Tajine", name: "Today's tajine box", detail: "A warm meal, ready to enjoy", old: "60", price: "35", art: "/offer-art/produce.webp", tag: "−42%" },
  { shop: "Green Market", name: "Vegetable crate", detail: "Seasonal fruit and vegetables", old: "45", price: "25", art: "/offer-art/greens.webp", tag: "−44%" },
  { shop: "Panier Bio", name: "Pantry bag", detail: "Everyday grocery essentials", old: "70", price: "40", art: "/offer-art/leaf.webp", tag: "−43%" },
];

const faqs = [
  ["What is Kulha?", "Kulha connects you with nearby shops offering good food that is still fresh and delicious at a reduced price."],
  ["How do reservations work?", "Choose a basket, reserve it online, and pay when you collect it from the shop during the pickup window."],
  ["How does pickup work?", "Show your reservation code at the shop. The merchant confirms your collection and hands over your basket."],
  ["Are the baskets surprise?", "Some baskets are curated surprises. Each listing explains the category, quantity, price and pickup details."],
  ["What happens after I reserve?", "Your reservation is confirmed in your account. You can check its status and pickup details before visiting the shop."],
];

export function LandingPage({ locale: _locale = "fr" }: { locale?: "fr" | "en" | "ar" }) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [openFaq, setOpenFaq] = useState(0);
  const visibleOffers = activeCategory === "All" ? offers : offers.filter((offer) => {
    const map: Record<string, string> = { "Bread & pastry": "bread", "Cooked meals": "meals", Drinks: "drinks", "Fruit & veg": "fruit", Groceries: "grocery", "Surprise basket": "surprise" };
    return offer.art.includes(map[activeCategory] ?? "none");
  });

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>GOOD FOOD. LESS WASTE.</p>
            <h1>Don’t<br />bin it.<br /><span>Kulha!</span></h1>
            <p className={styles.heroText}>Fresh, safe, and delicious food deserves a second chance. Discover great baskets at special prices from your local shops, and help cut food waste.</p>
            <form className={styles.search} action="/offers">
              <span>⌕</span><input aria-label="Search your neighbourhood" name="q" placeholder="Your neighbourhood or city..." /><button type="submit">Show baskets</button>
            </form>
            <p className={styles.heroLinks}><Link href="/offers">View baskets</Link><span>·</span><Link href="/shops">For shops</Link></p>
          </div>
          <div className={styles.heroArt}>
            <div className={styles.priceSticker}>30 DH</div>
            <div className={styles.bag}><div className={styles.bagProduce}>🍅 🥬 🥕 🍊</div><strong>KULHA!</strong><span>GOOD FOOD, SAVED.</span></div>
            <span className={styles.spark}>✳</span>
          </div>
        </div>
        <div className={styles.scallop} />
      </section>

      <section className={styles.categories} id="categories">
        <div className={styles.sectionHead}><h2>What could be<br />in your basket?</h2><p>Good things from the shops around you.</p></div>
        <div className={styles.categoryGrid}>
          {categories.map((category) => <Link href="/offers" key={category.name} className={`${styles.category} ${styles[category.color]}`}><strong>{category.name}</strong><Image src={category.art} alt="" width={180} height={125} />{category.name === "Surprise basket" && <span>✳</span>}</Link>)}
        </div>
      </section>

      <section className={styles.offers} id="offers">
        <div className={styles.offersHead}><div><p className={styles.kicker}>GOOD FOOD, GREAT FINDS</p><h2>Still good. Still<br />here tonight.</h2></div><div className={styles.filters}>{["All", ...categories.map((item) => item.name)].map((item) => <button key={item} className={activeCategory === item ? styles.selected : ""} onClick={() => setActiveCategory(item)}>{item}</button>)}</div></div>
        <div className={styles.offerGrid}>{(visibleOffers.length ? visibleOffers : offers).map((offer) => <article className={styles.offer} key={offer.name}><div className={styles.offerImage}><Image src={offer.art} alt="" fill sizes="(max-width: 650px) 45vw, 240px" /><span>{offer.tag}</span></div><div className={styles.offerBody}><small>{offer.shop}</small><h3>{offer.name}</h3><p>{offer.detail}</p><div className={styles.price}><strong>{offer.price} DH</strong><del>{offer.old} DH</del></div><Link href="/offers">Reserve</Link></div></article>)}</div>
        <p className={styles.finePrint}>Limited baskets · Available while stocks last <Link href="/offers">See all baskets ↗</Link></p>
      </section>

      <section className={styles.pickup} id="pickup">
        <div className={styles.sectionHead}><p className={styles.kicker}>SIMPLE FROM START TO FINISH</p><h2>Closing time<br />to your table</h2></div>
        <div className={styles.pickupGrid}>
          <article><div className={styles.miniMap}><span>●</span><span>●</span><span>●</span><span>●</span><span>●</span></div><b>1. Find</b><p>Find great baskets from shops near you.</p></article>
          <article><div className={styles.miniBasket}><Image src="/offer-art/baguette.webp" alt="" width={150} height={100}/><b>Evening bread basket</b><strong>30 DH</strong></div><b>2. Reserve</b><p>Choose your basket and reserve it online.</p></article>
          <article><div className={styles.qrCard}><small>Reserved!</small><div className={styles.qr}>▦</div><strong>482 916</strong><span>Show this code</span></div><b>3. Show your code</b><p>Show your reservation code in store.</p></article>
          <article><div className={styles.picked}><Image src="/logo.png" alt="" width={74} height={74}/><b>Picked up.<br/>Enjoy!</b></div><b>4. Pay and collect</b><p>Pay at the shop and enjoy your food.</p></article>
        </div>
      </section>

      <section className={styles.bread}>
        <div><p className={styles.kicker}>FRESH FINDS, EVERY DAY</p><h2>This morning’s<br/>bread is still<br/>good tonight.</h2><p>Every basket you pick up is food that gets another moment to be enjoyed instead of going to waste.</p></div>
        <div className={styles.breadArt}><Image src="/offer-art/baguette.webp" alt="Fresh bakery bread" width={260} height={190}/><Image src="/offer-art/leaf.webp" alt="" width={110} height={90}/></div>
        <div className={styles.breadFacts}><article><b>Pay at the shop</b><span>Pick up and pay when you collect.</span></article><article><b>Changed your mind?</b><span>Check the reservation details.</span></article><article><b>Allergens, told straight</b><span>Check the basket information before reserving.</span></article><article><b>Shops checked first</b><span>Discover participating local businesses.</span></article></div>
      </section>

      <section className={styles.merchant}>
        <div><p className={styles.kicker}>FOR LOCAL SHOPS</p><h2>Closing soon,<br/>shelves still full?</h2><p>Put today’s fresh food in a basket. You set the price, the quantity and the pickup time. Give good food another chance and welcome new customers.</p><Link href="/shops/register">Register your shop</Link><small>Join the fight against food waste.</small></div>
        <div className={styles.receipt}><div className={styles.receiptTop}><Image src="/offer-art/baguette.webp" alt="" width={55} height={45}/><b>Evening bread basket</b><strong>30 DH</strong></div><p>Fresh bread and pastries</p><p>Pickup today · 19:00–20:00</p><p>Original value <del>55 DH</del></p><Link href="/shops/register">Publish a basket</Link></div>
        <div className={styles.merchantSteps}><span>1. Create your account</span><span>2. Send your shop file</span><span>3. We review it</span><span>4. Publish baskets</span></div>
      </section>

      <section className={styles.faq}>
        <div><p className={styles.kicker}>NEED TO KNOW?</p><h2>Good<br/>questions</h2></div>
        <div className={styles.faqList}>{faqs.map(([question, answer], index) => <article key={question} className={styles.faqItem}><button onClick={() => setOpenFaq(openFaq === index ? -1 : index)} aria-expanded={openFaq === index}>{question}<span>{openFaq === index ? "−" : "+"}</span></button>{openFaq === index && <p>{answer}</p>}</article>)}</div>
      </section>

      <section className={styles.finalCta}><Image src="/logo.png" alt="" width={78} height={78}/><h2>Hungry? Kulha!</h2><div><Link href="/offers">Find baskets near me</Link><Link href="/shops/register">Register your shop</Link></div></section>
    </div>
  );
}
