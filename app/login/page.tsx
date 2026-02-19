import type { Metadata } from "next";
import type { ReactElement } from "react";
import { getTranslations } from "next-intl/server";
import { AuthLayout } from "@/components/auth/auth-layout";
import { LoginForm } from "@/components/auth/login-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return {
    title: t("login_title"),
    description: t("login_description"),
  };
}

export default function LoginPage(): ReactElement {
  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  );
}
