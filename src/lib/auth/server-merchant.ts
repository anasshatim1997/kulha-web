import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE } from "./cookies";
import { defaultSignedInPath, localePath } from "@/lib/navigation";
import { backendRequest, BackendUnavailableError } from "./backend";

type CurrentUser = { roles?: string[] };

export async function requireMerchantPage(locale: string): Promise<boolean> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  if (!accessToken) redirect(localePath(locale as "fr" | "en" | "ar", "/login"));
  let user: CurrentUser | null = null;
  try {
    const response = await backendRequest("/api/v1/me", { method: "GET", accessToken });
    if (response.status >= 500 || response.status === 429) throw new BackendUnavailableError();
    if (response.ok) user = await response.json() as CurrentUser;
  } catch (error) {
    if (error instanceof BackendUnavailableError) throw error;
    user = null;
  }
  if (!user) redirect(localePath(locale as "fr" | "en" | "ar", "/login"));
  if (!user.roles?.some(role => ["MERCHANT", "MERCHANT_OWNER", "MERCHANT_STAFF"].includes(role))) redirect(defaultSignedInPath(locale as "fr" | "en" | "ar", user.roles ?? []));
  return user.roles.some(role => ["MERCHANT", "MERCHANT_OWNER"].includes(role));
}
