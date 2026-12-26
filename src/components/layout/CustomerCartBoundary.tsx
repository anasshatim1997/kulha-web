"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { CartProvider } from "@/components/cart/CartProvider";
import { useSession } from "@/components/session/SessionProvider";
import { shouldUseCustomerWorkspace } from "@/lib/navigation";

export function CustomerCartBoundary({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const { state } = useSession();
  const customerPath = /^\/(?:(?:fr|en|ar)\/)?(?:offers(?:\/|$)|cart(?:\/|$)|reservations(?:\/|$)|notifications(?:\/|$)|account(?:\/|$))/;
  const customerWorkspace = state.status === "authenticated" && shouldUseCustomerWorkspace(pathname, state.user.roles);
  return customerPath.test(pathname) || customerWorkspace ? <CartProvider>{children}</CartProvider> : children;
}
