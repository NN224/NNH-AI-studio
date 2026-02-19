import type { Metadata } from "next";
import type { ReactElement } from "react";
import { getTranslations } from "next-intl/server";
import { AuthLayout } from "@/components/auth/auth-layout";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return {
    title: t("reset_password_title"),
    description: t("reset_password_description"),
  };
}

export default function ResetPasswordPage(): ReactElement {
  return (
    <AuthLayout>
      <ResetPasswordForm />
    </AuthLayout>
  );
}
