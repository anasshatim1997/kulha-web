import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { AuthCard } from "@/components/layout/AuthCard";

export const metadata: Metadata = { title: "Connexion commerçant | KULHA!", robots: { index: false } };

export default function MerchantLoginPage() {
  return (
    <AuthCard mode="login" merchantOnly title="Connexion commerçant" lead="Accédez à votre espace commerçant KULHA!">
      <Suspense>
        <LoginForm defaultNext="/merchant/apply" />
      </Suspense>
    </AuthCard>
  );
}
