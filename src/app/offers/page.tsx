import type { Metadata } from "next";
import { cookies } from "next/headers";
import { OfferListPage } from "@/components/offers/OfferListPage";
import { readBandHints } from "@/lib/offers/band-hints";

export const revalidate = 30;
export const metadata: Metadata = { title: "Paniers disponibles | KULHA!", description: "Découvrez les paniers anti-gaspillage disponibles chez les commerces participants." };
export default async function OffersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [query, jar] = await Promise.all([searchParams, cookies()]);
  return <OfferListPage locale="fr" params={query} hints={readBandHints(jar)}/>;
}
