import type { Metadata } from "next";
import { ForShopsPage } from "@/components/landing/ForShopsPage";
import { pageCopy } from "@/lib/i18n/page-copy";

export const metadata: Metadata = { title: pageCopy.fr["for-shops"].title, description: pageCopy.fr["for-shops"].lead };

export default function Page() {
  return <ForShopsPage locale="fr" />;
}
