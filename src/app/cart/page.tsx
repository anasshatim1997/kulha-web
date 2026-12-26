import type { Metadata } from "next";
import { CartPage } from "@/components/cart/CartPage";

export const metadata: Metadata = { title: "Mon panier | KULHA!", robots: { index: false } };
export default function FrenchCartPage() {
  return <CartPage locale="fr" />;
}
