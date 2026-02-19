import type { Metadata } from "next";
import type { ReactElement } from "react";
import { getTranslations } from "next-intl/server";
import { AuthLayout } from "@/components/auth/auth-layout";
import { SignupForm } from "@/components/auth/signup-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return {
    title: t("signup_title"),
    description: t("signup_description"),
  };
}

export default function SignupPage(): ReactElement {
  return (
    <AuthLayout>
      <SignupForm />
    </AuthLayout>
  );
}
