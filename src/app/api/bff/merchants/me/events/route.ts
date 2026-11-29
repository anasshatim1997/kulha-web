import type { NextRequest } from "next/server";
import { handleMerchantStatusEvents } from "@/lib/bff/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleMerchantStatusEvents(request);
}
